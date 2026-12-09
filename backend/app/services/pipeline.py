from __future__ import annotations

from datetime import datetime, timezone

from app.schemas import AnalysisResponse, InputType
from app.services.explainer import (
    build_part1_entity_vs_destination,
    build_part2_psychological_triggers,
    build_part3_actionable_advice,
    maybe_refine_with_grounded_llm,
)
from app.services.phrase_detector import detect_suspicious_phrases
from app.services.preprocessor import preprocess_message
from app.services.psych_detector import detect_psychological_triggers
from app.services.risk_engine import evaluate_risk
from app.services.semantic_classifier import classify_semantic_intent
from app.services.url_inspector import inspect_url
from app.services.validator import validate_and_prepare


def run_analysis_pipeline(
    input_type: InputType,
    content: str,
    sender_claim: str | None = None,
    email_subject: str | None = None,
    email_headers: str | None = None,
    perform_network_checks: bool = True,
) -> AnalysisResponse:
    """
    Execute the modular scam & URL analysis pipeline:
    1. Input validation, sanitization & deobfuscation
    2. Message preprocessing, email header parsing & entity/URL/UPI extraction
    3. Suspicious phrase detection (English + Hinglish + obfuscation-aware)
    4. Psychological trigger & inline highlight span extraction
    5. Offline hybrid TF-IDF semantic intent classification
    6-8. Passive URL & UPI deep-link inspection + SSRF/threat-intel checks
    9-11. Risk assessment & grounded three-part explanation synthesis
    """
    validated = validate_and_prepare(
        input_type=input_type,
        content=content,
        sender_claim=sender_claim,
        email_subject=email_subject,
        email_headers=email_headers,
    )

    preprocessed = preprocess_message(
        content=validated.cleaned_content,
        input_type=validated.input_type,
        sender_claim=validated.sender_claim,
        email_subject=validated.email_subject,
        email_headers=validated.email_headers,
    )

    phrase_result = detect_suspicious_phrases(
        validated.cleaned_content,
        email_subject=validated.email_subject,
        deobfuscated_text=validated.deobfuscated_content,
    )

    psych_triggers, matched_spans = detect_psychological_triggers(
        validated.cleaned_content,
        email_subject=validated.email_subject,
        deobfuscated_text=validated.deobfuscated_content,
    )

    semantic_signal = None
    if validated.input_type != "url":
        combined_semantic = (
            f"{validated.email_subject or ''} {validated.deobfuscated_content}".strip()
        )
        semantic_signal = classify_semantic_intent(combined_semantic, validated.word_count)

    url_findings = [
        inspect_url(
            raw_url=u,
            claimed_brand=preprocessed.claimed_brand,
            perform_network_checks=perform_network_checks,
        )
        for u in preprocessed.extracted_urls[:5]
    ]

    risk_eval = evaluate_risk(
        validated=validated,
        preprocessed=preprocessed,
        phrase_result=phrase_result,
        psych_triggers=psych_triggers,
        url_findings=url_findings,
        semantic_signal=semantic_signal,
    )

    part1 = build_part1_entity_vs_destination(
        validated=validated,
        preprocessed=preprocessed,
        url_findings=url_findings,
    )
    part2 = build_part2_psychological_triggers(psych_triggers)
    part3 = build_part3_actionable_advice(
        validated=validated,
        preprocessed=preprocessed,
        phrase_result=phrase_result,
        url_findings=url_findings,
        risk_assessment=risk_eval.assessment,
    )

    part1, part2, part3, mode = maybe_refine_with_grounded_llm(
        part1=part1,
        part2=part2,
        part3=part3,
        risk=risk_eval.assessment,
    )
    if mode == "rule_engine" and semantic_signal is not None:
        mode = "hybrid_semantic_rules"

    return AnalysisResponse(
        input_type=validated.input_type,
        analyzed_at=datetime.now(timezone.utc),
        detected_scam_category=risk_eval.dominant_scam_category,
        risk_assessment=risk_eval.assessment,
        part1_entity_vs_destination=part1,
        part2_psychological_triggers=part2,
        part3_actionable_advice=part3,
        url_inspections=url_findings,
        matched_spans=matched_spans,
        semantic_signal=semantic_signal,
        email_header_finding=preprocessed.email_header_finding,
        explanation_mode=mode,  # type: ignore[arg-type]
    )
