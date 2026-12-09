from __future__ import annotations

import re
from dataclasses import dataclass

from app.schemas import PsychologicalTriggerItem, TextHighlightSpan


@dataclass(frozen=True)
class PsychTriggerRule:
    trigger_type: str
    severity: str  # "high" | "medium" | "low"
    pattern: re.Pattern[str]
    explanation: str


PSYCH_RULES: tuple[PsychTriggerRule, ...] = (
    PsychTriggerRule(
        trigger_type="Artificial Urgency",
        severity="high",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|today\s+only|expires?\s+(?:today|soon|tonight)|immediately|urgent\s+action|last\s+chance|final\s+reminder|act\s+now|right\s+away|before\s+midnight|turant|abhi\s+(?:kare|verify|click)|aaj\s+raat)\b[^.!?\n]*"
        ),
        explanation="The message pressures the recipient into acting quickly before they have time to verify the claim independently.",
    ),
    PsychTriggerRule(
        trigger_type="Account Suspension Threat",
        severity="high",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:account|khata|card|kyc|netbanking|upi|sim|service|access|bijli|electricity)\b[^.!?\n]*\b(?:will\s+be\s+(?:blocked|suspended|closed|deactivated|frozen|terminated|disconnected)|has\s+been\s+(?:suspended|locked|frozen|restricted)|band\s+ho\s+jayega|kat\s+jayega)\b[^.!?\n]*"
        ),
        explanation="Threatening sudden loss of banking, telecom, or account access creates panic so the victim complies without checking official channels.",
    ),
    PsychTriggerRule(
        trigger_type="Fear-Based Messaging",
        severity="high",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:legal\s+action|arrest\s+warrant|police\s+case|digital\s+arrest|cbi|court\s+notice|penalty|prosecution|fraudulent\s+activity\s+detected|unauthorized\s+access|compromised|kanooni\s+karwai)\b[^.!?\n]*"
        ),
        explanation="Fear of legal trouble, police action, or financial loss reduces critical thinking and pushes victims toward impulsive compliance.",
    ),
    PsychTriggerRule(
        trigger_type="Fake Reward / Lottery Claim",
        severity="high",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:congratulations|won|winner|lucky\s+draw|lottery|cashback|free\s+gift|prize\s+money|bonus\s+credited|inaam|jeeta)\b[^.!?\n]*"
        ),
        explanation="Promising unexpected money, cashback, or prizes exploits excitement and curiosity to lure recipients into unsafe links or payment traps.",
    ),
    PsychTriggerRule(
        trigger_type="Unusual Payment Pressure",
        severity="high",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:pay\s+(?:now|fee|rs\.?|inr|₹)|processing\s+fee|customs\s+duty|redelivery\s+fee|registration\s+fee|security\s+deposit|approve\s+(?:collect|payment)|scan\s+qr\s+to\s+receive)\b[^.!?\n]*"
        ),
        explanation="Requesting an unexpected fee, deposit, or UPI approval to unlock a delivery, job, or prize is a classic advance-fee tactic.",
    ),
    PsychTriggerRule(
        trigger_type="OTP / Credential Request",
        severity="high",
        pattern=re.compile(
            r"(?i)[^.!?\n]*(?:share|send|enter|provide|verify|confirm|submit|daalo|bheje)\s+(?:your\s+)?(?:the\s+)?(?:otp|upi\s*pin|pin|cvv|password|passcode|kyc\s+details|pan\s+and\s+aadhaar)[^.!?\n]*"
        ),
        explanation="Legitimate institutions never ask you to hand over OTPs, PINs, CVVs, or passwords through links, chats, or phone calls.",
    ),
    PsychTriggerRule(
        trigger_type="Authority Impersonation",
        severity="medium",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:reserve\s+bank|rbi|income\s+tax|trai|cyber\s*cell|police|customs\s+department|sbi\s+kyc|hdfc\s+security|government\s+notice|official\s+department)\b[^.!?\n]*"
        ),
        explanation="Invoking respected banks, regulators, or law enforcement is used to manufacture instant credibility and discourage questioning.",
    ),
    PsychTriggerRule(
        trigger_type="Suspicious Financial Promise",
        severity="high",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:guaranteed\s+(?:profit|returns?)|earn\s+(?:rs\.?|inr|₹)\s*\d+|daily\s+(?:income|profit)|double\s+your\s+money|risk[\s-]free\s+investment|part[\s-]time\s+income)\b[^.!?\n]*"
        ),
        explanation="Unusually high or guaranteed earnings with minimal effort are used to draw victims into task scams and fraudulent investment schemes.",
    ),
    PsychTriggerRule(
        trigger_type="Bypass Normal Procedures",
        severity="medium",
        pattern=re.compile(
            r"(?i)[^.!?\n]*\b(?:do\s+not\s+(?:tell|inform|visit\s+branch)|stay\s+on\s+(?:the\s+)?(?:call|video)|install\s+(?:anydesk|teamviewer|quicksupport)|only\s+via\s+(?:this\s+link|whatsapp|telegram))\b[^.!?\n]*"
        ),
        explanation="Instructing victims to avoid official branches, keep calls secret, or install remote-access tools isolates them from normal safeguards.",
    ),
)


def detect_psychological_triggers(
    text: str,
    email_subject: str | None = None,
    deobfuscated_text: str | None = None,
) -> tuple[list[PsychologicalTriggerItem], list[TextHighlightSpan]]:
    combined = f"{email_subject}. {text}" if email_subject else text
    norm_source = deobfuscated_text or text
    combined_norm = f"{email_subject}. {norm_source}" if email_subject else norm_source

    findings: list[PsychologicalTriggerItem] = []
    spans: list[TextHighlightSpan] = []
    seen_phrases: set[str] = set()
    used_intervals: list[tuple[int, int]] = []

    for rule in PSYCH_RULES:
        per_rule_count = 0
        # Match against raw cleaned content first to obtain exact highlight positions inside `text`
        matches_raw = list(rule.pattern.finditer(text))
        for m in matches_raw:
            if per_rule_count >= 2:
                break
            phrase = m.group(0).strip(" .,\t\r\n")
            if not phrase:
                continue
            if len(phrase) > 180:
                phrase = phrase[:177].rstrip() + "..."
            if rule.trigger_type == "OTP / Credential Request":
                lowered = phrase.lower()
                if any(guard in lowered for guard in ("do not share", "never share", "don't share", "never ask for")):
                    continue

            key = f"{rule.trigger_type}:{phrase.lower()}"
            if key in seen_phrases:
                continue
            seen_phrases.add(key)
            per_rule_count += 1

            findings.append(
                PsychologicalTriggerItem(
                    detected_phrase=phrase,
                    trigger_type=rule.trigger_type,
                    explanation=rule.explanation,
                    severity=rule.severity,  # type: ignore[arg-type]
                )
            )

            s, e = m.span()
            while s < e and text[s] in " .,\t\r\n":
                s += 1
            while e > s and text[e - 1] in " .,\t\r\n":
                e -= 1
            if e > s and not any(not (e <= us or s >= ue) for us, ue in used_intervals):
                used_intervals.append((s, e))
                spans.append(
                    TextHighlightSpan(
                        start=s,
                        end=e,
                        text=text[s:e],
                        label=rule.trigger_type,
                        severity=rule.severity,  # type: ignore[arg-type]
                        explanation=rule.explanation,
                    )
                )

        # Fallback: check subject + deobfuscated text if raw body didn't match (e.g. O.T.P / subject-line trigger)
        if per_rule_count == 0:
            for src in (combined, combined_norm):
                m = rule.pattern.search(src)
                if not m:
                    continue
                phrase = m.group(0).strip(" .,\t\r\n")
                if len(phrase) > 180:
                    phrase = phrase[:177].rstrip() + "..."
                if rule.trigger_type == "OTP / Credential Request":
                    lowered = phrase.lower()
                    if any(guard in lowered for guard in ("do not share", "never share", "don't share", "never ask for")):
                        continue
                key = f"{rule.trigger_type}:{phrase.lower()}"
                if key not in seen_phrases:
                    seen_phrases.add(key)
                    findings.append(
                        PsychologicalTriggerItem(
                            detected_phrase=phrase,
                            trigger_type=rule.trigger_type,
                            explanation=rule.explanation,
                            severity=rule.severity,  # type: ignore[arg-type]
                        )
                    )
                break

    spans.sort(key=lambda sp: sp.start)
    return findings, spans
