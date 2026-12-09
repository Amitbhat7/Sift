export type InputType = 'sms' | 'whatsapp' | 'email' | 'url' | 'text';

export type RiskCategory =
  | 'HIGH_RISK'
  | 'MEDIUM_RISK'
  | 'LOW_RISK'
  | 'INSUFFICIENT_EVIDENCE';

export type EvidenceStrength = 'STRONG' | 'MODERATE' | 'LIMITED';

export type VerificationStatus =
  | 'OBSERVED_MISMATCH'
  | 'SUSPECTED_IMPERSONATION'
  | 'OFFICIAL_DOMAIN_MATCH_UNVERIFIED_SENDER'
  | 'NO_DESTINATION_FOUND'
  | 'UNVERIFIED';

export interface ThreatIntelResult {
  provider: string;
  status: 'clean' | 'malicious' | 'suspicious' | 'unavailable' | 'skipped' | 'error';
  detail: string;
  checked_url: string;
}

export interface UpiLinkDetails {
  payee_vpa?: string | null;
  payee_name?: string | null;
  amount?: string | null;
  currency?: string | null;
  transaction_note?: string | null;
  mode?: string | null;
  is_payment_outflow_link: boolean;
  warnings: string[];
}

export interface UrlFinding {
  raw_url: string;
  normalized_url: string | null;
  is_valid: boolean;
  validation_error?: string | null;
  scheme?: string | null;
  uses_https: boolean;
  is_upi_deep_link?: boolean;
  upi_details?: UpiLinkDetails | null;
  registered_domain?: string | null;
  subdomain?: string | null;
  suffix?: string | null;
  is_shortener: boolean;
  has_ip_host: boolean;
  has_at_symbol: boolean;
  has_punycode: boolean;
  has_non_ascii_homograph: boolean;
  unusual_tld: boolean;
  suspicious_subdomains: string[];
  suspicious_parameters: string[];
  lookalike_brand?: string | null;
  lookalike_reason?: string | null;
  brand_domain_mismatch: boolean;
  ssrf_blocked: boolean;
  ssrf_reason?: string | null;
  redirect_chain: string[];
  final_destination?: string | null;
  redirect_check_status: string;
  threat_intel: ThreatIntelResult[];
  risk_signals: string[];
}

export interface Part1EntityComparison {
  claimed_entity?: string | null;
  claimed_entity_source?: string | null;
  observed_domains: string[];
  observed_senders_or_handles: string[];
  verification_status: VerificationStatus;
  observed_evidence: string[];
  suspected_impersonation: string[];
  unverified_information: string[];
  summary: string;
}

export interface PsychologicalTriggerItem {
  detected_phrase: string;
  trigger_type: string;
  explanation: string;
  severity: 'high' | 'medium' | 'low';
}

export interface Part2PsychologicalTriggers {
  triggers_detected: PsychologicalTriggerItem[];
  summary: string;
}

export interface SafetyRecommendation {
  priority: 'immediate' | 'verify' | 'preventive';
  title: string;
  detail: string;
}

export interface Part3ActionableAdvice {
  recommendations: SafetyRecommendation[];
  reporting_relevance?: string | null;
  summary: string;
}

export interface EvidenceItem {
  category: string;
  indicator: string;
  detail: string;
  weight: 'high' | 'medium' | 'low';
}

export interface RiskAssessment {
  risk_category: RiskCategory;
  risk_label: string;
  summary: string;
  indicator_count: number;
  evidence_strength: EvidenceStrength;
  evidence_strength_note: string;
  supporting_evidence: EvidenceItem[];
  recommended_next_action: string;
  safety_disclaimer: string;
}

export interface TextHighlightSpan {
  start: number;
  end: number;
  text: string;
  label: string;
  severity: 'high' | 'medium' | 'low';
  explanation: string;
}

export interface SemanticSignalOut {
  category: string;
  similarity_score: number;
  confidence_band: 'HIGH' | 'MODERATE' | 'LOW';
  matched_archetype: string;
  explanation: string;
}

export interface EmailHeaderFinding {
  from_email?: string | null;
  from_domain?: string | null;
  reply_to_email?: string | null;
  reply_to_domain?: string | null;
  spf_status?: string | null;
  dkim_status?: string | null;
  dmarc_status?: string | null;
  mismatch_warnings: string[];
}

export interface AnalysisResponse {
  report_id?: string | null;
  saved_to_history: boolean;
  input_type: InputType;
  analyzed_at: string;
  detected_scam_category?: string | null;
  risk_assessment: RiskAssessment;
  part1_entity_vs_destination: Part1EntityComparison;
  part2_psychological_triggers: Part2PsychologicalTriggers;
  part3_actionable_advice: Part3ActionableAdvice;
  url_inspections: UrlFinding[];
  matched_spans?: TextHighlightSpan[];
  semantic_signal?: SemanticSignalOut | null;
  email_header_finding?: EmailHeaderFinding | null;
  explanation_mode: 'rule_engine' | 'hybrid_semantic_rules' | 'rule_engine_plus_grounded_llm';
}

export interface HistorySummaryItem {
  id: string;
  input_type: string;
  redacted_preview: string;
  risk_category: RiskCategory;
  evidence_strength: EvidenceStrength;
  indicator_count: number;
  summary: string;
  claimed_entity?: string | null;
  created_at: string;
}

export interface HistoryDetailResponse extends HistorySummaryItem {
  report: AnalysisResponse;
}

export interface ScamCategory {
  id: string;
  name: string;
  description: string;
  article_count: number;
}

export interface ScamArticleSummary {
  id: string;
  category_id: string;
  category_name: string;
  title: string;
  summary: string;
  target_region: string;
  attack_channel: string;
}

export interface ScamArticleDetail extends ScamArticleSummary {
  description: string;
  how_it_works: string[];
  warning_signs: string[];
  example_message: string;
  example_label: string;
  protection_advice: string[];
  recommended_actions: string[];
}

export interface QuizTrack {
  id: string;
  name: string;
  description: string;
  question_count: number;
}

export interface QuizQuestion {
  id: string;
  category: string;
  track: string;
  question_type: string;
  difficulty: string;
  scenario_type: string;
  prompt: string;
  message_excerpt: string;
  options: string[];
  related_scam_slug?: string | null;
}

export interface QuizQuestionFeedback {
  question_id: string;
  category: string;
  is_correct: boolean;
  selected_option_index: number;
  correct_option_index: number;
  explanation: string;
  warning_signs: string[];
  related_scam_slug?: string | null;
}

export interface CategoryScoreBreakdown {
  category: string;
  correct: number;
  total: number;
  needs_review: boolean;
}

export interface QuizSubmitResponse {
  score: number;
  total_questions: number;
  feedback: QuizQuestionFeedback[];
  category_breakdown: CategoryScoreBreakdown[];
  improvement_areas: string[];
  attempt_saved: boolean;
}

export interface CyberTip {
  id: string;
  title: string;
  content: string;
  category: string;
  action_step: string;
  priority_level: string;
}

export interface ScamScenario {
  id: string;
  title: string;
  category: string;
  victim_profile: string;
  lure_channel: string;
  turning_point: string;
  what_happened: string;
  warning_signs: string[];
  what_to_check: string[];
  safe_response: string[];
  related_scam_slug?: string | null;
}
