import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  Cpu,
  ShieldAlert,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  Cell,
  Cells,
  DescriptionList,
  Grid,
  Icon,
  List,
  ListItem,
  Row,
  Stack,
} from './ui';
import { AppLink } from './AppLink';
import { DisclaimerBanner } from './DisclaimerBanner';
import { MorphIcon } from './MorphIcon';
import { EvidenceStrengthBadge, RiskBadge, VerificationStatusLabel } from './RiskBadge';
import { UrlInspectionPanel } from './UrlInspectionPanel';
import {
  CONTROLLED_SPRING,
  EXPAND_PANEL_TRANSITION,
  MASK_REVEAL_VARIANTS,
} from '../motion/primitives';
import type { AnalysisResponse, TextHighlightSpan } from '../types';

function AnnotatedMessageViewer({
  text,
  spans,
}: {
  text: string;
  spans: TextHighlightSpan[];
}) {
  const [selectedSpanIdx, setSelectedSpanIdx] = useState<number>(0);

  if (!text.trim() || spans.length === 0) {
    return null;
  }

  const ordered = [...spans].sort((a, b) => a.start - b.start);
  const fragments: Array<{ key: string; node: ReactNode }> = [];
  let cursor = 0;

  ordered.forEach((span, idx) => {
    if (span.start < cursor || span.end > text.length || span.start >= span.end) {
      return;
    }
    if (span.start > cursor) {
      fragments.push({
        key: `plain-${cursor}`,
        node: text.slice(cursor, span.start),
      });
    }
    const isActive = selectedSpanIdx === idx;
    fragments.push({
      key: `mark-${idx}`,
      node: (
        <button
          type="button"
          onClick={() => setSelectedSpanIdx(idx)}
          className={`ca-highlight-mark ${
            span.severity === 'high' ? 'ca-highlight-mark--high' : 'ca-highlight-mark--med'
          } ${isActive ? 'ca-highlight-mark--active' : ''}`}
          title={`${span.label}: ${span.explanation}`}
        >
          <span>{text.slice(span.start, span.end)}</span>
          <span className="ca-highlight-tag">{span.label}</span>
        </button>
      ),
    });
    cursor = span.end;
  });

  if (cursor < text.length) {
    fragments.push({
      key: `tail-${cursor}`,
      node: text.slice(cursor),
    });
  }

  const activeSpan = ordered[selectedSpanIdx] ?? ordered[0];

  return (
    <Stack gap={3}>
      <Row between gap={2}>
        <h4 className="ui-subheading">Highlighted Manipulation Phrases</h4>
        <span className="ui-small ui-muted">Select any phrase to inspect explanation</span>
      </Row>
      <div className="ca-annotated-box" aria-label="Submitted message with manipulation highlights">
        {fragments.map((f) => (
          <span key={f.key}>{f.node}</span>
        ))}
      </div>
      {activeSpan ? (
        <motion.div
          key={selectedSpanIdx}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16 }}
          className="ca-highlight-detail"
        >
          <Row between gap={2}>
            <span className="ui-strong">{activeSpan.label}</span>
            <span className="ui-mono ui-small">
              {activeSpan.severity.toUpperCase()} SIGNAL
            </span>
          </Row>
          <p className="ui-small ui-muted">{activeSpan.explanation}</p>
        </motion.div>
      ) : null}
    </Stack>
  );
}

function buildIncidentBrief(report: AnalysisResponse): string {
  const {
    risk_assessment: risk,
    part1_entity_vs_destination: part1,
    part2_psychological_triggers: part2,
  } = report;

  const lines = [
    'SIFT — CYBER FRAUD / SCAM INSPECTION BRIEF',
    `Analyzed At (UTC): ${report.analyzed_at}`,
    `Input Channel: ${report.input_type.toUpperCase()}`,
    `Assessment: ${risk.risk_label} (Evidence Strength: ${risk.evidence_strength})`,
    `Detected Category: ${report.detected_scam_category || 'Unclassified'}`,
    `Claimed Entity: ${part1.claimed_entity || 'None identified'}`,
    `Verification Status: ${part1.verification_status}`,
    `Observed Domains / VPAs: ${part1.observed_domains.join(', ') || 'None'}`,
    `Observed Emails / Handles / Phones: ${part1.observed_senders_or_handles.join(', ') || 'None'}`,
    '',
    'Key Suspicious Indicators:',
    ...risk.supporting_evidence
      .slice(0, 6)
      .map((e, i) => `  ${i + 1}. [${e.weight.toUpperCase()}] ${e.indicator} — ${e.detail}`),
  ];

  if (part2.triggers_detected.length > 0) {
    lines.push('', 'Quoted Psychological Triggers:');
    part2.triggers_detected.slice(0, 4).forEach((t, i) => {
      lines.push(`  ${i + 1}. ${t.trigger_type}: "${t.detected_phrase}"`);
    });
  }

  lines.push(
    '',
    'Emergency Channels (India): Call Helpline 1930 · Submit packet at https://cybercrime.gov.in/',
    'Note: Attach screenshots + 12-digit UTR number if money was transferred.'
  );
  return lines.join('\n');
}

function ExpandableFindingCard({
  title,
  meta,
  badgeTone,
  badgeLabel,
  summary,
  quote,
  defaultExpanded = false,
}: {
  title: string;
  meta?: string;
  badgeTone: 'danger' | 'warning' | 'neutral';
  badgeLabel: string;
  summary: string;
  quote?: string;
  defaultExpanded?: boolean;
}) {
  const [open, setOpen] = useState(defaultExpanded);
  const reduced = useReducedMotion();

  return (
    <motion.div
      layout={!reduced}
      transition={CONTROLLED_SPRING}
      className="ca-finding-item"
    >
      <button
        type="button"
        className="ca-finding-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div className="ca-finding-head">
          <span className="ui-strong">{title}</span>
          {meta ? <span className="ui-small ui-mono ui-muted">{meta}</span> : null}
        </div>
        <div className="ca-finding-right">
          <Badge tone={badgeTone}>{badgeLabel}</Badge>
          <ChevronDown
            size={16}
            className={`ca-finding-chevron ${open ? 'ca-finding-chevron--open' : ''}`}
            aria-hidden="true"
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduced ? undefined : { height: 0, opacity: 0 }}
            transition={EXPAND_PANEL_TRANSITION}
            style={{ overflow: 'hidden' }}
          >
            <div className="ca-finding-body">
              {quote ? <blockquote className="ca-quote">&ldquo;{quote}&rdquo;</blockquote> : null}
              <p className="ui-small ui-muted">{summary}</p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

export function ThreePartReport({
  report,
  submittedText,
}: {
  report: AnalysisResponse;
  submittedText?: string;
}) {
  const reduced = useReducedMotion();
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [showHeaderAndSemantic, setShowHeaderAndSemantic] = useState(false);

  const {
    risk_assessment: risk,
    part1_entity_vs_destination: part1,
    part2_psychological_triggers: part2,
    part3_actionable_advice: part3,
    url_inspections: urls,
    matched_spans: matchedSpans = [],
    semantic_signal: semanticSignal,
    email_header_finding: emailHeaderFinding,
  } = report;

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(buildIncidentBrief(report));
      setCopyFailed(false);
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      setCopyFailed(true);
      window.setTimeout(() => setCopyFailed(false), 2200);
    }
  };

  const modeLabel =
    report.explanation_mode === 'rule_engine_plus_grounded_llm'
      ? 'Rules + Semantic + LLM'
      : report.explanation_mode === 'hybrid_semantic_rules'
      ? 'Hybrid Rules + Semantic Model'
      : 'Deterministic Rules';

  return (
    <Stack gap={6}>
      {/* ── 1. Overall Risk Assessment ─────────────────────────────────────── */}
      <motion.div
        variants={MASK_REVEAL_VARIANTS}
        initial={reduced ? false : 'hidden'}
        animate="visible"
        custom={0}
      >
        <Card>
          <CardHeader>
            <Row between gap={3}>
              <Row gap={2}>
                <RiskBadge category={risk.risk_category} />
                <EvidenceStrengthBadge strength={risk.evidence_strength} />
                {report.detected_scam_category ? (
                  <span className="ui-small ui-muted">{report.detected_scam_category}</span>
                ) : null}
              </Row>

              <button
                type="button"
                className={`ca-tool-btn ${copiedBrief ? 'ca-tool-btn--confirmed ca-confirm-pulse' : ''}`}
                onClick={handleCopyBrief}
              >
                <MorphIcon stateKey={copiedBrief ? 'copied' : 'copy'}>
                  {copiedBrief ? (
                    <Check size={15} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <ClipboardCopy size={15} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </MorphIcon>
                <span>
                  {copiedBrief
                    ? 'Brief Copied'
                    : copyFailed
                    ? 'Clipboard Unavailable'
                    : 'Copy 1930 Brief'}
                </span>
              </button>
            </Row>
          </CardHeader>

          <CardBody>
            <Stack gap={4}>
              <Stack gap={2}>
                <h2 className="ui-heading">1. Overall Risk Assessment</h2>
                <p className="ui-text">{risk.summary}</p>
              </Stack>

              <Cells>
                <Cell label="Risk Level">{risk.risk_label}</Cell>
                <Cell label="Signals Flagged">{risk.indicator_count}</Cell>
                <Cell label="Evidence Strength">{risk.evidence_strength}</Cell>
                <Cell label="Analysis Engine">{modeLabel}</Cell>
              </Cells>
            </Stack>
          </CardBody>
        </Card>
      </motion.div>

      {/* ── 2. Claimed Entity versus Actual Destination ────────────────────── */}
      <motion.section
        aria-labelledby="part1-heading"
        className="ca-section-rule"
        variants={MASK_REVEAL_VARIANTS}
        initial={reduced ? false : 'hidden'}
        animate="visible"
        custom={1}
      >
        <Stack gap={4}>
          <Row between gap={3}>
            <Row gap={2}>
              <Icon icon={Building2} size="md" />
              <h3 id="part1-heading" className="ui-heading">
                2. Claimed Entity vs Actual Destination
              </h3>
            </Row>
            <VerificationStatusLabel status={part1.verification_status} />
          </Row>

          <p className="ui-text">{part1.summary}</p>

          <DescriptionList
            items={[
              {
                label: 'Claimed Organization / Identity',
                value: (
                  <Stack gap={1}>
                    <span className="ui-strong">
                      {part1.claimed_entity || 'No specific brand or organization named'}
                    </span>
                    {part1.claimed_entity_source ? (
                      <span className="ui-small ui-muted">{part1.claimed_entity_source}</span>
                    ) : null}
                  </Stack>
                ),
              },
              {
                label: 'Observed Domains / VPAs',
                value:
                  part1.observed_domains.length > 0 ? (
                    <Row gap={2}>
                      {part1.observed_domains.map((dom) => (
                        <code key={dom} className="ui-mono ui-small">
                          {dom}
                        </code>
                      ))}
                    </Row>
                  ) : (
                    <span className="ui-muted">None extracted</span>
                  ),
              },
              {
                label: 'Observed Emails / Handles / Phones',
                value:
                  part1.observed_senders_or_handles.length > 0 ? (
                    <Row gap={2}>
                      {part1.observed_senders_or_handles.map((handle) => (
                        <code key={handle} className="ui-mono ui-small">
                          {handle}
                        </code>
                      ))}
                    </Row>
                  ) : (
                    <span className="ui-muted">None extracted</span>
                  ),
              },
            ]}
          />

          <UrlInspectionPanel
            urls={urls}
            defaultExpandFirst={report.input_type === 'url'}
          />
        </Stack>
      </motion.section>

      {/* ── 3. Detected Psychological Manipulation Tactics ─────────────────── */}
      <motion.section
        aria-labelledby="part2-heading"
        className="ca-section-rule"
        variants={MASK_REVEAL_VARIANTS}
        initial={reduced ? false : 'hidden'}
        animate="visible"
        custom={2}
      >
        <Stack gap={6}>
          {submittedText && matchedSpans.length > 0 ? (
            <AnnotatedMessageViewer text={submittedText} spans={matchedSpans} />
          ) : null}

          <Stack gap={3}>
            <Row between gap={3}>
              <Row gap={2}>
                <Icon icon={AlertTriangle} size="md" />
                <h3 id="part2-heading" className="ui-heading">
                  3. Detected Psychological Manipulation Tactics
                </h3>
              </Row>
              <span className="ui-small ui-muted">
                {part2.triggers_detected.length} tactic
                {part2.triggers_detected.length === 1 ? '' : 's'} detected
              </span>
            </Row>

            <p className="ui-text">{part2.summary}</p>

            {part2.triggers_detected.length > 0 ? (
              <div className="ca-findings-list">
                {part2.triggers_detected.map((trigger, idx) => (
                  <ExpandableFindingCard
                    key={idx}
                    title={trigger.trigger_type}
                    badgeTone={trigger.severity === 'high' ? 'danger' : 'warning'}
                    badgeLabel={`${trigger.severity.toUpperCase()} PRESSURE`}
                    quote={trigger.detected_phrase}
                    summary={`Why it is suspicious: ${trigger.explanation}`}
                    defaultExpanded={idx === 0}
                  />
                ))}
              </div>
            ) : null}
          </Stack>
        </Stack>
      </motion.section>

      {/* ── 4. Supporting Technical Evidence & Telemetry Disclosure ─────────── */}
      <motion.section
        aria-labelledby="evidence-log-heading"
        className="ca-section-rule"
        variants={MASK_REVEAL_VARIANTS}
        initial={reduced ? false : 'hidden'}
        animate="visible"
        custom={3}
        layout={!reduced}
        transition={CONTROLLED_SPRING}
      >
        <Stack gap={4}>
          <Row between gap={2}>
            <h3 id="evidence-log-heading" className="ui-heading">
              4. Supporting Technical Evidence ({risk.supporting_evidence.length})
            </h3>
            <span className="ui-small ui-muted">Click any finding to expand or collapse details</span>
          </Row>
          <p className="ui-small ui-muted">
            <span className="ui-strong">Evidence Calibration:</span> {risk.evidence_strength_note}
          </p>

          {risk.supporting_evidence.length > 0 ? (
            <div className="ca-findings-list">
              {risk.supporting_evidence.map((item, idx) => (
                <ExpandableFindingCard
                  key={idx}
                  title={item.indicator}
                  meta={item.category}
                  badgeTone={
                    item.weight === 'high'
                      ? 'danger'
                      : item.weight === 'medium'
                      ? 'warning'
                      : 'neutral'
                  }
                  badgeLabel={item.weight.toUpperCase()}
                  summary={item.detail}
                  defaultExpanded={idx < 2}
                />
              ))}
            </div>
          ) : (
            <Alert tone="info" title="No Scam Indicators Recorded">
              No heuristic, URL, or semantic risk indicators triggered above threshold on this input.
            </Alert>
          )}

          {/* Progressive Disclosure for Email Auth, Semantic Intent & Verification Gaps */}
          <div className="ca-tech-disclosure-bar">
            <span className="ui-small ui-muted">
              Header authentication, semantic intent similarity, and verification boundaries
            </span>
            <button
              type="button"
              className="ca-tool-btn ca-tool-btn--tall"
              aria-expanded={showHeaderAndSemantic}
              onClick={() => setShowHeaderAndSemantic((v) => !v)}
            >
              <span>
                {showHeaderAndSemantic
                  ? 'Hide Extended Telemetry'
                  : 'View Extended Technical Telemetry'}
              </span>
              <ChevronDown
                size={16}
                className={`ca-finding-chevron ${showHeaderAndSemantic ? 'ca-finding-chevron--open' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showHeaderAndSemantic ? (
              <motion.div
                key="extended-telemetry"
                initial={reduced ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={reduced ? undefined : { height: 0, opacity: 0 }}
                transition={EXPAND_PANEL_TRANSITION}
                style={{ overflow: 'hidden' }}
              >
                <Stack gap={4}>
                  {emailHeaderFinding ? (
                    <div className="ca-semantic-block">
                      <Stack gap={3}>
                        <Row between gap={2}>
                          <h4 className="ui-subheading">Email Header Diagnostics</h4>
                          <Badge
                            tone={
                              emailHeaderFinding.mismatch_warnings.length > 0 ? 'danger' : 'success'
                            }
                          >
                            {emailHeaderFinding.mismatch_warnings.length > 0
                              ? `${emailHeaderFinding.mismatch_warnings.length} Mismatch Warning(s)`
                              : 'Headers Aligned'}
                          </Badge>
                        </Row>
                        <DescriptionList
                          items={[
                            {
                              label: 'From',
                              value: (
                                <span className="ui-mono">
                                  {emailHeaderFinding.from_email || '—'}
                                </span>
                              ),
                            },
                            {
                              label: 'Reply-To',
                              value: (
                                <span className="ui-mono">
                                  {emailHeaderFinding.reply_to_email || 'Same as From'}
                                </span>
                              ),
                            },
                            {
                              label: 'Auth Headers',
                              value: (
                                <span className="ui-mono">
                                  SPF={emailHeaderFinding.spf_status || 'n/a'} · DKIM=
                                  {emailHeaderFinding.dkim_status || 'n/a'} · DMARC=
                                  {emailHeaderFinding.dmarc_status || 'n/a'}
                                </span>
                              ),
                            },
                          ]}
                        />
                      </Stack>
                    </div>
                  ) : null}

                  {semanticSignal ? (
                    <div className="ca-semantic-block">
                      <Stack gap={2}>
                        <Row between gap={2}>
                          <Row gap={2}>
                            <Icon icon={Cpu} size="md" />
                            <h4 className="ui-subheading">Hybrid Semantic Intent Classifier</h4>
                          </Row>
                          <Badge
                            tone={semanticSignal.confidence_band === 'HIGH' ? 'danger' : 'warning'}
                          >
                            {semanticSignal.confidence_band} (Score{' '}
                            {semanticSignal.similarity_score.toFixed(2)})
                          </Badge>
                        </Row>
                        <p className="ui-strong">{semanticSignal.matched_archetype}</p>
                        <p className="ui-small ui-muted">{semanticSignal.explanation}</p>
                      </Stack>
                    </div>
                  ) : null}

                  <Grid min="16rem" top>
                    <Stack gap={2}>
                      <h4 className="ui-small ui-strong">Observed Evidence</h4>
                      <ul className="ca-bullet-list ui-small">
                        {part1.observed_evidence.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </Stack>

                    <Stack gap={2}>
                      <h4 className="ui-small ui-strong">Suspected Impersonation</h4>
                      {part1.suspected_impersonation.length > 0 ? (
                        <ul className="ca-bullet-list ui-small">
                          {part1.suspected_impersonation.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="ui-small ui-muted">
                          No direct domain-to-brand mismatch detected from available tokens
                        </p>
                      )}
                    </Stack>

                    <Stack gap={2}>
                      <h4 className="ui-small ui-strong">Could Not Be Verified</h4>
                      {part1.unverified_information.length > 0 ? (
                        <ul className="ca-bullet-list ui-small">
                          {part1.unverified_information.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="ui-small ui-muted">No additional verification gaps noted</p>
                      )}
                    </Stack>
                  </Grid>
                </Stack>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </Stack>
      </motion.section>

      {/* ── 5. Actionable Safety Recommendations ────────────────────────────── */}
      <motion.section
        aria-labelledby="part3-heading"
        className="ca-section-rule"
        variants={MASK_REVEAL_VARIANTS}
        initial={reduced ? false : 'hidden'}
        animate="visible"
        custom={4}
      >
        <Stack gap={4}>
          <Row between gap={3}>
            <Row gap={2}>
              <Icon icon={CheckCircle2} size="md" />
              <h3 id="part3-heading" className="ui-heading">
                5. Actionable Safety Recommendations
              </h3>
            </Row>
            <span className="ui-small ui-muted">{part3.summary}</span>
          </Row>

          <Alert
            tone={
              risk.risk_category === 'HIGH_RISK'
                ? 'danger'
                : risk.risk_category === 'MEDIUM_RISK'
                ? 'warning'
                : 'info'
            }
            title="Immediate Next Action"
          >
            {risk.recommended_next_action}
          </Alert>

          <List>
            {part3.recommendations.map((rec, idx) => (
              <ListItem key={idx}>
                <Stack gap={1}>
                  <Row gap={2}>
                    <Badge
                      tone={
                        rec.priority === 'immediate'
                          ? 'danger'
                          : rec.priority === 'verify'
                          ? 'warning'
                          : 'info'
                      }
                    >
                      {rec.priority === 'immediate'
                        ? 'Immediate Action'
                        : rec.priority === 'verify'
                        ? 'Verify Independently'
                        : 'Preventive Habit'}
                    </Badge>
                    <span className="ui-strong">{rec.title}</span>
                  </Row>
                  <p className="ui-small ui-muted">{rec.detail}</p>
                </Stack>
              </ListItem>
            ))}
          </List>

          {part3.reporting_relevance && (
            <Alert tone="danger" title="Already Interacted or Lost Funds?">
              <Stack gap={2}>
                <p className="ui-small">{part3.reporting_relevance}</p>
                <div>
                  <AppLink to="/reporting" className="ui-link ui-small">
                    <Row gap={1}>
                      <Icon icon={ShieldAlert} size="sm" />
                      <span>Open India Cybercrime Reporting Guide (1930 &amp; cybercrime.gov.in)</span>
                    </Row>
                  </AppLink>
                </div>
              </Stack>
            </Alert>
          )}
        </Stack>
      </motion.section>

      <DisclaimerBanner text={risk.safety_disclaimer} />
    </Stack>
  );
}
