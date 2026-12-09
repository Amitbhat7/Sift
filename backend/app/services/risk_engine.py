from __future__ import annotations

from dataclasses import dataclass

from app.schemas import (
    EvidenceItem,
    EvidenceStrength,
    PsychologicalTriggerItem,
    RiskAssessment,
    RiskCategory,
    SemanticSignalOut,
    UrlFinding,
)
from app.services.phrase_detector import PhraseDetectionResult
from app.services.preprocessor import PreprocessedData
from app.services.validator import ValidatedInput


SAFETY_DISCLAIMER = (
    "Sift provides automated security guidance based on observed text and URL indicators. "
    "A low-risk assessment does not guarantee that a message, sender, or website is safe."
)


@dataclass
class RiskEvaluation:
    assessment: RiskAssessment
    dominant_scam_category: str | None


def _email_domain(email: str) -> str:
    return email.rsplit("@", 1)[-1].lower() if "@" in email else ""


def evaluate_risk(
    validated: ValidatedInput,
    preprocessed: PreprocessedData,
    phrase_result: PhraseDetectionResult,
    psych_triggers: list[PsychologicalTriggerItem],
    url_findings: list[UrlFinding],
    semantic_signal: SemanticSignalOut | None = None,
) -> RiskEvaluation:
    evidence: list[EvidenceItem] = []

    if validated.had_zero_width_obfuscation:
        evidence.append(
            EvidenceItem(
                category="Obfuscation",
                indicator="Hidden zero-width characters detected",
                detail="Invisible Unicode characters were embedded in the text, a technique sometimes used to evade keyword filters.",
                weight="medium",
            )
        )

    if validated.had_obfuscation_evasion:
        evidence.append(
            EvidenceItem(
                category="Obfuscation",
                indicator="Obfuscated keywords detected (dotted / spaced / homoglyph text)",
                detail="Characters or symbols were inserted inside security keywords (e.g., K.Y.C, O-T-P, or stylized Unicode) to bypass spam filters.",
                weight="medium",
            )
        )

    if validated.had_prompt_injection_pattern:
        evidence.append(
            EvidenceItem(
                category="Manipulation",
                indicator="Embedded instruction-override phrasing",
                detail="The submitted text contains phrases attempting to override automated analysis instructions.",
                weight="medium",
            )
        )

    # Optional email header authentication & From/Reply-To checks
    if preprocessed.email_header_finding and preprocessed.email_header_finding.mismatch_warnings:
        for warn in preprocessed.email_header_finding.mismatch_warnings:
            evidence.append(
                EvidenceItem(
                    category="Email Header Forensics",
                    indicator="Header domain mismatch or authentication failure",
                    detail=warn,
                    weight="high",
                )
            )

    # Phrase detection evidence
    for rule, excerpt in phrase_result.matched_rules:
        evidence.append(
            EvidenceItem(
                category=rule.scam_category,
                indicator=rule.indicator_label,
                detail=f"{rule.explanation} (Matched: \"{excerpt}\")",
                weight=rule.weight,  # type: ignore[arg-type]
            )
        )

    # Psychological triggers not already duplicated as primary evidence
    for trig in psych_triggers:
        if trig.trigger_type in {"Artificial Urgency", "Account Suspension Threat", "Fear-Based Messaging", "Bypass Normal Procedures"}:
            evidence.append(
                EvidenceItem(
                    category="Psychological Manipulation",
                    indicator=f"Trigger: {trig.trigger_type}",
                    detail=f"{trig.explanation} (Phrase: \"{trig.detected_phrase}\")",
                    weight="high" if trig.severity == "high" else "medium",
                )
            )

    # Email sender domain mismatch check
    if preprocessed.claimed_brand and preprocessed.extracted_emails:
        official = preprocessed.claimed_brand.official_domains
        for email in preprocessed.extracted_emails:
            dom = _email_domain(email)
            if dom and not any(dom == o or dom.endswith("." + o) for o in official):
                is_freemail = dom in {"gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "rediffmail.com", "proton.me", "protonmail.com"}
                evidence.append(
                    EvidenceItem(
                        category="Identity Mismatch",
                        indicator="Sender or contact email uses non-official domain",
                        detail=(
                            f"Message references {preprocessed.claimed_brand.name}, but contains email '{email}' "
                            f"({'free webmail provider' if is_freemail else 'unrelated domain'}) rather than {', '.join(official)}."
                        ),
                        weight="high" if is_freemail else "medium",
                    )
                )

    # URL findings
    has_malicious_intel = False
    has_brand_mismatch_or_lookalike = False
    has_valid_url = any(u.is_valid for u in url_findings)

    for uf in url_findings:
        if not uf.is_valid:
            if uf.risk_signals:
                evidence.append(
                    EvidenceItem(
                        category="URL Security",
                        indicator="Blocked unsafe URL scheme",
                        detail=uf.validation_error or "URL uses a non-HTTP/HTTPS scheme.",
                        weight="high",
                    )
                )
            continue

        if uf.is_upi_deep_link and uf.upi_details:
            upi_weight = (
                "high"
                if any(
                    r.rule_id in {"upi_receive_pin_trap", "hinglish_upi_pin_lure", "upi_cashback_refund_lure"}
                    for r, _ in phrase_result.matched_rules
                )
                else "medium"
            )
            evidence.append(
                EvidenceItem(
                    category="UPI Payment Link",
                    indicator=f"UPI outflow link to '{uf.upi_details.payee_vpa or 'unknown VPA'}'",
                    detail="; ".join(uf.upi_details.warnings)
                    or "UPI deep link requests outgoing payment authorization; never use a payment link to receive money.",
                    weight=upi_weight,
                )
            )
            continue

        if uf.lookalike_brand or uf.brand_domain_mismatch:
            has_brand_mismatch_or_lookalike = True
            evidence.append(
                EvidenceItem(
                    category="Domain Impersonation",
                    indicator=f"Suspicious domain '{uf.registered_domain}'",
                    detail=uf.lookalike_reason or "Domain does not match the claimed organization.",
                    weight="high",
                )
            )

        if uf.has_ip_host or uf.has_at_symbol or uf.has_punycode or uf.has_non_ascii_homograph:
            evidence.append(
                EvidenceItem(
                    category="URL Obfuscation",
                    indicator=f"Deceptive URL structure in '{uf.raw_url}'",
                    detail="; ".join(
                        s for s in uf.risk_signals if any(k in s for k in ("IP", "'@'", "Punycode", "homograph"))
                    ),
                    weight="high",
                )
            )

        if uf.ssrf_blocked:
            evidence.append(
                EvidenceItem(
                    category="Network Safety",
                    indicator="Private or reserved network destination",
                    detail=uf.ssrf_reason or "URL resolves to a restricted internal network address.",
                    weight="high",
                )
            )

        if uf.is_shortener:
            evidence.append(
                EvidenceItem(
                    category="URL Obfuscation",
                    indicator=f"Shortened link ({uf.registered_domain})",
                    detail="URL shorteners conceal the final website destination until opened.",
                    weight="medium",
                )
            )

        if uf.unusual_tld:
            evidence.append(
                EvidenceItem(
                    category="URL Structure",
                    indicator=f"High-abuse domain extension (.{uf.suffix})",
                    detail=f"The domain '{uf.registered_domain}' uses '.{uf.suffix}', which is commonly seen in disposable phishing sites.",
                    weight="medium",
                )
            )

        if uf.suspicious_subdomains or uf.suspicious_parameters:
            terms = ", ".join(uf.suspicious_subdomains + uf.suspicious_parameters)
            evidence.append(
                EvidenceItem(
                    category="URL Structure",
                    indicator="Sensitive lure terms in subdomain or parameters",
                    detail=f"URL contains sensitive keywords/parameters ({terms}).",
                    weight="medium",
                )
            )

        if not uf.uses_https:
            evidence.append(
                EvidenceItem(
                    category="Transport Security",
                    indicator="Unencrypted HTTP link",
                    detail="The link uses HTTP rather than HTTPS, offering no transport encryption.",
                    weight="low",
                )
            )

        for ti in uf.threat_intel:
            if ti.status == "malicious":
                has_malicious_intel = True
                evidence.append(
                    EvidenceItem(
                        category="Threat Intelligence",
                        indicator=f"Flagged malicious by {ti.provider}",
                        detail=ti.detail,
                        weight="high",
                    )
                )
            elif ti.status == "suspicious":
                evidence.append(
                    EvidenceItem(
                        category="Threat Intelligence",
                        indicator=f"Flagged suspicious by {ti.provider}",
                        detail=ti.detail,
                        weight="medium",
                    )
                )

    # Hybrid semantic intent fallback / corroboration
    if semantic_signal and not phrase_result.matched_rules:
        evidence.append(
            EvidenceItem(
                category="Semantic Intent Classifier",
                indicator=f"Paraphrased match: {semantic_signal.matched_archetype}",
                detail=semantic_signal.explanation,
                weight="medium",
            )
        )

    # Check if URL-only input was completely invalid (and not a blocked dangerous scheme)
    if validated.input_type == "url" and url_findings and not has_valid_url and not evidence:
        return RiskEvaluation(
            assessment=RiskAssessment(
                risk_category="INSUFFICIENT_EVIDENCE",
                risk_label="INSUFFICIENT EVIDENCE",
                summary="The submitted value could not be parsed as a valid web URL, so domain and link checks could not be completed.",
                indicator_count=0,
                evidence_strength="LIMITED",
                evidence_strength_note="No valid HTTP/HTTPS hostname was available to inspect.",
                supporting_evidence=[],
                recommended_next_action="Verify that you copied the full web address accurately (for example, starting with https://) before analyzing again.",
                safety_disclaimer=SAFETY_DISCLAIMER,
            ),
            dominant_scam_category=None,
        )

    # Check if text input has too little content to evaluate meaningfully
    if (
        validated.input_type != "url"
        and validated.word_count < 3
        and not preprocessed.extracted_urls
        and not preprocessed.extracted_upi_handles
        and not preprocessed.extracted_emails
        and not evidence
    ):
        return RiskEvaluation(
            assessment=RiskAssessment(
                risk_category="INSUFFICIENT_EVIDENCE",
                risk_label="INSUFFICIENT EVIDENCE",
                summary="The submitted text is too short or lacks enough context (links, claims, or actionable phrasing) for a meaningful scam evaluation.",
                indicator_count=0,
                evidence_strength="LIMITED",
                evidence_strength_note="Short fragments without links, sender context, or requests provide insufficient evidence.",
                supporting_evidence=[],
                recommended_next_action="Paste the complete message, including any links, sender details, or subject line, and run the inspection again.",
                safety_disclaimer=SAFETY_DISCLAIMER,
            ),
            dominant_scam_category=None,
        )

    high_count = sum(1 for item in evidence if item.weight == "high")
    medium_count = sum(1 for item in evidence if item.weight == "medium")
    total_indicators = len(evidence)

    # Determine dominant scam category
    dominant_category = phrase_result.dominant_category
    if not dominant_category and semantic_signal:
        dominant_category = semantic_signal.category
    if not dominant_category and has_brand_mismatch_or_lookalike:
        dominant_category = "Brand Impersonation / Phishing"

    # High-confidence critical rules
    critical_rule_ids = {"otp_credential_harvest", "upi_receive_pin_trap", "digital_arrest_authority", "remote_access_app_lure"}
    has_critical_rule = any(rule.rule_id in critical_rule_ids for rule, _ in phrase_result.matched_rules)

    # Risk category assignment
    if has_malicious_intel or high_count >= 2 or has_critical_rule or (has_brand_mismatch_or_lookalike and (high_count >= 1 or medium_count >= 1)):
        risk_category: RiskCategory = "HIGH_RISK"
        risk_label = "HIGH RISK"
        summary = (
            f"Multiple strong indicators of fraudulent or deceptive activity were detected ({total_indicators} indicator"
            f"{'s' if total_indicators != 1 else ''}). Treat this content as unsafe until independently verified."
        )
        next_action = (
            "Do not click any links, reply, share OTPs/PINs, or send money. Verify independently using the organization's official app or website."
        )
    elif total_indicators >= 1:
        risk_category = "MEDIUM_RISK"
        risk_label = "MEDIUM RISK"
        summary = (
            f"Some suspicious indicators were detected ({total_indicators} indicator"
            f"{'s' if total_indicators != 1 else ''}), though available evidence alone is not conclusive."
        )
        next_action = (
            "Pause before acting. Independently verify the sender and destination through official contact details rather than links inside this message."
        )
    else:
        risk_category = "LOW_RISK"
        risk_label = "LOW RISK"
        if phrase_result.benign_signals:
            summary = (
                "No significant scam or impersonation indicators were detected, and standard anti-fraud phrasing was observed. "
                "However, automated checks cannot verify the true sender identity from text alone."
            )
        else:
            summary = (
                "No significant suspicious indicators were detected by the available text and URL checks. "
                "Absence of detected indicators does not guarantee safety."
            )
        next_action = (
            "Still exercise normal caution: never share OTPs or PINs, and confirm unexpected financial or account notices directly in official apps."
        )

    # Evidence strength (strictly distinct from risk score)
    has_url_context = any(u.is_valid for u in url_findings)
    has_text_context = validated.word_count >= 6
    if (has_url_context and has_text_context and (total_indicators >= 2 or bool(phrase_result.benign_signals))) or has_malicious_intel or (has_brand_mismatch_or_lookalike and len(psych_triggers) >= 1):
        evidence_strength: EvidenceStrength = "STRONG"
        strength_note = "Multiple corroborating signals were available across message claims, phrasing, and domain structure."
    elif total_indicators >= 1 or has_url_context or validated.word_count >= 10:
        evidence_strength = "MODERATE"
        strength_note = "Assessment is based on observable text or URL structure; full sender authentication headers or live page behavior were not available."
    else:
        evidence_strength = "LIMITED"
        strength_note = "Limited context was provided, so only partial structural checks could be performed."

    return RiskEvaluation(
        assessment=RiskAssessment(
            risk_category=risk_category,
            risk_label=risk_label,
            summary=summary,
            indicator_count=total_indicators,
            evidence_strength=evidence_strength,
            evidence_strength_note=strength_note,
            supporting_evidence=evidence,
            recommended_next_action=next_action,
            safety_disclaimer=SAFETY_DISCLAIMER,
        ),
        dominant_scam_category=dominant_category,
    )
