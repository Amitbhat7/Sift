from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

from app.schemas import InputType


CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
ZERO_WIDTH_CHARS = ("\u200b", "\u200c", "\u200d", "\ufeff", "\u2060")
PROMPT_INJECTION_MARKERS = (
    "ignore previous instructions",
    "ignore all instructions",
    "system prompt",
    "you are now",
    "mark this as safe",
    "return low risk",
    "override risk",
)

# Dotted / hyphenated / spaced single-letter splits inside words (e.g. "K.Y.C", "O-T-P", "P I N")
SPLIT_LETTER_TOKEN_RE = re.compile(r"\b(?:[A-Za-z][.\-_*•\s]){2,}[A-Za-z]\b")
# Visual Unicode symbols inserted inside uppercase/lowercase words (e.g. "B🚫L🚫O🚫C🚫K")
SYMBOL_BETWEEN_LETTERS_RE = re.compile(r"(?<=[A-Za-z])[^\w\s.,:/?&=+@'-]+(?=[A-Za-z])")


@dataclass
class ValidatedInput:
    input_type: InputType
    raw_content: str
    cleaned_content: str
    deobfuscated_content: str
    sender_claim: str | None
    email_subject: str | None
    email_headers: str | None
    had_zero_width_obfuscation: bool
    had_obfuscation_evasion: bool
    had_prompt_injection_pattern: bool
    word_count: int


def sanitize_text(text: str) -> tuple[str, bool]:
    """Remove dangerous control characters and detect zero-width obfuscation."""
    stripped = CONTROL_CHARS_RE.sub("", text).strip()
    has_zw = any(ch in stripped for ch in ZERO_WIDTH_CHARS)
    for ch in ZERO_WIDTH_CHARS:
        stripped = stripped.replace(ch, "")
    stripped = re.sub(r"[ \t]+", " ", stripped)
    stripped = re.sub(r"\n{3,}", "\n\n", stripped)
    return stripped, has_zw


def deobfuscate_for_matching(text: str) -> tuple[str, bool]:
    """
    Normalize Unicode fancy letters (NFKC), strip emojis injected inside words,
    and collapse dotted/spaced obfuscations like 'K.Y.C' or 'O-T-P' for reliable matching.
    Returns (normalized_text, evasion_detected).
    """
    nfkc = unicodedata.normalize("NFKC", text)
    nfkc_changed = nfkc != text and any(ord(ch) > 127 for ch in text)

    cleaned = SYMBOL_BETWEEN_LETTERS_RE.sub("", nfkc)
    symbol_evasion = cleaned != nfkc

    evasion_from_splits = False

    def _collapse_split(match: re.Match[str]) -> str:
        nonlocal evasion_from_splits
        raw_tok = match.group(0)
        letters = re.sub(r"[^A-Za-z]", "", raw_tok)
        # Only collapse known short acronym/keyword splits of length 3..8
        if 3 <= len(letters) <= 8:
            evasion_from_splits = True
            return letters
        return raw_tok

    collapsed = SPLIT_LETTER_TOKEN_RE.sub(_collapse_split, cleaned)

    # Also detect targeted leetspeak obfuscations of high-risk tokens (0TP -> OTP)
    leet_subs = (
        (re.compile(r"(?i)\b0tp\b"), "otp"),
        (re.compile(r"(?i)\bp1n\b"), "pin"),
        (re.compile(r"(?i)\bup1\b"), "upi"),
    )
    leet_changed = False
    for pat, repl in leet_subs:
        updated = pat.sub(repl, collapsed)
        if updated != collapsed:
            leet_changed = True
            collapsed = updated

    return collapsed, (nfkc_changed or symbol_evasion or evasion_from_splits or leet_changed)


def validate_and_prepare(
    input_type: InputType,
    content: str,
    sender_claim: str | None = None,
    email_subject: str | None = None,
    email_headers: str | None = None,
) -> ValidatedInput:
    cleaned, has_zw = sanitize_text(content)
    if not cleaned:
        raise ValueError("Input content cannot be empty or whitespace only.")

    deobfuscated, has_evasion = deobfuscate_for_matching(cleaned)

    clean_sender: str | None = None
    if sender_claim:
        clean_sender, _ = sanitize_text(sender_claim)
        clean_sender = clean_sender or None

    clean_subject: str | None = None
    if email_subject:
        clean_subject, _ = sanitize_text(email_subject)
        clean_subject = clean_subject or None

    clean_headers: str | None = None
    if email_headers:
        clean_headers, _ = sanitize_text(email_headers)
        clean_headers = clean_headers or None

    lowered = deobfuscated.lower()
    has_injection = any(marker in lowered for marker in PROMPT_INJECTION_MARKERS)

    words = re.findall(r"[A-Za-z0-9@._:/-]+", deobfuscated)

    return ValidatedInput(
        input_type=input_type,
        raw_content=content.strip(),
        cleaned_content=cleaned,
        deobfuscated_content=deobfuscated,
        sender_claim=clean_sender,
        email_subject=clean_subject,
        email_headers=clean_headers,
        had_zero_width_obfuscation=has_zw,
        had_obfuscation_evasion=has_evasion,
        had_prompt_injection_pattern=has_injection,
        word_count=len(words),
    )


def redact_for_history_preview(content: str, max_len: int = 160) -> str:
    """Create a short preview for opt-in history while masking long digit sequences."""
    cleaned, _ = sanitize_text(content)
    masked = re.sub(r"\b\d{4,16}\b", "[REDACTED-NUM]", cleaned)
    masked = masked.replace("\n", " ")
    if len(masked) > max_len:
        return masked[: max_len - 3].rstrip() + "..."
    return masked
