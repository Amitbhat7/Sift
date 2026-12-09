from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


InputType = Literal["sms", "whatsapp", "email", "url", "text"]
RiskCategory = Literal["HIGH_RISK", "MEDIUM_RISK", "LOW_RISK", "INSUFFICIENT_EVIDENCE"]
EvidenceStrength = Literal["STRONG", "MODERATE", "LIMITED"]
VerificationStatus = Literal[
    "OBSERVED_MISMATCH",
    "SUSPECTED_IMPERSONATION",
    "OFFICIAL_DOMAIN_MATCH_UNVERIFIED_SENDER",
    "NO_DESTINATION_FOUND",
    "UNVERIFIED",
]


class AnalyzeRequest(BaseModel):
    input_type: InputType = Field(default="text")
    content: str = Field(..., min_length=1, max_length=15000)
    sender_claim: str | None = Field(default=None, max_length=120)
    email_subject: str | None = Field(default=None, max_length=240)
    email_headers: str | None = Field(default=None, max_length=6000)
    save_to_history: bool = Field(default=False)


class UrlAnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=3, max_length=2048)
    claimed_brand: str | None = Field(default=None, max_length=120)
    save_to_history: bool = Field(default=False)


class ThreatIntelResult(BaseModel):
    provider: str
    status: Literal["clean", "malicious", "suspicious", "unavailable", "skipped", "error"]
    detail: str
    checked_url: str


class UpiLinkDetails(BaseModel):
    payee_vpa: str | None = None
    payee_name: str | None = None
    amount: str | None = None
    currency: str | None = None
    transaction_note: str | None = None
    mode: str | None = None
    is_payment_outflow_link: bool = True
    warnings: list[str] = Field(default_factory=list)


class UrlFinding(BaseModel):
    raw_url: str
    normalized_url: str | None
    is_valid: bool
    validation_error: str | None = None
    scheme: str | None = None
    uses_https: bool = False
    is_upi_deep_link: bool = False
    upi_details: UpiLinkDetails | None = None
    registered_domain: str | None = None
    subdomain: str | None = None
    suffix: str | None = None
    is_shortener: bool = False
    has_ip_host: bool = False
    has_at_symbol: bool = False
    has_punycode: bool = False
    has_non_ascii_homograph: bool = False
    unusual_tld: bool = False
    suspicious_subdomains: list[str] = Field(default_factory=list)
    suspicious_parameters: list[str] = Field(default_factory=list)
    lookalike_brand: str | None = None
    lookalike_reason: str | None = None
    brand_domain_mismatch: bool = False
    ssrf_blocked: bool = False
    ssrf_reason: str | None = None
    redirect_chain: list[str] = Field(default_factory=list)
    final_destination: str | None = None
    redirect_check_status: str = "not_checked"
    threat_intel: list[ThreatIntelResult] = Field(default_factory=list)
    risk_signals: list[str] = Field(default_factory=list)


class Part1EntityComparison(BaseModel):
    claimed_entity: str | None = None
    claimed_entity_source: str | None = None
    observed_domains: list[str] = Field(default_factory=list)
    observed_senders_or_handles: list[str] = Field(default_factory=list)
    verification_status: VerificationStatus
    observed_evidence: list[str] = Field(default_factory=list)
    suspected_impersonation: list[str] = Field(default_factory=list)
    unverified_information: list[str] = Field(default_factory=list)
    summary: str


class PsychologicalTriggerItem(BaseModel):
    detected_phrase: str
    trigger_type: str
    explanation: str
    severity: Literal["high", "medium", "low"]


class Part2PsychologicalTriggers(BaseModel):
    triggers_detected: list[PsychologicalTriggerItem] = Field(default_factory=list)
    summary: str


class SafetyRecommendation(BaseModel):
    priority: Literal["immediate", "verify", "preventive"]
    title: str
    detail: str


class Part3ActionableAdvice(BaseModel):
    recommendations: list[SafetyRecommendation] = Field(default_factory=list)
    reporting_relevance: str | None = None
    summary: str


class EvidenceItem(BaseModel):
    category: str
    indicator: str
    detail: str
    weight: Literal["high", "medium", "low"]


class RiskAssessment(BaseModel):
    risk_category: RiskCategory
    risk_label: str
    summary: str
    indicator_count: int
    evidence_strength: EvidenceStrength
    evidence_strength_note: str
    supporting_evidence: list[EvidenceItem] = Field(default_factory=list)
    recommended_next_action: str
    safety_disclaimer: str


class TextHighlightSpan(BaseModel):
    start: int
    end: int
    text: str
    label: str
    severity: Literal["high", "medium", "low"]
    explanation: str


class SemanticSignalOut(BaseModel):
    category: str
    similarity_score: float
    confidence_band: Literal["HIGH", "MODERATE", "LOW"]
    matched_archetype: str
    explanation: str


class EmailHeaderFinding(BaseModel):
    from_email: str | None = None
    from_domain: str | None = None
    reply_to_email: str | None = None
    reply_to_domain: str | None = None
    spf_status: str | None = None
    dkim_status: str | None = None
    dmarc_status: str | None = None
    mismatch_warnings: list[str] = Field(default_factory=list)


class AnalysisResponse(BaseModel):
    report_id: str | None = None
    saved_to_history: bool = False
    input_type: InputType
    analyzed_at: datetime
    detected_scam_category: str | None = None
    risk_assessment: RiskAssessment
    part1_entity_vs_destination: Part1EntityComparison
    part2_psychological_triggers: Part2PsychologicalTriggers
    part3_actionable_advice: Part3ActionableAdvice
    url_inspections: list[UrlFinding] = Field(default_factory=list)
    matched_spans: list[TextHighlightSpan] = Field(default_factory=list)
    semantic_signal: SemanticSignalOut | None = None
    email_header_finding: EmailHeaderFinding | None = None
    explanation_mode: Literal[
        "rule_engine",
        "hybrid_semantic_rules",
        "rule_engine_plus_grounded_llm",
    ] = "rule_engine"


class HistorySummaryItem(BaseModel):
    id: str
    input_type: str
    redacted_preview: str
    risk_category: str
    evidence_strength: str
    indicator_count: int
    summary: str
    claimed_entity: str | None = None
    created_at: datetime


class HistoryDetailResponse(HistorySummaryItem):
    report: AnalysisResponse


class ScamCategoryOut(BaseModel):
    id: str
    name: str
    description: str
    article_count: int = 0


class ScamArticleSummaryOut(BaseModel):
    id: str
    category_id: str
    category_name: str
    title: str
    summary: str
    target_region: str
    attack_channel: str = "SMS / WhatsApp / Web"


class ScamArticleDetailOut(ScamArticleSummaryOut):
    description: str
    how_it_works: list[str]
    warning_signs: list[str]
    example_message: str
    example_label: str
    protection_advice: list[str]
    recommended_actions: list[str]


class QuizQuestionOut(BaseModel):
    id: str
    category: str
    track: str
    question_type: str
    difficulty: str
    scenario_type: str
    prompt: str
    message_excerpt: str
    options: list[str]
    related_scam_slug: str | None = None


class QuizTrackOut(BaseModel):
    id: str
    name: str
    description: str
    question_count: int


class QuizSubmissionItem(BaseModel):
    question_id: str
    selected_option_index: int


class QuizSubmitRequest(BaseModel):
    answers: list[QuizSubmissionItem]
    save_attempt: bool = False


class QuizQuestionFeedback(BaseModel):
    question_id: str
    category: str
    is_correct: bool
    selected_option_index: int
    correct_option_index: int
    explanation: str
    warning_signs: list[str]
    related_scam_slug: str | None = None


class CategoryScoreBreakdown(BaseModel):
    category: str
    correct: int
    total: int
    needs_review: bool


class QuizSubmitResponse(BaseModel):
    score: int
    total_questions: int
    feedback: list[QuizQuestionFeedback]
    category_breakdown: list[CategoryScoreBreakdown]
    improvement_areas: list[str]
    attempt_saved: bool = False


class CyberTipOut(BaseModel):
    id: str
    title: str
    content: str
    category: str
    action_step: str
    priority_level: str


class ScamScenarioOut(BaseModel):
    id: str
    title: str
    category: str
    victim_profile: str
    lure_channel: str = "SMS / Call"
    turning_point: str = ""
    what_happened: str
    warning_signs: list[str]
    what_to_check: list[str]
    safe_response: list[str]
    related_scam_slug: str | None = None
