import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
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
  Tab,
  Table,
  Tabs,
  TabsList,
  TabsPanel,
  toast,
} from './ui';
import { AppLink } from './AppLink';
import { DisclaimerBanner } from './DisclaimerBanner';
import { EvidenceStrengthBadge, RiskBadge, VerificationStatusLabel } from './RiskBadge';
import { UrlInspectionPanel } from './UrlInspectionPanel';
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
        <span className="ui-overline">Inline Phrase Forensics (Click a highlight to inspect)</span>
        <Badge tone="warning">{ordered.length} highlighted cue{ordered.length === 1 ? '' : 's'}</Badge>
      </Row>
      <div className="ca-annotated-box" aria-label="Submitted message with manipulation highlights">
        {fragments.map((f) => (
          <span key={f.key}>{f.node}</span>
        ))}
      </div>
      {activeSpan ? (
        <div className="ca-highlight-detail">
          <Row between gap={2}>
            <span className="ui-strong">{activeSpan.label}</span>
            <Badge tone={activeSpan.severity === 'high' ? 'danger' : 'warning'}>
              {activeSpan.severity.toUpperCase()} SIGNAL
            </Badge>
          </Row>
          <p className="ui-small ui-muted">{activeSpan.explanation}</p>
        </div>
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
    ...risk.supporting_evidence.slice(0, 6).map((e, i) => `  ${i + 1}. [${e.weight.toUpperCase()}] ${e.indicator} — ${e.detail}`),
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

export function ThreePartReport({
  report,
  submittedText,
}: {
  report: AnalysisResponse;
  submittedText?: string;
}) {
  const [copiedBrief, setCopiedBrief] = useState(false);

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
      setCopiedBrief(true);
      toast.success({ title: 'Copied 1930 Incident Brief to clipboard' });
      window.setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      toast.error({ title: 'Could not access clipboard' });
    }
  };

  const modeLabel =
    report.explanation_mode === 'rule_engine_plus_grounded_llm'
      ? 'Rules + Semantic + LLM'
      : report.explanation_mode === 'hybrid_semantic_rules'
      ? 'Hybrid Rules + Semantic AI'
      : 'Deterministic Rules';

  return (
    <Stack gap={6} className="ui-appear">
      {/* Condensed Executive Verdict Hero Card */}
      <Card>
        <CardHeader>
          <Row between gap={3}>
            <Row gap={2}>
              <RiskBadge category={risk.risk_category} />
              <EvidenceStrengthBadge strength={risk.evidence_strength} />
              {report.detected_scam_category ? (
                <Badge tone="outline">{report.detected_scam_category}</Badge>
              ) : null}
            </Row>

            <Button size="sm" variant="outline" onClick={handleCopyBrief}>
              {copiedBrief ? (
                <Check className="ui-icon" aria-hidden="true" />
              ) : (
                <ClipboardCopy className="ui-icon" aria-hidden="true" />
              )}
              <span>{copiedBrief ? 'Copied Brief' : 'Copy 1930 Brief'}</span>
            </Button>
          </Row>
        </CardHeader>

        <CardBody>
          <Stack gap={4}>
            <Stack gap={2}>
              <h2 className="ui-heading">Verdict Summary</h2>
              <p className="ui-text">{risk.summary}</p>
            </Stack>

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

            <Cells>
              <Cell label="Risk Level">{risk.risk_label}</Cell>
              <Cell label="Signals Flagged">{risk.indicator_count}</Cell>
              <Cell label="Evidence Strength">{risk.evidence_strength}</Cell>
              <Cell label="Analysis Engine">{modeLabel}</Cell>
            </Cells>
          </Stack>
        </CardBody>
      </Card>

      {/* Clean Tabbed Forensic Deep Dive */}
      <Tabs defaultValue="summary">
        <TabsList>
          <Tab value="summary">Summary &amp; Advice</Tab>
          <Tab value="identity">
            Identity &amp; URLs ({urls.length})
          </Tab>
          <Tab value="triggers">
            Triggers &amp; AI ({part2.triggers_detected.length})
          </Tab>
          <Tab value="evidence">
            Evidence Log ({risk.supporting_evidence.length})
          </Tab>
        </TabsList>

        <TabsPanel value="summary">
          <Stack gap={6} style={{ paddingTop: 'var(--ui-space-4)' }}>
            {submittedText && matchedSpans.length > 0 ? (
              <AnnotatedMessageViewer text={submittedText} spans={matchedSpans} />
            ) : null}

            <section aria-labelledby="part3-heading">
              <Stack gap={4}>
                <Row between gap={3}>
                  <Row gap={2}>
                    <Icon icon={CheckCircle2} size="lg" />
                    <div>
                      <p className="ui-overline">Explanation Part 03</p>
                      <h3 id="part3-heading" className="ui-heading">
                        Actionable Safety Advice
                      </h3>
                    </div>
                  </Row>
                  <span className="ui-small ui-muted">{part3.summary}</span>
                </Row>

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
                              ? 'Independent Verification'
                              : 'Preventive Practice'}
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
            </section>
          </Stack>
        </TabsPanel>

        <TabsPanel value="identity">
          <Stack gap={6} style={{ paddingTop: 'var(--ui-space-4)' }}>
            <section aria-labelledby="part1-heading">
              <Stack gap={4}>
                <Row between gap={3}>
                  <Row gap={2}>
                    <Icon icon={Building2} size="lg" />
                    <div>
                      <p className="ui-overline">Explanation Part 01</p>
                      <h3 id="part1-heading" className="ui-heading">
                        Claimed Entity vs Actual Destination
                      </h3>
                    </div>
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
                              <Badge key={dom} tone="outline" className="ui-mono">
                                {dom}
                              </Badge>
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
                              <Badge key={handle} tone="neutral" className="ui-mono">
                                {handle}
                              </Badge>
                            ))}
                          </Row>
                        ) : (
                          <span className="ui-muted">None extracted</span>
                        ),
                    },
                  ]}
                />

                {emailHeaderFinding ? (
                  <Card>
                    <CardHeader>
                      <Row between gap={2}>
                        <span className="ui-strong">Email Header Diagnostics</span>
                        <Badge
                          tone={emailHeaderFinding.mismatch_warnings.length > 0 ? 'danger' : 'success'}
                        >
                          {emailHeaderFinding.mismatch_warnings.length > 0
                            ? `${emailHeaderFinding.mismatch_warnings.length} Mismatch Warning(s)`
                            : 'Headers Aligned'}
                        </Badge>
                      </Row>
                    </CardHeader>
                    <CardBody>
                      <DescriptionList
                        items={[
                          {
                            label: 'From',
                            value: <span className="ui-mono">{emailHeaderFinding.from_email || '—'}</span>,
                          },
                          {
                            label: 'Reply-To',
                            value: <span className="ui-mono">{emailHeaderFinding.reply_to_email || 'Same as From'}</span>,
                          },
                          {
                            label: 'Auth Headers',
                            value: (
                              <span className="ui-mono">
                                SPF={emailHeaderFinding.spf_status || 'n/a'} · DKIM={emailHeaderFinding.dkim_status || 'n/a'} · DMARC={emailHeaderFinding.dmarc_status || 'n/a'}
                              </span>
                            ),
                          },
                        ]}
                      />
                    </CardBody>
                  </Card>
                ) : null}

                <Grid min="16rem" top>
                  <Stack gap={2}>
                    <span className="ui-overline">Observed Evidence</span>
                    <ul className="ca-bullet-list ui-small">
                      {part1.observed_evidence.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </Stack>

                  <Stack gap={2}>
                    <span className="ui-overline">Suspected Impersonation</span>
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
                    <span className="ui-overline">Could Not Be Verified</span>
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
            </section>

            <UrlInspectionPanel urls={urls} />
          </Stack>
        </TabsPanel>

        <TabsPanel value="triggers">
          <Stack gap={6} style={{ paddingTop: 'var(--ui-space-4)' }}>
            {semanticSignal ? (
              <Card>
                <CardHeader>
                  <Row between gap={2}>
                    <Row gap={2}>
                      <Icon icon={Sparkles} size="md" />
                      <span className="ui-strong">Hybrid Semantic Intent Classifier</span>
                    </Row>
                    <Badge tone={semanticSignal.confidence_band === 'HIGH' ? 'danger' : 'warning'}>
                      {semanticSignal.confidence_band} · Score {semanticSignal.similarity_score.toFixed(2)}
                    </Badge>
                  </Row>
                </CardHeader>
                <CardBody>
                  <Stack gap={2}>
                    <span className="ui-strong">{semanticSignal.matched_archetype}</span>
                    <p className="ui-small ui-muted">{semanticSignal.explanation}</p>
                  </Stack>
                </CardBody>
              </Card>
            ) : null}

            <section aria-labelledby="part2-heading">
              <Stack gap={4}>
                <Row between gap={3}>
                  <Row gap={2}>
                    <Icon icon={AlertTriangle} size="lg" />
                    <div>
                      <p className="ui-overline">Explanation Part 02</p>
                      <h3 id="part2-heading" className="ui-heading">
                        Psychological Triggers &amp; Social Engineering
                      </h3>
                    </div>
                  </Row>
                  <Badge tone={part2.triggers_detected.length > 0 ? 'warning' : 'neutral'}>
                    {part2.triggers_detected.length} trigger
                    {part2.triggers_detected.length === 1 ? '' : 's'} detected
                  </Badge>
                </Row>

                <p className="ui-text">{part2.summary}</p>

                {part2.triggers_detected.length > 0 && (
                  <List>
                    {part2.triggers_detected.map((trigger, idx) => (
                      <ListItem key={idx}>
                        <Stack gap={2} style={{ width: '100%' }}>
                          <Row between gap={2}>
                            <span className="ui-strong">{trigger.trigger_type}</span>
                            <Badge tone={trigger.severity === 'high' ? 'danger' : 'warning'}>
                              {trigger.severity.toUpperCase()} PRESSURE
                            </Badge>
                          </Row>
                          <blockquote className="ca-quote">
                            &ldquo;{trigger.detected_phrase}&rdquo;
                          </blockquote>
                          <p className="ui-small ui-muted">
                            <span className="ui-strong">Why it is suspicious:</span> {trigger.explanation}
                          </p>
                        </Stack>
                      </ListItem>
                    ))}
                  </List>
                )}
              </Stack>
            </section>
          </Stack>
        </TabsPanel>

        <TabsPanel value="evidence">
          <Stack gap={4} style={{ paddingTop: 'var(--ui-space-4)' }}>
            <p className="ui-small ui-muted">
              <span className="ui-strong">Evidence Calibration:</span> {risk.evidence_strength_note}
            </p>
            {risk.supporting_evidence.length > 0 ? (
              <Table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Indicator</th>
                    <th>Observed Detail</th>
                    <th>Weight</th>
                  </tr>
                </thead>
                <tbody>
                  {risk.supporting_evidence.map((item, idx) => (
                    <tr key={idx}>
                      <td className="ui-mono">{item.category}</td>
                      <td className="ui-strong">{item.indicator}</td>
                      <td>{item.detail}</td>
                      <td>
                        <Badge
                          tone={
                            item.weight === 'high'
                              ? 'danger'
                              : item.weight === 'medium'
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {item.weight.toUpperCase()}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <Alert tone="info" title="No Scam Indicators Recorded">
                No heuristic, URL, or semantic risk indicators triggered above threshold on this input.
              </Alert>
            )}
          </Stack>
        </TabsPanel>
      </Tabs>

      <DisclaimerBanner text={risk.safety_disclaimer} />
    </Stack>
  );
}
