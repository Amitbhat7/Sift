from __future__ import annotations

import math
import re
from collections import Counter

from app.schemas import SemanticSignalOut


# Archetype corpus combining Indian & international scam patterns + benign advisories
_ARCHETYPES: tuple[tuple[str, str, str], ...] = (
    (
        "Fake KYC & Banking Impersonation",
        "Bank Account Freeze & KYC Re-Verification Lure",
        "customer bank account debit card netbanking yono blocked suspended freeze pending pan kyc aadhaar update click link re-verify immediately hours aapka khata band ho jayega kyc karwaye",
    ),
    (
        "UPI Payment Scam",
        "UPI PIN / QR Receive-Money & Cashback Trap",
        "upi pin mpin scan qr code receive money claim cashback refund reward amount approve collect request phonepe gpay paytm paise lene ke liye pin daalo turant milega",
    ),
    (
        "Utility & Tax Penalty Scam",
        "Electricity Cutoff or Income Tax Refund Pressure",
        "electricity bill bijli connection power disconnected tonight night 9:30 pm unpaid officer helpline call tax refund pending assessment portal update bill bharo kat jayega",
    ),
    (
        "Delivery & Courier Scam",
        "Parcel Customs Hold & Nominal Address Fee Lure",
        "courier parcel package consignment speed post warehouse incomplete address customs clearance duty redelivery fee pay small rupee link update address tracking stuck",
    ),
    (
        "Authority Impersonation & Digital Arrest",
        "Police / TRAI / CBI Video Intimidation & Settlement",
        "trai sim number disconnect cyber cell police cbi ncb enforcement directorate illegal parcel drugs money laundering arrest warrant stay on video call skype verify transfer fine",
    ),
    (
        "Job & Task Scam",
        "Prepaid Task Payout & Fake Offer Deposit",
        "part time job work from home earn daily salary like subscribe youtube google maps review telegram manager prepaid task investment security registration kit fee refundable laptop deposit",
    ),
    (
        "Tech Support & Remote Access Scam",
        "Remote Screen-Share App Banking Hijack",
        "install download anydesk teamviewer quicksupport rustdesk remote support helper verification ticket solve problem refund customer care executive screen share",
    ),
    (
        "Investment & Financial Scam",
        "Guaranteed Trading ROI & Crypto Signal Fraud",
        "guaranteed returns daily profit vip trading stock crypto mentorship signal group risk free double money institutional block deal withdraw tax unlock fee",
    ),
    (
        "BENIGN_PROTECTIVE",
        "Legitimate Anti-Fraud Advisory / Neutral Alert",
        "alert debited credited available balance reference number not done by you call bank official number do not never share otp pin cvv password employees never ask",
    ),
)

_TOKEN_RE = re.compile(r"[a-z0-9]{2,}")


def _vectorize(text: str) -> Counter[str]:
    lowered = text.lower()
    words = _TOKEN_RE.findall(lowered)
    feats: Counter[str] = Counter()
    for w in words:
        feats[f"w:{w}"] += 1.0
    # Word bigrams + 4-char subword n-grams handle Hinglish stems & spelling variations
    for i in range(len(words) - 1):
        feats[f"b:{words[i]}_{words[i+1]}"] += 1.2
    compact = " ".join(words)
    for i in range(max(0, len(compact) - 3)):
        gram = compact[i : i + 4]
        if " " not in gram:
            feats[f"c:{gram}"] += 0.35
    return feats


def _build_idf(docs: list[Counter[str]]) -> dict[str, float]:
    n = len(docs)
    df: Counter[str] = Counter()
    for doc in docs:
        for term in doc:
            df[term] += 1
    return {term: math.log((1.0 + n) / (1.0 + count)) + 1.0 for term, count in df.items()}


_DOC_VECTORS = [_vectorize(text) for _, _, text in _ARCHETYPES]
_IDF = _build_idf(_DOC_VECTORS)


def _tfidf_norm(counts: Counter[str]) -> dict[str, float]:
    weighted = {t: tf * _IDF.get(t, 1.0) for t, tf in counts.items() if t in _IDF}
    norm = math.sqrt(sum(v * v for v in weighted.values()))
    if norm == 0.0:
        return {}
    return {t: v / norm for t, v in weighted.items()}


_ARCHETYPE_NORMS = [(_ARCHETYPES[i][0], _ARCHETYPES[i][1], _tfidf_norm(_DOC_VECTORS[i])) for i in range(len(_ARCHETYPES))]


def classify_semantic_intent(text: str, word_count: int) -> SemanticSignalOut | None:
    """
    Pure-Python hybrid TF-IDF + char-ngram cosine similarity scorer against
    canonical scam intent archetypes vs. benign bank advisories.
    """
    if word_count < 4:
        return None

    vec = _tfidf_norm(_vectorize(text))
    if not vec:
        return None

    benign_score = 0.0
    best_cat = None
    best_arch = None
    best_score = 0.0

    for cat, arch_name, arch_vec in _ARCHETYPE_NORMS:
        score = sum(w * arch_vec[t] for t, w in vec.items() if t in arch_vec)
        if cat == "BENIGN_PROTECTIVE":
            benign_score = score
        elif score > best_score:
            best_score = score
            best_cat = cat
            best_arch = arch_name

    if not best_cat or not best_arch:
        return None

    # Suppress noise if the message clearly looks like a protective benign advisory
    if benign_score >= best_score + 0.03 or best_score < 0.095:
        return None

    confidence_band = "HIGH" if best_score >= 0.24 else "MODERATE" if best_score >= 0.14 else "LOW"
    return SemanticSignalOut(
        category=best_cat,
        similarity_score=round(best_score, 3),
        confidence_band=confidence_band,
        matched_archetype=best_arch,
        explanation=(
            f"Semantic intent scoring matched '{best_arch}' phrasing "
            f"(cosine similarity {best_score:.2f}; benign advisory similarity {benign_score:.2f})."
        ),
    )
