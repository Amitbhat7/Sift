import { Container, PageHeader, PageTransition, Prose, Stack } from '../components/ui';

export function PrivacyPolicyPage() {
  return (
    <PageTransition>
      <Container narrow>
        <Stack gap={6}>
          <PageHeader>
            <Stack gap={2}>
              <span className="ui-overline">Data Handling &amp; User Control</span>
              <h1 className="ui-title">Privacy Policy</h1>
              <span className="ui-small ui-mono ui-muted">Effective Date: November 28, 2026</span>
            </Stack>
          </PageHeader>

          <Prose>
            <h2>1. Data Minimization by Default</h2>
            <p>
              Sift is designed to analyze suspicious messages and URLs without retaining
              sensitive submitted text by default. When you run an inspection in the Scam Inspector
              with the history checkbox unchecked, your message text is processed in memory to
              generate the explanation report and is not written to the Analysis History database
              table.
            </p>

            <h2>2. Opt-In Analysis History</h2>
            <p>
              If you explicitly check &ldquo;Save numeric-redacted report summary to Analysis
              History&rdquo;, Sift stores the generated assessment, structured findings,
              timestamp, and a short redacted preview in which 4-to-16 digit numeric sequences (such
              as potential OTPs, phone numbers, or card numbers) are replaced with{' '}
              <code>[REDACTED-NUM]</code>. Please still avoid submitting personal passwords, UPI
              PINs, or private banking secrets.
            </p>

            <h2>3. Third-Party URL &amp; Threat Intelligence Services</h2>
            <p>
              When a submission contains a valid public web URL and external threat-intelligence API
              keys (such as Google Safe Browsing or VirusTotal) are configured on the backend
              server, only the extracted URL is sent to those reputation APIs. The surrounding SMS,
              WhatsApp, or email message text is never transmitted to URL reputation providers.
            </p>

            <h2>4. Optional Grounded Explanation Mode</h2>
            <p>
              By default, Sift runs entirely on its local deterministic rule and inspection
              engine. If an administrator enables the optional grounded LLM explanation mode, only
              structured, non-secret findings (not raw credentials) are formatted into plain-language
              summaries.
            </p>

            <h2>5. Your Deletion &amp; Control Rights</h2>
            <p>
              Any report saved via opt-in history can be permanently deleted individually or cleared
              in bulk from the Analysis History page at any time. Sift does not require user
              accounts, advertising trackers, or third-party behavioral analytics cookies.
            </p>
          </Prose>
        </Stack>
      </Container>
    </PageTransition>
  );
}
