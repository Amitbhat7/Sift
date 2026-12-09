from __future__ import annotations

import re
from dataclasses import dataclass, field


@dataclass(frozen=True)
class PhraseRule:
    rule_id: str
    scam_category: str
    indicator_label: str
    pattern: re.Pattern[str]
    weight: str  # "high" | "medium" | "low"
    explanation: str


@dataclass
class PhraseDetectionResult:
    matched_rules: list[tuple[PhraseRule, str]] = field(default_factory=list)
    benign_signals: list[str] = field(default_factory=list)
    dominant_category: str | None = None


PHRASE_RULES: tuple[PhraseRule, ...] = (
    PhraseRule(
        rule_id="upi_receive_pin_trap",
        scam_category="UPI Payment Scam",
        indicator_label="UPI PIN / QR scan claimed to receive money",
        pattern=re.compile(
            r"(?i)(?:enter|type|put)\s+(?:your\s+)?(?:upi\s*)?pin\s+(?:to|for)\s+(?:receive|accept|claim|get|credit)|(?:scan\s+(?:this\s+)?qr|approve\s+(?:the\s+)?(?:collect\s+)?request)\s+(?:to|for)\s+(?:receive|get|claim)\s+(?:rs\.?|inr|₹|\d)"
        ),
        weight="high",
        explanation="In UPI, a PIN or QR scan only authorizes outgoing payments—you never enter a PIN or scan a QR code to receive money.",
    ),
    PhraseRule(
        rule_id="kyc_suspended",
        scam_category="Fake KYC & Banking Impersonation",
        indicator_label="KYC expiry / account suspension claim",
        pattern=re.compile(
            r"(?i)\b(?:kyc|pan|aadhaar?|re-?kyc)\b.{0,45}\b(?:expir(?:ed|ing|e)|suspend(?:ed)?|block(?:ed)?|deactivat(?:ed|e)|hold|frozen|update\s+immediately|pending)\b|\b(?:account|net\s*banking|yono|debit\s*card|sim)\b.{0,45}\b(?:will\s+be\s+(?:blocked|suspended|closed|deactivated)|on\s+hold|frozen)\b"
        ),
        weight="high",
        explanation="Banks and telecom providers do not threaten abrupt account or SIM shutdown via unsolicited links.",
    ),
    PhraseRule(
        rule_id="otp_credential_harvest",
        scam_category="Credential & OTP Phishing",
        indicator_label="Request to share or enter OTP / PIN / CVV / credentials",
        pattern=re.compile(
            r"(?i)(?:share|send|reply|provide|enter|confirm|verify|submit|tell)\s+(?:your\s+)?(?:the\s+)?(?:otp|one[\s-]time\s+password|upi\s*pin|mpin|atm\s*pin|pin|cvv|password|passcode|card\s+details|aadhaar\s+number)"
        ),
        weight="high",
        explanation="Asking the recipient to enter or share an OTP, PIN, CVV, or password is a direct credential theft indicator.",
    ),
    PhraseRule(
        rule_id="upi_cashback_refund_lure",
        scam_category="UPI Payment Scam",
        indicator_label="Unsolicited cashback / refund claim",
        pattern=re.compile(
            r"(?i)\b(?:cashback|refund|reward\s+amount|claim\s+rs\.?|won\s+rs\.?|bonus\s+credit)\b.{0,45}\b(?:click|link|claim|upi|paytm|phonepe|gpay|verify|expire)\b"
        ),
        weight="high",
        explanation="Fake cashback and refund lures trick users into opening phishing links or approving outgoing UPI collect requests.",
    ),
    PhraseRule(
        rule_id="delivery_address_fee",
        scam_category="Delivery & Courier Scam",
        indicator_label="Parcel delivery held / redelivery fee lure",
        pattern=re.compile(
            r"(?i)\b(?:parcel|package|consignment|shipment|speed\s*post|courier)\b.{0,55}\b(?:incomplete\s+address|address\s+missing|held\s+at\s+(?:customs|warehouse)|customs\s+(?:duty|fee|clearance)|redelivery\s+fee|update\s+address)\b"
        ),
        weight="high",
        explanation="Delivery impersonation scams claim a parcel cannot be delivered without clicking an external link or paying a small fee.",
    ),
    PhraseRule(
        rule_id="job_task_deposit",
        scam_category="Job & Task Scam",
        indicator_label="Unrealistic work-from-home payout or upfront job deposit",
        pattern=re.compile(
            r"(?i)(?:\b(?:earn|income|salary|payout)\b.{0,35}\b(?:rs\.?|inr|₹)\s*\d{3,6}\s*(?:/|\s*per)\s*(?:day|task|hour)\b|\b(?:like|subscribe|review|rate)\s+(?:youtube|instagram|google\s+maps|videos)\s+(?:and|to)\s+earn\b|\b(?:registration|training|security|kit|processing)\s+fee\b.{0,40}\b(?:job|internship|offer|joining)\b)"
        ),
        weight="high",
        explanation="Legitimate employers do not pay large daily sums for liking posts or require upfront registration/security fees.",
    ),
    PhraseRule(
        rule_id="lottery_prize_fee",
        scam_category="Lottery & Prize Scam",
        indicator_label="Unsolicited prize / lottery claim with fee or verification",
        pattern=re.compile(
            r"(?i)\b(?:congratulations|lucky\s+draw|lottery|jackpot|kbc\s+winner|unclaimed\s+prize|winner\s+selected)\b.{0,70}\b(?:claim|rs\.?|inr|₹|lakh|crore|processing\s+fee|tax|whatsapp|click)\b"
        ),
        weight="high",
        explanation="You cannot win a legitimate lottery you never entered, and genuine prizes never require advance processing or tax payments.",
    ),
    PhraseRule(
        rule_id="digital_arrest_authority",
        scam_category="Authority Impersonation & Digital Arrest",
        indicator_label="Threat of arrest, warrant, or TRAI/police legal action",
        pattern=re.compile(
            r"(?i)\b(?:digital\s+arrest|arrest\s+warrant|cbi|ncb|enforcement\s+directorate|cyber\s*cell|money\s+laundering|illegal\s+parcel|sim\s+(?:will\s+be\s+)?(?:disconnected|blocked)|trai\s+notice)\b.{0,70}\b(?:hours?|immediately|legal\s+action|skype|video\s+call|stay\s+on\s+call|verify|transfer|fine)\b"
        ),
        weight="high",
        explanation="Indian police, CBI, RBI, and TRAI never conduct 'digital arrests' or demand money transfers over phone or video calls.",
    ),
    PhraseRule(
        rule_id="investment_guaranteed_returns",
        scam_category="Investment & Financial Scam",
        indicator_label="Guaranteed / unrealistic investment return promise",
        pattern=re.compile(
            r"(?i)\b(?:guaranteed\s+(?:profit|returns?)|double\s+your\s+money|100%\s+(?:profit|safe\s+returns?)|daily\s+(?:profit|roi)|vip\s+(?:trading|crypto|stock)\s+group|risk[\s-]free\s+returns?)\b"
        ),
        weight="high",
        explanation="No regulated financial investment can guarantee high daily or risk-free returns.",
    ),
    PhraseRule(
        rule_id="generic_click_link_action",
        scam_category="Phishing",
        indicator_label="Action prompt paired with verification/update wording",
        pattern=re.compile(
            r"(?i)\b(?:click\s+(?:here|the\s+link|below)|tap\s+link|open\s+link)\b.{0,45}\b(?:verify|update|claim|kyc|unlock|confirm|reactivate)\b"
        ),
        weight="medium",
        explanation="Directing users to click an embedded link to verify or unlock accounts is a standard phishing pattern.",
    ),
    PhraseRule(
        rule_id="remote_access_app_lure",
        scam_category="Tech Support & Remote Access Scam",
        indicator_label="Request to install screen-sharing / remote access app",
        pattern=re.compile(
            r"(?i)\b(?:download|install|open)\b.{0,30}\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b"
        ),
        weight="high",
        explanation="Scammers instruct victims to install remote-access apps so they can view OTPs and control banking sessions.",
    ),
    PhraseRule(
        rule_id="telegram_whatsapp_redirect",
        scam_category="Social Engineering Redirect",
        indicator_label="Pressure to move conversation to private messaging",
        pattern=re.compile(
            r"(?i)\b(?:message|contact|ping|dm|text)\s+(?:us\s+|me\s+)?on\s+(?:whatsapp|telegram)\b.{0,40}\b(?:number|link|admin|hr|manager|claim|earn)\b"
        ),
        weight="medium",
        explanation="Moving victims onto unmonitored WhatsApp or Telegram chats helps scammers evade platform fraud filters.",
    ),
    PhraseRule(
        rule_id="hinglish_kyc_freeze",
        scam_category="Fake KYC & Banking Impersonation",
        indicator_label="Hinglish KYC / bank account freeze threat",
        pattern=re.compile(
            r"(?i)\b(?:aapka|aapki|tumhara)\b.{0,40}\b(?:khata|account|kyc|card|sim)\b.{0,45}\b(?:band|block|suspend|kat|rok)\b|\b(?:kyc|pan)\s+(?:update|verify)\s+(?:karwaye|kare|karo|karna)\b"
        ),
        weight="high",
        explanation="Bilingual Indian scams often pressure users in Hinglish by claiming KYC must be completed or accounts will be blocked.",
    ),
    PhraseRule(
        rule_id="hinglish_upi_pin_lure",
        scam_category="UPI Payment Scam",
        indicator_label="Hinglish claim asking for UPI PIN / QR to receive money",
        pattern=re.compile(
            r"(?i)(?:upi\s*)?pin\s+(?:daal(?:o|e|na)|enter\s+kare|bheje).{0,35}(?:paise|amount|rupees?|rs\.?|cashback|lene|milenge)|(?:paise|payment)\s+(?:lene|paane|receive\s+karne)\s+ke\s+liye.{0,35}(?:pin|qr|scan|approve)"
        ),
        weight="high",
        explanation="You never enter a UPI PIN or scan a QR code to receive money—doing so authorizes an outgoing transfer.",
    ),
    PhraseRule(
        rule_id="hinglish_utility_cutoff",
        scam_category="Utility & Tax Penalty Scam",
        indicator_label="Hinglish electricity / bill disconnection threat",
        pattern=re.compile(
            r"(?i)\b(?:bijli|electricity|light|meter)\b.{0,45}\b(?:bill\s+baki|bill\s+pending|connection\s+kat|kaat\s+diya|aaj\s+raat|turant\s+bharo)\b"
        ),
        weight="high",
        explanation="Utility cutoff scams threaten same-night disconnection to make victims call a fake officer or install remote-access tools.",
    ),
    PhraseRule(
        rule_id="hinglish_lottery_prize",
        scam_category="Lottery & Prize Scam",
        indicator_label="Hinglish prize / lottery claim with fee or contact lure",
        pattern=re.compile(
            r"(?i)\b(?:jeeta|inaam|lottery)\b.{0,50}\b(?:lakh|crore|claim|whatsapp|bheje|processing)\b"
        ),
        weight="high",
        explanation="Unsolicited lottery or WhatsApp prize notifications demanding contact or processing fees are fraudulent.",
    ),
)

# Protective counter-patterns found in genuine bank/platform alerts
PROTECTIVE_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (
        re.compile(r"(?i)\b(?:do\s+not|never)\s+share\s+(?:this\s+|your\s+)?(?:otp|pin|cvv|password)\b"),
        "Message explicitly warns the recipient NOT to share their OTP, PIN, or password.",
    ),
    (
        re.compile(r"(?i)\b(?:bank|officials?|employees?)\s+(?:never|will\s+never|do\s+not)\s+ask\s+for\s+(?:otp|pin|cvv|password)\b"),
        "Contains standard anti-fraud advisory stating officials never ask for OTP or PIN.",
    ),
    (
        re.compile(r"(?i)\b(?:if\s+not\s+done\s+by\s+you|if\s+not\s+initiated\s+by\s+you)\b.{0,40}\b(?:call|block|report)\b"),
        "Uses standard transaction alert phrasing without demanding immediate link login.",
    ),
)


def detect_suspicious_phrases(
    text: str,
    email_subject: str | None = None,
    deobfuscated_text: str | None = None,
) -> PhraseDetectionResult:
    combined = f"{email_subject}\n{text}" if email_subject else text
    norm_source = deobfuscated_text or text
    combined_norm = f"{email_subject}\n{norm_source}" if email_subject else norm_source
    matched: list[tuple[PhraseRule, str]] = []
    category_counts: dict[str, int] = {}

    for rule in PHRASE_RULES:
        m = rule.pattern.search(combined) or rule.pattern.search(combined_norm)
        if m:
            target = m.string
            # Avoid false-flagging otp_credential_harvest when text says "Do not share your OTP"
            if rule.rule_id == "otp_credential_harvest":
                prefix = target[max(0, m.start() - 20) : m.start()].lower()
                if any(neg in prefix for neg in ("do not", "don't", "never", "not ")):
                    continue
            excerpt = m.group(0).strip()
            matched.append((rule, excerpt))
            category_counts[rule.scam_category] = category_counts.get(rule.scam_category, 0) + (
                2 if rule.weight == "high" else 1
            )

    benign: list[str] = []
    for pat, note in PROTECTIVE_PATTERNS:
        if pat.search(combined):
            benign.append(note)

    dominant = None
    if category_counts:
        dominant = max(category_counts.items(), key=lambda item: item[1])[0]

    return PhraseDetectionResult(
        matched_rules=matched,
        benign_signals=benign,
        dominant_category=dominant,
    )
