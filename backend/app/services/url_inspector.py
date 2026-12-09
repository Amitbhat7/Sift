from __future__ import annotations

import ipaddress
import socket
from urllib.parse import parse_qs, urljoin, urlparse

import httpx
import tldextract

from app.config import settings
from app.schemas import UpiLinkDetails, UrlFinding
from app.services.preprocessor import BRAND_REGISTRY, BrandProfile
from app.services.threat_intel import check_url_reputation


# Offline bundled PSL extractor (avoids unexpected network calls during parsing)
_EXTRACTOR = tldextract.TLDExtract(suffix_list_urls=())

URL_SHORTENERS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "rb.gy",
    "cutt.ly",
    "shorturl.at",
    "is.gd",
    "ow.ly",
    "rebrand.ly",
    "tiny.cc",
    "surl.li",
    "short.io",
    "v.gd",
    "cli.re",
}

HIGH_ABUSE_TLDS = {
    "tk",
    "ml",
    "ga",
    "cf",
    "gq",
    "xyz",
    "top",
    "click",
    "loan",
    "win",
    "icu",
    "buzz",
    "vip",
    "online",
    "site",
    "shop",
    "work",
    "support",
    "live",
    "rest",
}

SUSPICIOUS_KEYWORDS_IN_HOST = (
    "kyc",
    "verify",
    "update",
    "secure",
    "login",
    "signin",
    "account",
    "refund",
    "claim",
    "reward",
    "bonus",
    "support",
    "helpdesk",
    "customs",
    "parcel",
    "pan",
    "aadhaar",
    "unlock",
    "reactivate",
)

SUSPICIOUS_PARAM_NAMES = {
    "otp",
    "pin",
    "cvv",
    "password",
    "pass",
    "token",
    "redirect",
    "next",
    "return_url",
    "upi",
    "pa",
    "am",
    "kyc",
    "pan",
    "card",
}

CGNAT_NET = ipaddress.ip_network("100.64.0.0/10")


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def _normalize_confusables(text: str) -> str:
    replacements = {
        "0": "o",
        "1": "l",
        "3": "e",
        "4": "a",
        "5": "s",
        "7": "t",
        "@": "a",
        "$": "s",
    }
    out = text.lower()
    for src, dst in replacements.items():
        out = out.replace(src, dst)
    out = out.replace("rn", "m").replace("vv", "w")
    return out


def is_ip_blocked_for_ssrf(ip_str: str) -> tuple[bool, str | None]:
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return True, "Invalid IP address format."

    if ip_obj.is_private:
        return True, f"Blocked private IP destination ({ip_str})."
    if ip_obj.is_loopback:
        return True, f"Blocked loopback IP destination ({ip_str})."
    if ip_obj.is_link_local:
        return True, f"Blocked link-local/metadata IP destination ({ip_str})."
    if ip_obj.is_multicast:
        return True, f"Blocked multicast IP destination ({ip_str})."
    if ip_obj.is_reserved:
        return True, f"Blocked reserved IP destination ({ip_str})."
    if ip_obj.is_unspecified:
        return True, f"Blocked unspecified IP destination ({ip_str})."
    if isinstance(ip_obj, ipaddress.IPv4Address) and ip_obj in CGNAT_NET:
        return True, f"Blocked carrier-grade NAT IP destination ({ip_str})."
    return False, None


def validate_host_ssrf(hostname: str) -> tuple[bool, str | None]:
    """Validate hostname & DNS resolution against SSRF targets."""
    host = hostname.strip().lower().rstrip(".")
    if not host:
        return True, "Empty hostname."

    if host in {"localhost", "localhost.localdomain"} or host.endswith((".local", ".internal", ".localhost")):
        return True, f"Blocked local/internal hostname ({host})."

    # Direct IP literal check
    try:
        ipaddress.ip_address(host.strip("[]"))
        return is_ip_blocked_for_ssrf(host.strip("[]"))
    except ValueError:
        pass

    try:
        infos = socket.getaddrinfo(host, None, proto=socket.IPPROTO_TCP)
    except socket.gaierror:
        # Unresolvable domain cannot be fetched, not necessarily an SSRF attempt,
        # but must not be contacted.
        return False, "Domain could not be resolved via DNS."

    for info in infos:
        resolved_ip = info[4][0]
        blocked, reason = is_ip_blocked_for_ssrf(resolved_ip)
        if blocked:
            return True, reason

    return False, None


def _detect_lookalike_brand(
    registered_domain: str,
    full_host: str,
    claimed_brand: BrandProfile | None,
) -> tuple[str | None, str | None, bool]:
    """Check if a domain imitates a known brand or mismatches the claimed brand."""
    reg_lower = registered_domain.lower()
    host_lower = full_host.lower()

    # Exact match against claimed brand's official domains
    if claimed_brand:
        if any(reg_lower == dom or reg_lower.endswith("." + dom) for dom in claimed_brand.official_domains):
            return None, None, False

    # Check if host matches ANY known official domain
    for brand in BRAND_REGISTRY:
        if reg_lower in brand.official_domains:
            if claimed_brand and brand.name != claimed_brand.name:
                return (
                    brand.name,
                    f"Message references {claimed_brand.name}, but domain belongs to {brand.name} ({reg_lower}).",
                    True,
                )
            return None, None, False

    ext = _EXTRACTOR(reg_lower)
    sld = ext.domain.lower()
    sld_norm = _normalize_confusables(sld)

    # Check brand-name embedding or typosquatting in SLD or subdomain
    candidates = [claimed_brand] if claimed_brand else []
    candidates.extend([b for b in BRAND_REGISTRY if b != claimed_brand])

    for brand in candidates:
        for official in brand.official_domains:
            official_sld = _EXTRACTOR(official).domain.lower()
            if len(official_sld) < 3:
                continue

            # 1. Brand token embedded in hyphenated/extended domain (e.g., sbi-kyc-update.com)
            if official_sld in sld or official_sld in sld_norm:
                if reg_lower != official:
                    return (
                        brand.name,
                        f"Domain '{reg_lower}' embeds '{official_sld}' outside {brand.name}'s official domain ({official}).",
                        claimed_brand is not None,
                    )

            # 2. Brand token hidden in subdomain (e.g., sbi.co.in.verify-login.xyz)
            if official_sld in host_lower and official_sld not in sld:
                return (
                    brand.name,
                    f"Subdomain places '{official_sld}' before an unrelated registered domain '{reg_lower}'.",
                    claimed_brand is not None,
                )

            # 3. Close edit distance (typosquatting like paypa1, hdfcbnak, sb1)
            dist = _levenshtein(sld_norm, official_sld)
            threshold = 1 if len(official_sld) <= 5 else 2
            if 0 < dist <= threshold and abs(len(sld_norm) - len(official_sld)) <= 2:
                return (
                    brand.name,
                    f"Domain '{reg_lower}' closely resembles official '{official}' (possible typosquatting).",
                    claimed_brand is not None,
                )

    if claimed_brand:
        return (
            None,
            f"Registered domain '{reg_lower}' does not match {claimed_brand.name}'s official domains ({', '.join(claimed_brand.official_domains)}).",
            True,
        )

    return None, None, False


def _safe_trace_redirects(normalized_url: str) -> tuple[list[str], str | None, str]:
    """Safely inspect HTTP redirect headers without executing scripts or hitting internal IPs."""
    if not settings.enable_live_url_redirect_check:
        return [], None, "disabled_by_config"

    chain: list[str] = [normalized_url]
    current = normalized_url

    try:
        with httpx.Client(
            follow_redirects=False,
            timeout=httpx.Timeout(settings.url_fetch_timeout_seconds),
            headers={"User-Agent": "Sift-URLInspector/1.0 (+safety-check; no-js)"},
        ) as client:
            for _ in range(settings.url_max_redirects):
                parsed = urlparse(current)
                host = parsed.hostname or ""
                blocked, reason = validate_host_ssrf(host)
                if blocked:
                    return chain, current, f"blocked_ssrf: {reason}"
                if reason == "Domain could not be resolved via DNS.":
                    return chain, current, "dns_unresolved"

                # Use HEAD to avoid downloading body; fallback to stream-checked GET if 405
                resp = client.head(current)
                if resp.status_code == 405:
                    with client.stream("GET", current) as stream_resp:
                        status_code = stream_resp.status_code
                        location = stream_resp.headers.get("location")
                else:
                    status_code = resp.status_code
                    location = resp.headers.get("location")

                if status_code in (301, 302, 303, 307, 308) and location:
                    next_url = urljoin(current, location)
                    next_parsed = urlparse(next_url)
                    if next_parsed.scheme.lower() not in ("http", "https") or not next_parsed.hostname:
                        return chain, current, "stopped_invalid_redirect_target"
                    next_blocked, next_reason = validate_host_ssrf(next_parsed.hostname)
                    if next_blocked:
                        return chain, current, f"blocked_redirect_ssrf: {next_reason}"
                    chain.append(next_url)
                    current = next_url
                else:
                    return chain, current, f"completed_http_{status_code}"

            return chain, current, "max_redirects_reached"
    except httpx.TimeoutException:
        return chain, current, "timeout"
    except httpx.RequestError:
        return chain, current, "unreachable_or_connection_error"


def inspect_url(
    raw_url: str,
    claimed_brand: BrandProfile | None = None,
    perform_network_checks: bool = True,
) -> UrlFinding:
    """Inspect URL structure, domain lookalikes, SSRF safety, redirects, and threat intel."""
    candidate = raw_url.strip()
    if not candidate:
        return UrlFinding(
            raw_url=raw_url,
            normalized_url=None,
            is_valid=False,
            validation_error="URL is empty.",
        )

    lowered = candidate.lower()

    # Handle UPI deep links (upi://pay?... / upi://collect?...) passively without HTTP/SSRF fetch
    if lowered.startswith("upi://"):
        parsed_upi = urlparse(candidate)
        upi_params = parse_qs(parsed_upi.query, keep_blank_values=True)
        pa = (upi_params.get("pa") or [None])[0]
        pn = (upi_params.get("pn") or [None])[0]
        am = (upi_params.get("am") or [None])[0]
        cu = (upi_params.get("cu") or [None])[0]
        tn = (upi_params.get("tn") or [None])[0]
        mode = (upi_params.get("mode") or [None])[0]
        action_host = (parsed_upi.netloc or "").lower()

        upi_warnings: list[str] = []
        if am:
            upi_warnings.append(
                f"Prefills an outgoing payment debit of {cu or 'INR'} {am} to '{pa or 'unknown VPA'}'."
            )
        else:
            upi_warnings.append(
                f"Initiates a UPI payment flow toward '{pa or 'unspecified payee'}'. Entering a UPI PIN only debits funds."
            )
        if claimed_brand and pa:
            upi_warnings.append(
                f"Verify independently inside your official {claimed_brand.name} app whether VPA '{pa}' belongs to them."
            )

        signals = [
            "UPI deep link detected (cannot be used to receive money safely with a PIN).",
            *upi_warnings,
        ]
        return UrlFinding(
            raw_url=raw_url,
            normalized_url=candidate,
            is_valid=True,
            scheme="upi",
            uses_https=False,
            is_upi_deep_link=True,
            upi_details=UpiLinkDetails(
                payee_vpa=pa,
                payee_name=pn,
                amount=am,
                currency=cu or ("INR" if am else None),
                transaction_note=tn,
                mode=mode or action_host or "pay",
                is_payment_outflow_link=True,
                warnings=upi_warnings,
            ),
            registered_domain=pa,
            redirect_check_status="skipped_upi_deep_link",
            risk_signals=signals,
        )

    # Reject dangerous non-web schemes explicitly
    for bad_scheme in ("javascript:", "data:", "vbscript:", "file:", "ftp:"):
        if lowered.startswith(bad_scheme):
            return UrlFinding(
                raw_url=raw_url,
                normalized_url=None,
                is_valid=False,
                validation_error=f"Unsupported or unsafe URL scheme ({bad_scheme.rstrip(':')}).",
                risk_signals=[f"Blocked non-HTTP scheme '{bad_scheme.rstrip(':')}'."],
            )

    if "://" not in candidate:
        normalized = "https://" + candidate
    else:
        normalized = candidate

    parsed = urlparse(normalized)
    if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc or not parsed.hostname:
        return UrlFinding(
            raw_url=raw_url,
            normalized_url=None,
            is_valid=False,
            validation_error="Malformed URL: missing valid scheme or hostname.",
        )

    hostname = parsed.hostname
    if "." not in hostname and hostname.lower() != "localhost":
        # Check if valid IP literal; otherwise malformed host
        try:
            ipaddress.ip_address(hostname.strip("[]"))
        except ValueError:
            return UrlFinding(
                raw_url=raw_url,
                normalized_url=None,
                is_valid=False,
                validation_error="Malformed URL: hostname lacks a valid domain extension.",
            )

    has_at_symbol = "@" in parsed.netloc
    has_non_ascii = any(ord(ch) > 127 for ch in hostname)
    has_punycode = "xn--" in hostname.lower()

    has_ip_host = False
    try:
        ipaddress.ip_address(hostname.strip("[]"))
        has_ip_host = True
    except ValueError:
        pass

    ext = _EXTRACTOR(hostname)
    registered_domain = ext.top_domain_under_public_suffix or hostname.lower()
    subdomain = ext.subdomain.lower()
    suffix = ext.suffix.lower()

    is_shortener = registered_domain in URL_SHORTENERS
    unusual_tld = suffix in HIGH_ABUSE_TLDS

    suspicious_subdomains: list[str] = []
    if subdomain:
        sub_tokens = [tok for tok in subdomain.replace("-", ".").split(".") if tok]
        for kw in SUSPICIOUS_KEYWORDS_IN_HOST:
            if kw in sub_tokens:
                suspicious_subdomains.append(kw)

    query_params = parse_qs(parsed.query, keep_blank_values=True)
    suspicious_params = [k for k in query_params if k.lower() in SUSPICIOUS_PARAM_NAMES]

    # Also inspect path for credential/KYC/payment lures
    path_lower = parsed.path.lower()
    for kw in ("kyc", "otp", "pin", "cvv", "verify-account", "pan-update", "refund", "claim"):
        if kw in path_lower and f"path:{kw}" not in suspicious_params:
            suspicious_params.append(f"path:{kw}")

    lookalike_brand, lookalike_reason, brand_mismatch = _detect_lookalike_brand(
        registered_domain=registered_domain,
        full_host=hostname,
        claimed_brand=claimed_brand,
    )

    # SSRF check on hostname / resolved IP
    ssrf_blocked = False
    ssrf_reason: str | None = None
    redirect_chain: list[str] = []
    final_destination: str | None = None
    redirect_status = "not_checked"

    ssrf_check_blocked, ssrf_check_reason = validate_host_ssrf(hostname)
    if ssrf_check_blocked:
        ssrf_blocked = True
        ssrf_reason = ssrf_check_reason
        redirect_status = "blocked_ssrf"
    elif perform_network_checks:
        redirect_chain, final_destination, redirect_status = _safe_trace_redirects(normalized)
        if redirect_status.startswith("blocked_"):
            ssrf_blocked = True
            ssrf_reason = redirect_status

    # Threat intelligence lookup (modular, graceful fallback if no API key)
    threat_intel = []
    if not ssrf_blocked and perform_network_checks:
        threat_intel = check_url_reputation(normalized)

    risk_signals: list[str] = []
    if parsed.scheme.lower() == "http":
        risk_signals.append("Uses unencrypted HTTP instead of HTTPS.")
    if has_ip_host:
        risk_signals.append("Uses a raw IP address instead of a registered domain name.")
    if ssrf_blocked:
        risk_signals.append(f"Destination targets a private, loopback, or reserved network address ({ssrf_reason}).")
    if has_at_symbol:
        risk_signals.append("Contains '@' in the authority section, which can obscure the actual destination host.")
    if has_non_ascii or has_punycode:
        risk_signals.append("Uses internationalized/Punycode characters that may represent a lookalike homograph domain.")
    if is_shortener:
        risk_signals.append(f"Uses URL shortener '{registered_domain}', hiding the final destination.")
    if unusual_tld:
        risk_signals.append(f"Uses high-abuse or non-standard domain extension '.{suffix}'.")
    if suspicious_subdomains:
        risk_signals.append(f"Subdomain contains sensitive lure terms ({', '.join(suspicious_subdomains)}).")
    if suspicious_params:
        risk_signals.append(f"URL path or query contains sensitive parameters ({', '.join(suspicious_params)}).")
    if lookalike_reason:
        risk_signals.append(lookalike_reason)
    if brand_mismatch and not lookalike_reason:
        risk_signals.append("Domain does not match the claimed organization's official domain.")

    # Check if redirect leads to a different domain
    if final_destination and final_destination != normalized:
        final_ext = _EXTRACTOR(urlparse(final_destination).hostname or "")
        final_reg = final_ext.top_domain_under_public_suffix
        if final_reg and final_reg != registered_domain:
            risk_signals.append(f"Redirects across domains from '{registered_domain}' to '{final_reg}'.")

    for ti in threat_intel:
        if ti.status in ("malicious", "suspicious"):
            risk_signals.append(f"{ti.provider} flagged this URL as {ti.status}: {ti.detail}")

    return UrlFinding(
        raw_url=raw_url,
        normalized_url=normalized,
        is_valid=True,
        scheme=parsed.scheme.lower(),
        uses_https=parsed.scheme.lower() == "https",
        registered_domain=registered_domain,
        subdomain=subdomain or None,
        suffix=suffix or None,
        is_shortener=is_shortener,
        has_ip_host=has_ip_host,
        has_at_symbol=has_at_symbol,
        has_punycode=has_punycode,
        has_non_ascii_homograph=has_non_ascii,
        unusual_tld=unusual_tld,
        suspicious_subdomains=suspicious_subdomains,
        suspicious_parameters=suspicious_params,
        lookalike_brand=lookalike_brand,
        lookalike_reason=lookalike_reason,
        brand_domain_mismatch=brand_mismatch,
        ssrf_blocked=ssrf_blocked,
        ssrf_reason=ssrf_reason,
        redirect_chain=redirect_chain,
        final_destination=final_destination,
        redirect_check_status=redirect_status,
        threat_intel=threat_intel,
        risk_signals=risk_signals,
    )
