import { Suspense, lazy, useCallback, useEffect, useId, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Check,
  ChevronDown,
  ClipboardPaste,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  QrCode,
  RotateCcw,
  Search,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Alert,
  Checkbox,
  Field,
  Grid,
  Input,
  Row,
  Stack,
  Textarea,
} from './ui';
import { AppLink } from './AppLink';
import { MorphIcon } from './MorphIcon';
import { PendulumWaveLoader } from './PendulumWaveLoader';
import { ThreePartReport } from './ThreePartReport';

const ScanParticleField = lazy(() => import('./ScanParticleField'));
import { apiClient } from '../api/client';
import { EDUCATIONAL_SAMPLES, type SampleCase } from '../data/samples';
import {
  DURATION_MICRO,
  EASE_PRECISE,
  EXPAND_PANEL_TRANSITION,
  MASK_REVEAL_VARIANTS,
} from '../motion/primitives';
import { withMinBeat } from '../utils/withMinBeat';
import type { AnalysisResponse, InputType } from '../types';

const INPUT_TABS: {
  value: InputType;
  label: string;
  buttonLabel: string;
  placeholder: string;
  icon: typeof MessageSquare;
}[] = [
  {
    value: 'sms',
    label: 'SMS / Text',
    buttonLabel: 'Inspect message',
    placeholder: 'Paste a suspicious SMS, courier alert, KYC notice, or Hinglish text message…',
    icon: MessageSquare,
  },
  {
    value: 'whatsapp',
    label: 'WhatsApp',
    buttonLabel: 'Inspect chat message',
    placeholder: 'Paste a suspicious WhatsApp forward, job offer, or collection pressure message…',
    icon: MessageCircle,
  },
  {
    value: 'email',
    label: 'Email',
    buttonLabel: 'Inspect email',
    placeholder: 'Paste the email body here. Open optional details to inspect From, Reply-To, and SPF.',
    icon: Mail,
  },
  {
    value: 'url',
    label: 'URL / QR',
    buttonLabel: 'Inspect link',
    placeholder: 'https://example-login-verify.xyz/kyc or upi://pay?pa=… (links are never opened)',
    icon: Link2,
  },
];

const SCAN_PHASES = [
  'Normalizing confusables and obfuscated keywords',
  'Resolving URL structure and claimed vs actual host',
  'Inspecting social engineering and pressure signals',
  'Assembling evidence breakdown and safety guidance',
];

const MAX_CONTENT_CHARS = 15000;

async function decodeQrFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not read uploaded image'));
      img.src = objectUrl;
    });
    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);
    const code = jsQR(imgData.data, width, height);
    return code?.data?.trim() || null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function InspectorPanel({
  initialMode = 'sms',
  initialContent = '',
  autorun = false,
  initialNotice = null,
  externalSample = null,
  externalSampleVersion = 0,
}: {
  initialMode?: InputType;
  initialContent?: string;
  autorun?: boolean;
  initialNotice?: string | null;
  externalSample?: SampleCase | null;
  externalSampleVersion?: number;
}) {
  const instanceId = useId();
  const reduced = useReducedMotion();

  const [inputType, setInputType] = useState<InputType>(initialMode);
  const [content, setContent] = useState<string>(initialContent);
  const [analyzedContent, setAnalyzedContent] = useState<string>('');
  const [senderClaim, setSenderClaim] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailHeaders, setEmailHeaders] = useState<string>('');
  const [showMetaFields, setShowMetaFields] = useState<boolean>(false);
  const [showEmailHeaders, setShowEmailHeaders] = useState<boolean>(false);
  const [showSamples, setShowSamples] = useState<boolean>(false);
  const [saveToHistory, setSaveToHistory] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [scanPhaseIdx, setScanPhaseIdx] = useState<number>(0);
  const [decodingQr, setDecodingQr] = useState<boolean>(false);
  const [pastedConfirm, setPastedConfirm] = useState<boolean>(false);
  const [qrConfirm, setQrConfirm] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisResponse | null>(null);
  const [activeSampleNotice, setActiveSampleNotice] = useState<string | null>(initialNotice);

  const autoRanKey = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!loading) {
      setScanPhaseIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setScanPhaseIdx((prev) => Math.min(SCAN_PHASES.length - 1, prev + 1));
    }, 125);
    return () => window.clearInterval(timer);
  }, [loading]);

  const runAnalysis = useCallback(
    async (
      targetType: InputType,
      targetContent: string,
      targetClaim: string,
      targetSubject: string,
      targetHeaders: string,
      shouldSave: boolean
    ) => {
      const trimmed = targetContent.trim();
      if (!trimmed) {
        setError('Please enter a message, email excerpt, or link before inspecting.');
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const apiPromise =
          targetType === 'url'
            ? apiClient.analyzeUrl({
                url: trimmed,
                claimed_brand: targetClaim.trim() || undefined,
                save_to_history: shouldSave,
              })
            : apiClient.analyzeMessage({
                input_type: targetType,
                content: trimmed,
                sender_claim: targetClaim.trim() || undefined,
                email_subject:
                  targetType === 'email' && targetSubject.trim()
                    ? targetSubject.trim()
                    : undefined,
                email_headers:
                  targetType === 'email' && targetHeaders.trim()
                    ? targetHeaders.trim()
                    : undefined,
                save_to_history: shouldSave,
              });
        const result = await withMinBeat(apiPromise, 480);
        setAnalyzedContent(trimmed);
        setReport(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to complete inspection');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setInputType(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!initialContent) return;
    setContent(initialContent);
    setActiveSampleNotice(initialNotice);
    const runKey = `${initialMode}:${initialContent}:${autorun}`;
    if (autorun && autoRanKey.current !== runKey) {
      autoRanKey.current = runKey;
      void runAnalysis(initialMode, initialContent, '', '', '', false);
    }
  }, [initialMode, initialContent, autorun, initialNotice, runAnalysis]);

  const applySampleCase = useCallback((sample: SampleCase) => {
    setInputType(sample.inputType);
    setContent(sample.content);
    setSenderClaim(sample.senderClaim || '');
    setEmailSubject(sample.emailSubject || '');
    setEmailHeaders(sample.emailHeaders || '');
    setShowMetaFields(Boolean(sample.senderClaim || sample.emailSubject));
    setShowEmailHeaders(Boolean(sample.emailHeaders));
    setError(null);
    setReport(null);
    setActiveSampleNotice(`${sample.tag}: ${sample.label}`);
  }, []);

  useEffect(() => {
    if (externalSample && externalSampleVersion > 0) {
      applySampleCase(externalSample);
    }
  }, [externalSample, externalSampleVersion, applySampleCase]);

  const handlePasteClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        setActiveSampleNotice('Press Ctrl+V or Cmd+V directly in the input field to paste');
        return;
      }
      const clipText = await navigator.clipboard.readText();
      if (!clipText) {
        setActiveSampleNotice('Clipboard is currently empty');
        return;
      }
      setContent(clipText.slice(0, MAX_CONTENT_CHARS));
      setActiveSampleNotice(null);
      if (error) setError(null);
      setPastedConfirm(true);
      window.setTimeout(() => setPastedConfirm(false), 1800);
    } catch {
      setActiveSampleNotice('Clipboard access blocked by browser — use Ctrl+V inside the box');
    }
  };

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDecodingQr(true);
    setError(null);
    try {
      const decoded = await withMinBeat(decodeQrFile(file), 240);
      if (!decoded) {
        setError(
          'No readable QR payload found in that image. Try cropping closer to the QR square.'
        );
        return;
      }
      setInputType('url');
      setContent(decoded);
      setActiveSampleNotice('Decoded locally from QR image (destination not opened)');
      setQrConfirm(true);
      window.setTimeout(() => setQrConfirm(false), 1800);
      await runAnalysis('url', decoded, senderClaim, '', '', saveToHistory);
    } catch {
      setError('Could not process that image file. Try a clear PNG, JPG, or WebP screenshot.');
    } finally {
      setDecodingQr(false);
    }
  };

  const handleClear = () => {
    setContent('');
    setAnalyzedContent('');
    setSenderClaim('');
    setEmailSubject('');
    setEmailHeaders('');
    setError(null);
    setReport(null);
    setActiveSampleNotice(null);
    setPastedConfirm(false);
    setQrConfirm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAnalysis(inputType, content, senderClaim, emailSubject, emailHeaders, saveToHistory);
  };

  const activeTabMeta = INPUT_TABS.find((t) => t.value === inputType) || INPUT_TABS[0];
  const maxLimit = inputType === 'url' ? 2048 : MAX_CONTENT_CHARS;
  const scanState = loading
    ? 'analyzing'
    : error
    ? content.trim()
      ? 'error'
      : 'invalid'
    : report
    ? 'completed'
    : isFocused
    ? 'focused'
    : 'idle';

  return (
    <div className="ca-inspector-instrument">
      <form
        onSubmit={handleSubmit}
        className="ca-instrument-frame"
        data-scan-state={scanState}
      >
        <div className="ca-instrument-topbar">
          <div className="ca-mode-tabs" role="tablist" aria-label="Inspection input mode">
            {INPUT_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = inputType === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`ca-mode-tab ${selected ? 'ca-mode-tab--active' : ''}`}
                  onClick={() => {
                    setInputType(tab.value);
                    setError(null);
                  }}
                >
                  <Icon className="ca-mode-tab-icon" strokeWidth={1.75} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {selected ? (
                    <motion.span
                      layoutId={`inspector-tab-line-${instanceId}`}
                      className="ca-mode-tab-line"
                      transition={
                        reduced ? { duration: 0 } : { duration: DURATION_MICRO, ease: EASE_PRECISE }
                      }
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="ca-instrument-tools" aria-label="Input helpers">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleQrFileChange}
              style={{ display: 'none' }}
              aria-label="Upload QR code image"
            />
            <button
              type="button"
              className={`ca-tool-btn ${pastedConfirm ? 'ca-tool-btn--confirmed ca-confirm-pulse' : ''}`}
              onClick={handlePasteClipboard}
            >
              <MorphIcon stateKey={pastedConfirm ? 'pasted' : 'paste'}>
                {pastedConfirm ? (
                  <Check size={15} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <ClipboardPaste size={15} strokeWidth={1.75} aria-hidden="true" />
                )}
              </MorphIcon>
              <span>{pastedConfirm ? 'Pasted' : 'Paste'}</span>
            </button>
            <button
              type="button"
              className={`ca-tool-btn ${qrConfirm ? 'ca-tool-btn--confirmed ca-confirm-pulse' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              disabled={decodingQr}
            >
              <MorphIcon stateKey={qrConfirm ? 'qr-done' : 'qr'}>
                {qrConfirm ? (
                  <Check size={15} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <QrCode size={15} strokeWidth={1.75} aria-hidden="true" />
                )}
              </MorphIcon>
              <span>{decodingQr ? 'Reading QR…' : qrConfirm ? 'QR Ready' : 'QR Image'}</span>
            </button>
            <button
              type="button"
              className="ca-tool-btn"
              onClick={() => setShowSamples((v) => !v)}
              aria-expanded={showSamples}
            >
              <span>Examples</span>
              <ChevronDown
                size={14}
                strokeWidth={1.75}
                className={`ca-finding-chevron ${showSamples ? 'ca-finding-chevron--open' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {showSamples ? (
            <motion.div
              key="samples-drawer"
              className="ca-samples-drawer"
              initial={reduced ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={reduced ? undefined : { height: 0, opacity: 0 }}
              transition={EXPAND_PANEL_TRANSITION}
              style={{ overflow: 'hidden' }}
            >
              <Stack gap={2}>
                <span className="ui-small ui-strong">
                  Load a sample scenario directly into the workspace:
                </span>
                <Row gap={2}>
                  {EDUCATIONAL_SAMPLES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      className="ca-sample-btn"
                      onClick={() => {
                        applySampleCase(sample);
                        setShowSamples(false);
                      }}
                    >
                      {sample.label}
                    </button>
                  ))}
                </Row>
              </Stack>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="ca-instrument-body">
          {activeSampleNotice ? (
            <div className="ca-sample-notice ui-small ui-mono">{activeSampleNotice}</div>
          ) : null}

          <div className="ca-input-field-wrap">
            {inputType === 'url' ? (
              <Input
                aria-label="Suspicious URL or UPI deep link"
                maxLength={maxLimit}
                value={content}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onValueChange={(val) => {
                  setContent(val);
                  setActiveSampleNotice(null);
                  if (error) setError(null);
                }}
                placeholder={activeTabMeta.placeholder}
                className="ui-mono ca-instrument-input"
              />
            ) : (
              <Textarea
                aria-label="Suspicious message or email content"
                rows={5}
                maxLength={maxLimit}
                value={content}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onValueChange={(val) => {
                  setContent(val);
                  setActiveSampleNotice(null);
                  if (error) setError(null);
                }}
                placeholder={activeTabMeta.placeholder}
                className="ca-instrument-textarea"
              />
            )}

            <div className="ca-input-meta-row">
              <span className="ui-small ui-mono ca-counter">
                {content.length.toLocaleString()} / {maxLimit.toLocaleString()} chars
              </span>

              <div className="ca-meta-toggles">
                <button
                  type="button"
                  className="ca-inline-toggle"
                  onClick={() => setShowMetaFields((v) => !v)}
                >
                  {showMetaFields ? 'Hide sender context' : '+ Optional sender / brand context'}
                </button>
                {inputType === 'email' ? (
                  <button
                    type="button"
                    className="ca-inline-toggle"
                    onClick={() => setShowEmailHeaders((v) => !v)}
                  >
                    {showEmailHeaders ? 'Hide email headers' : '+ Raw email headers'}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {showMetaFields || inputType === 'email' ? (
              <motion.div
                key="meta-fields"
                initial={reduced ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={reduced ? undefined : { height: 0, opacity: 0 }}
                transition={EXPAND_PANEL_TRANSITION}
                style={{ overflow: 'hidden' }}
              >
                <Grid min="16rem">
                  {showMetaFields ? (
                    <Field
                      label="Claimed Sender / Brand (Optional)"
                      hint="Examples: SBI, India Post, Income Tax, PhonePe"
                    >
                      <Input
                        maxLength={120}
                        value={senderClaim}
                        onValueChange={setSenderClaim}
                        placeholder="e.g., SBI, India Post, Income Tax"
                      />
                    </Field>
                  ) : null}

                  {inputType === 'email' ? (
                    <Field label="Email Subject Line (Optional)">
                      <Input
                        maxLength={240}
                        value={emailSubject}
                        onValueChange={setEmailSubject}
                        placeholder="Paste the email subject line"
                      />
                    </Field>
                  ) : null}
                </Grid>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {inputType === 'email' && showEmailHeaders ? (
              <motion.div
                key="email-headers"
                initial={reduced ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={reduced ? undefined : { height: 0, opacity: 0 }}
                transition={EXPAND_PANEL_TRANSITION}
                style={{ overflow: 'hidden' }}
              >
                <Field
                  label="Raw Email Headers (Optional)"
                  hint="Paste From, Reply-To, and Authentication-Results to inspect SPF/DKIM mismatches"
                >
                  <Textarea
                    rows={3}
                    maxLength={6000}
                    value={emailHeaders}
                    onValueChange={setEmailHeaders}
                    className="ui-mono"
                    placeholder={
                      'From: Support <alerts@sbi.co.in>\nReply-To: verify@gmail.com\nAuthentication-Results: spf=fail dkim=fail'
                    }
                  />
                </Field>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {error ? (
            <Alert tone="danger" title="Inspection notice">
              {error}
            </Alert>
          ) : null}

          <div className="ca-instrument-footer">
            <Checkbox checked={saveToHistory} onCheckedChange={setSaveToHistory}>
              Save redacted summary to History (opt-in)
            </Checkbox>

            <div className="ca-instrument-actions">
              <button
                type="button"
                className="ca-tool-btn ca-tool-btn--quiet"
                onClick={handleClear}
                disabled={loading || (!content && !report && !senderClaim)}
              >
                <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Clear</span>
              </button>

              <button type="submit" className="ca-btn-crimson ca-btn-primary-scan" disabled={loading}>
                <MorphIcon stateKey={loading ? 'scanning' : 'idle'}>
                  <Search size={16} strokeWidth={1.85} aria-hidden="true" />
                </MorphIcon>
                <span>{loading ? 'Inspecting…' : activeTabMeta.buttonLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      <p className="ca-privacy-note ui-small">
        Submitted text is analyzed locally and server-side to extract patterns and destinations
        without opening links or retaining raw inputs unless you opt in above. Never submit real
        passwords, OTPs, or PINs.
      </p>

      {loading ? (
        <div className="ca-report-mount">
          <div className="ca-scan-progress" role="status" aria-live="polite">
            <div className="ca-scan-progress-head">
              <span className="ui-small ui-strong">Inspecting submitted content…</span>
              <span className="ui-small ui-mono ui-muted">
                Step 0{scanPhaseIdx + 1} / 0{SCAN_PHASES.length}
              </span>
            </div>
            <div className="ca-scan-track">
              <div
                className="ca-scan-fill"
                style={{ width: `${((scanPhaseIdx + 1) / SCAN_PHASES.length) * 100}%` }}
              />
            </div>
            <div className="ca-scan-pendulum-row">
              <PendulumWaveLoader compact />
              <span className="ui-small ui-muted ui-mono">{SCAN_PHASES[scanPhaseIdx]}</span>
            </div>
            <Suspense fallback={null}>
              <ScanParticleField sampleText={content} />
            </Suspense>
          </div>
        </div>
      ) : null}

      {!loading && report ? (
        <motion.div
          className="ca-report-mount"
          variants={MASK_REVEAL_VARIANTS}
          initial={reduced ? false : 'hidden'}
          animate="visible"
          custom={0}
        >
          <Stack gap={4}>
            <div
              className={`ca-assessment-seam ca-assessment-seam--${
                report.risk_assessment.risk_category === 'HIGH_RISK'
                  ? 'high'
                  : report.risk_assessment.risk_category === 'MEDIUM_RISK'
                  ? 'med'
                  : 'low'
              }`}
            >
              <span className="ui-small ui-mono">
                {report.risk_assessment.risk_label} · {report.risk_assessment.indicator_count}{' '}
                indicator(s) flagged — assessment only, submitted content remains external
              </span>
            </div>
            {report.saved_to_history && report.report_id ? (
              <div className="ca-confirm-banner ca-confirm-pulse">
                <Alert tone="info" title="Saved to Analysis History">
                  <Row between gap={3}>
                    <span>Numeric details were masked before storing this record.</span>
                    <AppLink to={`/history?report=${report.report_id}`} className="ui-link">
                      Open in History
                    </AppLink>
                  </Row>
                </Alert>
              </div>
            ) : null}
            <ThreePartReport report={report} submittedText={analyzedContent} />
          </Stack>
        </motion.div>
      ) : null}
    </div>
  );
}
