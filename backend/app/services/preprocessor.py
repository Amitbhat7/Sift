from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field

from app.schemas import EmailHeaderFinding


@dataclass(frozen=True)
class BrandProfile:
    name: str
    category: str
    official_domains: tuple[str, ...]
    aliases: tuple[str, ...]
    official_helpline_note: str


BRAND_REGISTRY: tuple[BrandProfile, ...] = (
    BrandProfile(
        name="State Bank of India (SBI)",
        category="banking",
        official_domains=("sbi.co.in", "onlinesbi.sbi", "sbi.bank.in", "sbicard.com"),
        aliases=("sbi", "state bank of india", "onlinesbi", "yono sbi", "yono", "sbi card"),
        official_helpline_note="Official SBI portals use sbi.co.in or onlinesbi.sbi; toll-free 1800 1234 / 1800 2100.",
    ),
    BrandProfile(
        name="HDFC Bank",
        category="banking",
        official_domains=("hdfcbank.com", "hdfc.com"),
        aliases=("hdfc", "hdfc bank", "hdfcbank"),
        official_helpline_note="Official HDFC Bank domain is hdfcbank.com.",
    ),
    BrandProfile(
        name="ICICI Bank",
        category="banking",
        official_domains=("icicibank.com",),
        aliases=("icici", "icici bank", "icicibank", "imobile"),
        official_helpline_note="Official ICICI Bank domain is icicibank.com.",
    ),
    BrandProfile(
        name="Axis Bank",
        category="banking",
        official_domains=("axisbank.com",),
        aliases=("axis bank", "axisbank"),
        official_helpline_note="Official Axis Bank domain is axisbank.com.",
    ),
    BrandProfile(
        name="Kotak Mahindra Bank",
        category="banking",
        official_domains=("kotak.com", "kotakbank.com"),
        aliases=("kotak", "kotak bank", "kotak mahindra"),
        official_helpline_note="Official Kotak Bank domain is kotak.com.",
    ),
    BrandProfile(
        name="Punjab National Bank (PNB)",
        category="banking",
        official_domains=("pnbindia.in", "netpnb.com"),
        aliases=("pnb", "punjab national bank", "pnbindia"),
        official_helpline_note="Official PNB domain is pnbindia.in.",
    ),
    BrandProfile(
        name="Reserve Bank of India (RBI)",
        category="government_finance",
        official_domains=("rbi.org.in",),
        aliases=("rbi", "reserve bank of india", "reserve bank"),
        official_helpline_note="Official RBI domain is rbi.org.in. RBI never asks individuals to pay fees to release funds.",
    ),
    BrandProfile(
        name="Income Tax Department",
        category="government_finance",
        official_domains=("incometax.gov.in", "incometaxindia.gov.in"),
        aliases=("income tax", "incometax", "tax refund", "efiling", "pan card", "nsdl pan"),
        official_helpline_note="Official Income Tax India e-filing portal is incometax.gov.in.",
    ),
    BrandProfile(
        name="EPFO",
        category="government_finance",
        official_domains=("epfindia.gov.in",),
        aliases=("epfo", "epf", "provident fund", "uan"),
        official_helpline_note="Official EPFO portal is epfindia.gov.in.",
    ),
    BrandProfile(
        name="UIDAI / Aadhaar",
        category="government",
        official_domains=("uidai.gov.in", "myaadhaar.uidai.gov.in"),
        aliases=("uidai", "aadhaar", "aadhar"),
        official_helpline_note="Official Aadhaar portal is uidai.gov.in.",
    ),
    BrandProfile(
        name="Paytm",
        category="upi",
        official_domains=("paytm.com",),
        aliases=("paytm",),
        official_helpline_note="Official Paytm domain is paytm.com.",
    ),
    BrandProfile(
        name="PhonePe",
        category="upi",
        official_domains=("phonepe.com",),
        aliases=("phonepe", "phone pe"),
        official_helpline_note="Official PhonePe domain is phonepe.com.",
    ),
    BrandProfile(
        name="Google Pay",
        category="upi",
        official_domains=("pay.google.com", "google.com"),
        aliases=("google pay", "gpay"),
        official_helpline_note="Official Google Pay pages use pay.google.com or google.com.",
    ),
    BrandProfile(
        name="NPCI / BHIM",
        category="upi",
        official_domains=("npci.org.in", "bhimupi.org.in"),
        aliases=("npci", "bhim", "bhim upi"),
        official_helpline_note="Official NPCI / BHIM domains are npci.org.in and bhimupi.org.in.",
    ),
    BrandProfile(
        name="India Post",
        category="delivery",
        official_domains=("indiapost.gov.in",),
        aliases=("india post", "indiapost", "speed post"),
        official_helpline_note="Official India Post domain is indiapost.gov.in.",
    ),
    BrandProfile(
        name="Delhivery",
        category="delivery",
        official_domains=("delhivery.com",),
        aliases=("delhivery",),
        official_helpline_note="Official Delhivery domain is delhivery.com.",
    ),
    BrandProfile(
        name="Blue Dart",
        category="delivery",
        official_domains=("bluedart.com",),
        aliases=("blue dart", "bluedart"),
        official_helpline_note="Official Blue Dart domain is bluedart.com.",
    ),
    BrandProfile(
        name="DHL",
        category="delivery",
        official_domains=("dhl.com",),
        aliases=("dhl",),
        official_helpline_note="Official DHL domain is dhl.com.",
    ),
    BrandProfile(
        name="FedEx",
        category="delivery",
        official_domains=("fedex.com",),
        aliases=("fedex",),
        official_helpline_note="Official FedEx domain is fedex.com.",
    ),
    BrandProfile(
        name="TRAI / Telecom Authority",
        category="telecom",
        official_domains=("trai.gov.in", "dot.gov.in", "sancharsaathi.gov.in"),
        aliases=("trai", "telecom regulatory", "department of telecommunications"),
        official_helpline_note="TRAI does not call or SMS citizens threatening SIM disconnection within hours.",
    ),
    BrandProfile(
        name="Airtel",
        category="telecom",
        official_domains=("airtel.in", "airtel.com"),
        aliases=("airtel",),
        official_helpline_note="Official Airtel domain is airtel.in.",
    ),
    BrandProfile(
        name="Jio",
        category="telecom",
        official_domains=("jio.com",),
        aliases=("jio", "reliance jio"),
        official_helpline_note="Official Jio domain is jio.com.",
    ),
    BrandProfile(
        name="Amazon",
        category="ecommerce",
        official_domains=("amazon.in", "amazon.com"),
        aliases=("amazon", "amazon india", "amazon.in"),
        official_helpline_note="Official Amazon domains are amazon.in and amazon.com.",
    ),
    BrandProfile(
        name="Flipkart",
        category="ecommerce",
        official_domains=("flipkart.com",),
        aliases=("flipkart",),
        official_helpline_note="Official Flipkart domain is flipkart.com.",
    ),
    BrandProfile(
        name="WhatsApp",
        category="social",
        official_domains=("whatsapp.com", "whatsapp.net"),
        aliases=("whatsapp",),
        official_helpline_note="Official WhatsApp domain is whatsapp.com.",
    ),
    BrandProfile(
        name="PayPal",
        category="payments",
        official_domains=("paypal.com",),
        aliases=("paypal",),
        official_helpline_note="Official PayPal domain is paypal.com.",
    ),
    BrandProfile(
        name="Microsoft",
        category="tech",
        official_domains=("microsoft.com", "live.com", "office.com"),
        aliases=("microsoft", "office 365", "outlook"),
        official_helpline_note="Official Microsoft domains are microsoft.com and live.com.",
    ),
    BrandProfile(
        name="Apple",
        category="tech",
        official_domains=("apple.com", "icloud.com"),
        aliases=("apple", "icloud", "apple id"),
        official_helpline_note="Official Apple domains are apple.com and icloud.com.",
    ),
    BrandProfile(
        name="Netflix",
        category="tech",
        official_domains=("netflix.com",),
        aliases=("netflix",),
        official_helpline_note="Official Netflix domain is netflix.com.",
    ),
)


# Matches explicit http/https/hxxp URLs and upi:// deep links
EXPLICIT_URL_RE = re.compile(
    r"(?i)\b(?:https?|hxxps?|upi)://[^\s<>\"'\]\)]+",
    re.UNICODE,
)
BARE_DOMAIN_URL_RE = re.compile(
    r"(?i)(?<![@\w.-])\b(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9-]{1,63})+\.(?:com|in|co\.in|org\.in|gov\.in|net|org|io|co|xyz|top|tk|ml|ga|cf|gq|click|online|site|info|biz|ly|gd|cc|club|shop|vip|icu|buzz|me|bank\.in|sbi)(?:/[^\s<>\"'\]\)]*)?",
    re.UNICODE,
)
EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
UPI_HANDLE_RE = re.compile(
    r"\b[A-Za-z0-9._-]{2,}@(?:okaxis|okicici|okhdfcbank|oksbi|ybl|ibl|axl|paytm|apl|upi|fbl|barodampay|icici|sbi|hdfcbank)\b",
    re.IGNORECASE,
)
PHONE_RE = re.compile(r"(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)")


@dataclass
class PreprocessedData:
    normalized_text: str
    extracted_urls: list[str] = field(default_factory=list)
    extracted_emails: list[str] = field(default_factory=list)
    extracted_upi_handles: list[str] = field(default_factory=list)
    extracted_phones: list[str] = field(default_factory=list)
    claimed_brand: BrandProfile | None = None
    claimed_entity_label: str | None = None
    claimed_entity_source: str | None = None
    all_mentioned_brands: list[BrandProfile] = field(default_factory=list)
    email_header_finding: EmailHeaderFinding | None = None


def _clean_trailing_punctuation(url: str) -> str:
    return url.rstrip(".,;:!?)\"'")


def extract_urls(text: str) -> list[str]:
    found: list[str] = []
    seen: set[str] = set()

    for match in EXPLICIT_URL_RE.finditer(text):
        candidate = _clean_trailing_punctuation(match.group(0))
        if candidate.lower().startswith("hxxp://"):
            candidate = "http://" + candidate[7:]
        elif candidate.lower().startswith("hxxps://"):
            candidate = "https://" + candidate[8:]
        if candidate not in seen:
            seen.add(candidate)
            found.append(candidate)

    # Also find bare domain links not already covered by explicit URLs or email addresses
    email_spans = [(m.start(), m.end()) for m in EMAIL_RE.finditer(text)]
    for match in BARE_DOMAIN_URL_RE.finditer(text):
        start, end = match.span()
        if any(es <= start and end <= ee for es, ee in email_spans):
            continue
        candidate = _clean_trailing_punctuation(match.group(0))
        if any(candidate in existing for existing in found):
            continue
        if candidate not in seen:
            seen.add(candidate)
            found.append(candidate)

    return found


def detect_claimed_brands(text: str, sender_claim: str | None = None, email_subject: str | None = None) -> tuple[BrandProfile | None, str | None, str | None, list[BrandProfile]]:
    combined_parts = [p for p in [sender_claim, email_subject, text] if p]
    combined = unicodedata.normalize("NFKC", " ".join(combined_parts)).lower()

    matched_brands: list[BrandProfile] = []
    for brand in BRAND_REGISTRY:
        for alias in brand.aliases:
            pattern = rf"(?<![a-z0-9]){re.escape(alias)}(?![a-z0-9])"
            if re.search(pattern, combined):
                if brand not in matched_brands:
                    matched_brands.append(brand)
                break

    if sender_claim:
        sender_lower = sender_claim.lower()
        for brand in matched_brands:
            if any(re.search(rf"(?<![a-z0-9]){re.escape(a)}(?![a-z0-9])", sender_lower) for a in brand.aliases):
                return brand, brand.name, "User-specified sender / claimed brand", matched_brands
        return (matched_brands[0] if matched_brands else None), sender_claim, "User-specified sender / claimed brand", matched_brands

    if matched_brands:
        return matched_brands[0], matched_brands[0].name, "Detected inside submitted message text", matched_brands

    # Generic authority claim check (e.g., "Customs Department", "Cyber Cell", "Bank Manager")
    generic_authorities = (
        ("Cyber Crime / Police Authority", r"\b(?:cyber\s*cell|cbi|police|ncb|enforcement directorate)\b"),
        ("Customs / Courier Authority", r"\b(?:customs\s*department|customs\s*clearance|parcel\s*department)\b"),
        ("Bank / Financial Institution", r"\b(?:bank\s*customer\s*care|kyc\s*department|credit\s*card\s*team|your\s*bank)\b"),
        ("HR / Recruitment Team", r"\b(?:hr\s*department|hiring\s*team|recruitment\s*team)\b"),
    )
    for label, pat in generic_authorities:
        if re.search(pat, combined):
            return None, label, "Generic organizational claim in message text", []

    return None, None, None, []


def parse_email_headers(
    raw_headers: str | None,
    claimed_brand: BrandProfile | None = None,
) -> EmailHeaderFinding | None:
    if not raw_headers or not raw_headers.strip():
        return None

    from_email = None
    reply_to_email = None
    spf = None
    dkim = None
    dmarc = None
    warnings: list[str] = []

    for line in raw_headers.splitlines():
        lower = line.lower().strip()
        if lower.startswith("from:"):
            m = EMAIL_RE.search(line)
            if m:
                from_email = m.group(0).lower()
        elif lower.startswith("reply-to:"):
            m = EMAIL_RE.search(line)
            if m:
                reply_to_email = m.group(0).lower()
        elif "spf=" in lower or "dkim=" in lower or "dmarc=" in lower:
            spf_m = re.search(r"spf\s*=\s*([a-z]+)", lower)
            dkim_m = re.search(r"dkim\s*=\s*([a-z]+)", lower)
            dmarc_m = re.search(r"dmarc\s*=\s*([a-z]+)", lower)
            if spf_m:
                spf = spf_m.group(1)
            if dkim_m:
                dkim = dkim_m.group(1)
            if dmarc_m:
                dmarc = dmarc_m.group(1)

    from_dom = from_email.rsplit("@", 1)[-1] if from_email and "@" in from_email else None
    reply_dom = reply_to_email.rsplit("@", 1)[-1] if reply_to_email and "@" in reply_to_email else None

    if from_dom and reply_dom and from_dom != reply_dom:
        warnings.append(
            f"From domain ('{from_dom}') differs from Reply-To domain ('{reply_dom}'), a classic email redirection tactic."
        )

    if claimed_brand and from_dom:
        if not any(from_dom == o or from_dom.endswith("." + o) for o in claimed_brand.official_domains):
            warnings.append(
                f"Header From domain '{from_dom}' does not match {claimed_brand.name}'s official domains ({', '.join(claimed_brand.official_domains)})."
            )

    for auth_name, status in (("SPF", spf), ("DKIM", dkim), ("DMARC", dmarc)):
        if status in {"fail", "softfail", "permerror", "temperror"}:
            warnings.append(f"Email authentication header reports {auth_name}={status}.")

    if not any([from_email, reply_to_email, spf, dkim, dmarc]):
        return None

    return EmailHeaderFinding(
        from_email=from_email,
        from_domain=from_dom,
        reply_to_email=reply_to_email,
        reply_to_domain=reply_dom,
        spf_status=spf,
        dkim_status=dkim,
        dmarc_status=dmarc,
        mismatch_warnings=warnings,
    )


def preprocess_message(
    content: str,
    input_type: str,
    sender_claim: str | None = None,
    email_subject: str | None = None,
    email_headers: str | None = None,
) -> PreprocessedData:
    combined_for_extract = content
    if email_subject:
        combined_for_extract = f"{email_subject}\n{content}"
    if email_headers:
        combined_for_extract = f"{combined_for_extract}\n{email_headers}"

    urls = extract_urls(combined_for_extract)
    if input_type == "url" and content.strip() and content.strip() not in urls:
        urls.insert(0, content.strip())

    emails = list(dict.fromkeys(EMAIL_RE.findall(combined_for_extract)))
    upi_handles = list(dict.fromkeys(UPI_HANDLE_RE.findall(combined_for_extract)))
    phones = list(dict.fromkeys(PHONE_RE.findall(combined_for_extract)))

    brand, label, source, all_brands = detect_claimed_brands(
        content, sender_claim=sender_claim, email_subject=email_subject
    )
    header_finding = parse_email_headers(email_headers, claimed_brand=brand)

    return PreprocessedData(
        normalized_text=unicodedata.normalize("NFKC", content),
        extracted_urls=urls,
        extracted_emails=emails,
        extracted_upi_handles=upi_handles,
        extracted_phones=phones,
        claimed_brand=brand,
        claimed_entity_label=label,
        claimed_entity_source=source,
        all_mentioned_brands=all_brands,
        email_header_finding=header_finding,
    )
