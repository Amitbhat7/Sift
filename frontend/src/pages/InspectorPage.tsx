import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import jsQR from 'jsqr';
import { ChevronDown, ChevronUp, QrCode, Search } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  Grid,
  Input,
  PageHeader,
  PageTransition,
  Row,
  Segmented,
  Stack,
  Textarea,
  toast,
} from '../components/ui';
import { AppLink } from '../components/AppLink';
import { SkeletonReport } from '../components/SkeletonReport';
import { ThreePartReport } from '../components/ThreePartReport';
import { apiClient } from '../api/client';
import { EDUCATIONAL_SAMPLES, type SampleCase } from '../data/samples';
import type { AnalysisResponse, InputType } from '../types';

const INPUT_TABS: { value: InputType; label: string; hint: string }[] = [
  { value: 'sms', label: 'SMS / Text', hint: 'Paste an SMS, Hinglish forward, or copied text message' },
  { value: 'whatsapp', label: 'WhatsApp', hint: 'Paste a suspicious chat, task offer, or forward' },
  { value: 'email', label: 'Email', hint: 'Include subject, message body, and optional email headers' },
  { value: 'url', label: 'URL / QR Link', hint: 'Paste a web link or scan a QR screenshot locally' },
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

export function InspectorPage() {
  const [searchParams] = useSearchParams();
  const initialMode: InputType = searchParams.get('mode') === 'url' ? 'url' : 'sms';
  const prefill = searchParams.get('sample') || '';

  const [inputType, setInputType] = useState<InputType>(initialMode);
  const [content, setContent] = useState<string>(prefill);
  const [analyzedContent, setAnalyzedContent] = useState<string>('');
  const [senderClaim, setSenderClaim] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailHeaders, setEmailHeaders] = useState<string>('');
  const [showEmailHeaders, setShowEmailHeaders] = useState<boolean>(false);
  const [showSamples, setShowSamples] = useState<boolean>(false);
  const [saveToHistory, setSaveToHistory] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [decodingQr, setDecodingQr] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisResponse | null>(null);
  const [activeSampleNotice, setActiveSampleNotice] = useState<string | null>(null);
  const autoRanKey = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        setError('Please enter a message, email excerpt, or URL before running the inspection');
        return;
      }

      setLoading(true);
      setError(null);

      try {
        let result: AnalysisResponse;
        if (targetType === 'url') {
          result = await apiClient.analyzeUrl({
            url: trimmed,
            claimed_brand: targetClaim.trim() || undefined,
            save_to_history: shouldSave,
          });
        } else {
          result = await apiClient.analyzeMessage({
            input_type: targetType,
            content: trimmed,
            sender_claim: targetClaim.trim() || undefined,
            email_subject: targetType === 'email' && targetSubject.trim() ? targetSubject.trim() : undefined,
            email_headers: targetType === 'email' && targetHeaders.trim() ? targetHeaders.trim() : undefined,
            save_to_history: shouldSave,
          });
        }
        setAnalyzedContent(trimmed);
        setReport(result);
        if (result.saved_to_history) {
          toast.success({ title: 'Report saved to Analysis History' });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to complete inspection');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const mode = searchParams.get('mode');
    const typeParam = searchParams.get('type') as InputType | null;
    const sampleText = searchParams.get('sample');
    const autorun = searchParams.get('autorun') === '1';

    let resolvedType: InputType | null = null;
    if (mode === 'url') {
      resolvedType = 'url';
    } else if (typeParam && ['sms', 'whatsapp', 'email', 'url', 'text'].includes(typeParam)) {
      resolvedType = typeParam;
    }

    if (resolvedType) {
      setInputType(resolvedType);
    }

    if (sampleText) {
      const nextType = resolvedType ?? 'sms';
      setContent(sampleText);
      setInputType(nextType);
      setActiveSampleNotice(
        autorun ? 'Submitted from Quick Check' : 'Educational example loaded from Scam Library'
      );
      const runKey = `${nextType}:${sampleText}:${autorun}`;
      if (autorun && autoRanKey.current !== runKey) {
        autoRanKey.current = runKey;
        void runAnalysis(nextType, sampleText, '', '', '', false);
      }
    }
  }, [searchParams, runAnalysis]);

  const handleLoadSample = (sample: SampleCase) => {
    setInputType(sample.inputType);
    setContent(sample.content);
    setSenderClaim(sample.senderClaim || '');
    setEmailSubject(sample.emailSubject || '');
    setEmailHeaders(sample.emailHeaders || '');
    setShowEmailHeaders(Boolean(sample.emailHeaders));
    setError(null);
    setReport(null);
    setActiveSampleNotice(`${sample.tag}: ${sample.label}`);
  };

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDecodingQr(true);
    setError(null);
    try {
      const decoded = await decodeQrFile(file);
      if (!decoded) {
        setError('No readable QR code payload found in that image. Try cropping closer to the QR square.');
        return;
      }
      setInputType('url');
      setContent(decoded);
      setActiveSampleNotice('Decoded offline from QR image (not opened)');
      toast.success({ title: 'QR payload extracted offline' });
      await runAnalysis('url', decoded, senderClaim, '', '', saveToHistory);
    } catch {
      setError('Could not process that image file. Please try a PNG, JPG, or WebP screenshot.');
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
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAnalysis(inputType, content, senderClaim, emailSubject, emailHeaders, saveToHistory);
  };

  const activeTabMeta = INPUT_TABS.find((t) => t.value === inputType) || INPUT_TABS[0];

  return (
    <PageTransition>
      <Stack gap={8}>
        <PageHeader>
          <Stack gap={2}>
            <span className="ui-overline">Core Inspection Module</span>
            <h1 className="ui-title">Explainable Scam &amp; URL Inspector</h1>
            <p className="ui-text ui-muted">
              Submit a suspicious SMS, WhatsApp forward, email, URL, or QR screenshot. Sift inspects
              claimed identity versus actual destinations, manipulation cues (English &amp; Hinglish),
              and hybrid semantic intent without ever opening links.
            </p>
          </Stack>
        </PageHeader>

        <Card>
          <form onSubmit={handleSubmit}>
            <CardHeader>
              <Row between gap={3}>
                <Stack gap={1}>
                  <CardTitle>Submission Workspace</CardTitle>
                  <CardDescription>{activeTabMeta.hint}</CardDescription>
                </Stack>
                <Row gap={2}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleQrFileChange}
                    style={{ display: 'none' }}
                    aria-label="Upload QR code image"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    loading={decodingQr}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <QrCode className="ui-icon" aria-hidden="true" />
                    <span>{decodingQr ? 'Reading QR...' : 'Scan QR Image'}</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowSamples((v) => !v)}
                  >
                    <span>Demo Samples</span>
                    {showSamples ? (
                      <ChevronUp className="ui-icon" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="ui-icon" aria-hidden="true" />
                    )}
                  </Button>
                </Row>
              </Row>
            </CardHeader>

            <CardBody>
              <Stack gap={6}>
                <Row between gap={3}>
                  <Stack gap={2}>
                    <span className="ui-overline">1. Submission Type</span>
                    <Segmented
                      aria-label="Submission type"
                      value={inputType}
                      onValueChange={(val) => {
                        setInputType(val as InputType);
                        setError(null);
                      }}
                      items={INPUT_TABS.map((t) => ({ value: t.value, label: t.label }))}
                    />
                  </Stack>
                  {activeSampleNotice ? <Badge tone="warning">{activeSampleNotice}</Badge> : null}
                </Row>

                {showSamples ? (
                  <div className="ca-samples-drawer">
                    <Stack gap={2}>
                      <span className="ui-overline">
                        Educational Demonstration Samples (Fictional Data)
                      </span>
                      <Row gap={2}>
                        {EDUCATIONAL_SAMPLES.map((sample) => (
                          <Button
                            key={sample.id}
                            size="sm"
                            variant="outline"
                            onClick={() => handleLoadSample(sample)}
                          >
                            {sample.label}
                          </Button>
                        ))}
                      </Row>
                    </Stack>
                  </div>
                ) : null}

                <Grid min="16rem">
                  <Field
                    label="Claimed Organization / Brand (Optional)"
                    hint="Examples: SBI, India Post, Income Tax, PhonePe"
                  >
                    <Input
                      maxLength={120}
                      value={senderClaim}
                      onValueChange={setSenderClaim}
                      placeholder="e.g., SBI, India Post, Income Tax"
                    />
                  </Field>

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

                {inputType === 'email' ? (
                  <Stack gap={2}>
                    <div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowEmailHeaders((v) => !v)}
                      >
                        {showEmailHeaders ? 'Hide Raw Email Headers' : '+ Check Email Headers (From / Reply-To / SPF)'}
                      </Button>
                    </div>
                    {showEmailHeaders ? (
                      <Field
                        label="Raw Email Headers (Optional)"
                        hint="Paste From, Reply-To, and Authentication-Results lines to detect spoofing or SPF/DKIM failures"
                      >
                        <Textarea
                          rows={3}
                          maxLength={6000}
                          value={emailHeaders}
                          onValueChange={setEmailHeaders}
                          className="ui-mono"
                          placeholder={'From: Support <alerts@sbi.co.in>\nReply-To: verify@gmail.com\nAuthentication-Results: spf=fail dkim=fail'}
                        />
                      </Field>
                    ) : null}
                  </Stack>
                ) : null}

                <Field
                  label={
                    inputType === 'url'
                      ? 'Suspicious URL or UPI Deep Link to Inspect'
                      : 'Suspicious Message or Email Content'
                  }
                  hint={`${content.length.toLocaleString()} / ${MAX_CONTENT_CHARS.toLocaleString()} characters · Submissions are not stored by default. Never paste real OTPs, UPI PINs, or passwords.`}
                  error={error ?? undefined}
                >
                  {inputType === 'url' ? (
                    <Input
                      maxLength={2048}
                      value={content}
                      onValueChange={(val) => {
                        setContent(val);
                        setActiveSampleNotice(null);
                        if (error) setError(null);
                      }}
                      placeholder="https://example-login-verify.xyz/kyc or upi://pay?pa=..."
                      className="ui-mono"
                    />
                  ) : (
                    <Textarea
                      rows={6}
                      maxLength={MAX_CONTENT_CHARS}
                      value={content}
                      onValueChange={(val) => {
                        setContent(val);
                        setActiveSampleNotice(null);
                        if (error) setError(null);
                      }}
                      placeholder="Paste the English or Hinglish message text here. Do not include your personal passwords, PINs, or real OTPs."
                    />
                  )}
                </Field>

                <Checkbox checked={saveToHistory} onCheckedChange={setSaveToHistory}>
                  Save numeric-redacted report summary to private browser History (opt-in)
                </Checkbox>
              </Stack>
            </CardBody>

            <CardFooter>
              <Row between gap={3} style={{ width: '100%' }}>
                <Button variant="ghost" onClick={handleClear} disabled={loading && !content}>
                  Clear Input
                </Button>
                <Button type="submit" variant="primary" loading={loading}>
                  <Search className="ui-icon" aria-hidden="true" />
                  <span>{loading ? 'Analysing...' : 'Analyse'}</span>
                </Button>
              </Row>
            </CardFooter>
          </form>
        </Card>

        {loading ? <SkeletonReport /> : null}

        {!loading && report ? (
          <Stack gap={4}>
            {report.saved_to_history && report.report_id ? (
              <Alert tone="info" title="Saved to Analysis History">
                <Row between gap={3}>
                  <span>
                    Report ID: <span className="ui-mono">{report.report_id.slice(0, 8)}</span>
                  </span>
                  <AppLink to={`/history?report=${report.report_id}`} className="ui-link">
                    View in History &rarr;
                  </AppLink>
                </Row>
              </Alert>
            ) : null}
            <ThreePartReport report={report} submittedText={analyzedContent} />
          </Stack>
        ) : null}
      </Stack>
    </PageTransition>
  );
}
