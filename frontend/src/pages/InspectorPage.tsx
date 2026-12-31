import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, PageTransition, Stack } from '../components/ui';
import { InspectorPanel } from '../components/InspectorPanel';
import type { InputType } from '../types';

export function InspectorPage() {
  const [searchParams] = useSearchParams();

  const { initialMode, sampleText, autorun, notice } = useMemo(() => {
    const mode = searchParams.get('mode');
    const typeParam = searchParams.get('type') as InputType | null;
    const sample = searchParams.get('sample') || '';
    const runNow = searchParams.get('autorun') === '1';

    let resolved: InputType = 'sms';
    if (mode === 'url') {
      resolved = 'url';
    } else if (typeParam && ['sms', 'whatsapp', 'email', 'url', 'text'].includes(typeParam)) {
      resolved = typeParam;
    }

    const sampleNotice = sample
      ? runNow
        ? 'Submitted from example lookup'
        : 'Educational example loaded'
      : null;

    return {
      initialMode: resolved,
      sampleText: sample,
      autorun: runNow,
      notice: sampleNotice,
    };
  }, [searchParams]);

  return (
    <PageTransition>
      <Stack gap={6}>
        <PageHeader>
          <Stack gap={2}>
            <h1 className="ui-title ca-serif-title">
              Scam &amp; URL Inspector<span className="ca-crimson-dot">.</span>
            </h1>
            <p className="ui-text ui-muted">
              Examine suspicious SMS forwards, WhatsApp messages, emails, web links, or QR payment
              requests without ever visiting unverified destinations.
            </p>
          </Stack>
        </PageHeader>

        <InspectorPanel
          initialMode={initialMode}
          initialContent={sampleText}
          autorun={autorun}
          initialNotice={notice}
        />
      </Stack>
    </PageTransition>
  );
}
