from __future__ import annotations

import json
import httpx

from app.config import settings
from app.schemas import (
    Part1EntityComparison,
    Part2PsychologicalTriggers,
    Part3ActionableAdvice,
    PsychologicalTriggerItem,
    RiskAssessment,
    SafetyRecommendation,
    UrlFinding,
    VerificationStatus,
)
from app.services.phrase_detector import PhraseDetectionResult
from app.services.preprocessor import PreprocessedData
from app.services.validator import ValidatedInput


def build_part1_entity_vs_destination(
    validated: ValidatedInput,
    preprocessed: PreprocessedData,
    url_findings: list[UrlFinding],
) -> Part1EntityComparison:
    claimed_label = preprocessed.claimed_entity_label
    claimed_brand = preprocessed.claimed_brand
    observed_domains = [u.registered_domain for u in url_findings if u.is_valid and u.registered_domain]
    observed_domains = list(dict.fromkeys(observed_domains))

    senders_or_handles: list[str] = []
    senders_or_handles.extend(preprocessed.extracted_emails)
    senders_or_handles.extend(preprocessed.extracted_upi_handles)
    senders_or_handles.extend(preprocessed.extracted_phones)
    senders_or_handles = list(dict.fromkeys(senders_or_handles))

    observed_evidence: list[str] = []
    suspected_impersonation: list[str] = []
    unverified_information: list[str] = []

    if claimed_label:
        observed_evidence.append(
            f"Claimed or referenced organization: {claimed_label} ({preprocessed.claimed_entity_source})."
        )
    else:
        observed_evidence.append("No specific bank, government body, or company brand was explicitly named in the submission.")

    for uf in url_findings:
        if not uf.is_valid:
            observed_evidence.append(f"Malformed or unsafe URL token '{uf.raw_url}': {uf.validation_error}")
            continue
        desc = f"Observed registered domain '{uf.registered_domain}'"
        if uf.subdomain:
            desc += f" (subdomain '{uf.subdomain}')"
        if uf.is_shortener:
            desc += " — identified as a link shortener concealing the target destination"
        if uf.final_destination and uf.final_destination != uf.normalized_url:
            desc += f"; redirects to '{uf.final_destination}'"
        observed_evidence.append(desc + ".")

        if uf.brand_domain_mismatch or uf.lookalike_brand:
            suspected_impersonation.append(
                uf.lookalike_reason
                or f"Domain '{uf.registered_domain}' does not match {claimed_label}'s official web presence."
            )

    if preprocessed.extracted_emails:
        observed_evidence.append(f"Email address(es) found: {', '.join(preprocessed.extracted_emails)}.")
        if claimed_brand:
            for email in preprocessed.extracted_emails:
                dom = email.rsplit("@", 1)[-1].lower()
                if not any(dom == o or dom.endswith("." + o) for o in claimed_brand.official_domains):
                    suspected_impersonation.append(
                        f"Email '{email}' uses domain '{dom}' rather than {claimed_brand.name}'s official domain(s) ({', '.join(claimed_brand.official_domains)})."
                    )

    if preprocessed.extracted_upi_handles:
        observed_evidence.append(f"UPI ID(s) found: {', '.join(preprocessed.extracted_upi_handles)}.")
        unverified_information.append(
            "UPI handles cannot be verified as belonging to an official company from message text alone."
        )

    if preprocessed.extracted_phones:
        observed_evidence.append(f"Phone number(s) found: {', '.join(preprocessed.extracted_phones)}.")
        unverified_information.append(
            "Phone numbers appearing in SMS or WhatsApp text are not verified against official customer-care directories automatically."
        )

    if validated.input_type in ("sms", "whatsapp", "email", "text"):
        if validated.input_type == "email" and preprocessed.email_header_finding:
            hdr = preprocessed.email_header_finding
            observed_evidence.append(
                f"Parsed email headers — From: {hdr.from_email or 'unknown'}, Reply-To: {hdr.reply_to_email or 'same/absent'}, "
                f"SPF: {hdr.spf_status or 'unreported'}, DKIM: {hdr.dkim_status or 'unreported'}, DMARC: {hdr.dmarc_status or 'unreported'}."
            )
            for w in hdr.mismatch_warnings:
                suspected_impersonation.append(w)
        else:
            unverified_information.append(
                "Because only message text was provided (without cryptographic DKIM/SPF email headers or carrier sender-ID authentication), the true sender identity cannot be verified."
            )

    if not url_findings and not preprocessed.extracted_emails:
        unverified_information.append("No web URL or email address was present to cross-check against official domain records.")

    # Verification status determination
    has_valid_urls = any(u.is_valid for u in url_findings)
    if suspected_impersonation:
        verification_status: VerificationStatus = (
            "OBSERVED_MISMATCH" if (claimed_brand and (has_valid_urls or preprocessed.extracted_emails)) else "SUSPECTED_IMPERSONATION"
        )
        summary = suspected_impersonation[0]
    elif claimed_brand and has_valid_urls and all(not u.brand_domain_mismatch and not u.is_shortener for u in url_findings if u.is_valid):
        verification_status = "OFFICIAL_DOMAIN_MATCH_UNVERIFIED_SENDER"
        summary = (
            f"The observed domain ({', '.join(observed_domains)}) matches {claimed_brand.name}'s official domain list. "
            "However, matching a domain name in text does not verify who sent the message."
        )
    elif not has_valid_urls and not senders_or_handles:
        verification_status = "NO_DESTINATION_FOUND"
        summary = (
            f"Message references {claimed_label}, but contains no web link or email domain to compare against official destinations."
            if claimed_label
            else "No claimed organization or destination domain was detected in the submitted content."
        )
    else:
        verification_status = "UNVERIFIED"
        summary = (
            "Destination domains or contact handles were observed, but no official entity claim matched them for automated verification."
        )

    return Part1EntityComparison(
        claimed_entity=claimed_label,
        claimed_entity_source=preprocessed.claimed_entity_source,
        observed_domains=observed_domains,
        observed_senders_or_handles=senders_or_handles,
        verification_status=verification_status,
        observed_evidence=observed_evidence,
        suspected_impersonation=suspected_impersonation,
        unverified_information=unverified_information,
        summary=summary,
    )


def build_part2_psychological_triggers(
    triggers: list[PsychologicalTriggerItem],
) -> Part2PsychologicalTriggers:
    if not triggers:
        return Part2PsychologicalTriggers(
            triggers_detected=[],
            summary="No explicit social engineering or high-pressure psychological manipulation phrases were detected by the rule set.",
        )

    trigger_names = ", ".join(t.trigger_type for t in triggers[:3])
    extra = f" (+{len(triggers) - 3} more)" if len(triggers) > 3 else ""
    return Part2PsychologicalTriggers(
        triggers_detected=triggers,
        summary=f"Detected {len(triggers)} psychological manipulation technique{'s' if len(triggers) != 1 else ''}: {trigger_names}{extra}.",
    )


def build_part3_actionable_advice(
    validated: ValidatedInput,
    preprocessed: PreprocessedData,
    phrase_result: PhraseDetectionResult,
    url_findings: list[UrlFinding],
    risk_assessment: RiskAssessment,
) -> Part3ActionableAdvice:
    recs: list[SafetyRecommendation] = []
    matched_ids = {rule.rule_id for rule, _ in phrase_result.matched_rules}
    matched_cats = {rule.scam_category for rule, _ in phrase_result.matched_rules}

    has_links = any(u.is_valid for u in url_findings) or validated.input_type == "url"
    if has_links and risk_assessment.risk_category in ("HIGH_RISK", "MEDIUM_RISK"):
        recs.append(
            SafetyRecommendation(
                priority="immediate",
                title="Do not open or log into the link",
                detail="Avoid clicking links inside unsolicited messages or entering credentials, card details, or KYC data on unfamiliar domains.",
            )
        )

    if "otp_credential_harvest" in matched_ids or "kyc_suspended" in matched_ids:
        recs.append(
            SafetyRecommendation(
                priority="immediate",
                title="Never share OTPs, PINs, or CVVs",
                detail="No bank, regulator, or support agent requires your OTP, UPI PIN, ATM PIN, or password to keep an account active.",
            )
        )

    if "upi_receive_pin_trap" in matched_ids or "upi_cashback_refund_lure" in matched_ids or preprocessed.extracted_upi_handles:
        recs.append(
            SafetyRecommendation(
                priority="immediate",
                title="Decline unexpected UPI collect requests",
                detail="You never enter a UPI PIN or scan a QR code to receive money. Entering a PIN always debits money from your account.",
            )
        )

    if "remote_access_app_lure" in matched_ids:
        recs.append(
            SafetyRecommendation(
                priority="immediate",
                title="Do not install screen-sharing apps",
                detail="Uninstall or refuse AnyDesk, TeamViewer, or QuickSupport requests from unknown callers—these expose your OTPs and banking apps.",
            )
        )

    if "digital_arrest_authority" in matched_ids:
        recs.append(
            SafetyRecommendation(
                priority="immediate",
                title="Disconnect from intimidation or 'digital arrest' calls",
                detail="Indian police, CBI, TRAI, and Customs do not conduct arrests over video calls or demand money transfers to clear charges.",
            )
        )

    if "job_task_deposit" in matched_ids:
        recs.append(
            SafetyRecommendation(
                priority="verify",
                title="Verify job offers through official career portals",
                detail="Check the employer's official website directly and never pay registration, training, or task deposits to unlock payouts.",
            )
        )

    if "lottery_prize_fee" in matched_ids or "investment_guaranteed_returns" in matched_ids:
        recs.append(
            SafetyRecommendation(
                priority="verify",
                title="Do not pay advance fees or chase guaranteed returns",
                detail="Refuse any request to pay taxes or processing charges before receiving a prize, and verify investment advisers on SEBI's portal.",
            )
        )

    if preprocessed.claimed_brand:
        recs.append(
            SafetyRecommendation(
                priority="verify",
                title=f"Check {preprocessed.claimed_brand.name} independently",
                detail=f"Open the official app manually or type the verified domain directly. {preprocessed.claimed_brand.official_helpline_note}",
            )
        )
    elif risk_assessment.risk_category in ("HIGH_RISK", "MEDIUM_RISK"):
        recs.append(
            SafetyRecommendation(
                priority="verify",
                title="Verify using independent official contact details",
                detail="Look up the organization's helpline or website from a trusted source—such as the back of your bank card—rather than replying to this message.",
            )
        )

    if not recs:
        recs.append(
            SafetyRecommendation(
                priority="preventive",
                title="Verify unexpected requests independently",
                detail="Even when automated checks find low risk, confirm unusual requests through an official app or known phone number.",
            )
        )
        recs.append(
            SafetyRecommendation(
                priority="preventive",
                title="Protect authentication secrets",
                detail="Keep OTPs, UPI PINs, and account passwords private, and enable two-factor authentication on email and banking accounts.",
            )
        )

    reporting_note = None
    if risk_assessment.risk_category == "HIGH_RISK" or matched_cats:
        reporting_note = (
            "If you already clicked a link, shared credentials, or lost money in India: call the national cybercrime helpline 1930 immediately, "
            "report at https://cybercrime.gov.in/, and notify your bank or UPI app support to freeze/dispute the transaction."
        )

    return Part3ActionableAdvice(
        recommendations=recs,
        reporting_relevance=reporting_note,
        summary=f"{len(recs)} contextual recommendation{'s' if len(recs) != 1 else ''} generated from the observed findings.",
    )


def maybe_refine_with_grounded_llm(
    part1: Part1EntityComparison,
    part2: Part2PsychologicalTriggers,
    part3: Part3ActionableAdvice,
    risk: RiskAssessment,
) -> tuple[Part1EntityComparison, Part2PsychologicalTriggers, Part3ActionableAdvice, str]:
    """
    Optional grounded LLM explanation polisher.
    Never passes raw instructions for execution; only summarizes verified structured findings.
    Falls back cleanly to deterministic rule_engine output if disabled or on any error.
    """
    if not settings.llm_explanations_enabled or not settings.openai_api_key.strip():
        return part1, part2, part3, "rule_engine"

    structured_facts = {
        "risk_category": risk.risk_category,
        "evidence_strength": risk.evidence_strength,
        "claimed_entity": part1.claimed_entity,
        "observed_domains": part1.observed_domains,
        "verification_status": part1.verification_status,
        "observed_evidence": part1.observed_evidence,
        "suspected_impersonation": part1.suspected_impersonation,
        "unverified_information": part1.unverified_information,
        "triggers": [t.model_dump() for t in part2.triggers_detected],
    }

    system_prompt = (
        "You are a cybersecurity educator summarizing ONLY verified structured findings. "
        "Do not invent domains, statistics, or claims. Keep language clear for non-technical users. "
        "Return strict JSON with keys: part1_summary, part2_summary, part3_summary."
    )

    try:
        with httpx.Client(timeout=httpx.Timeout(6.0)) as client:
            resp = client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.openai_api_key.strip()}"},
                json={
                    "model": settings.openai_model,
                    "temperature": 0.2,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": json.dumps(structured_facts)},
                    ],
                },
            )
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            if isinstance(parsed.get("part1_summary"), str) and parsed["part1_summary"].strip():
                part1.summary = parsed["part1_summary"].strip()
            if isinstance(parsed.get("part2_summary"), str) and parsed["part2_summary"].strip():
                part2.summary = parsed["part2_summary"].strip()
            if isinstance(parsed.get("part3_summary"), str) and parsed["part3_summary"].strip():
                part3.summary = parsed["part3_summary"].strip()
            return part1, part2, part3, "rule_engine_plus_grounded_llm"
    except Exception:
        return part1, part2, part3, "rule_engine"
