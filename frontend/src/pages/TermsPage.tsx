import { Container, PageHeader, PageTransition, Prose, Stack } from '../components/ui';

export function TermsPage() {
  return (
    <PageTransition>
      <Container narrow>
        <Stack gap={6}>
          <PageHeader>
            <Stack gap={2}>
              <span className="ui-overline">Usage Terms &amp; Disclaimers</span>
              <h1 className="ui-title">Terms of Service</h1>
              <span className="ui-small ui-mono ui-muted">Effective Date: November 28, 2026</span>
            </Stack>
          </PageHeader>

          <Prose>
            <h2>1. Purpose of Service</h2>
            <p>
              Sift provides automated, explainable scam-indicator analysis and cybersecurity
              awareness education. All Scam Library examples and Awareness Quiz scenarios are
              fictionalized educational illustrations.
            </p>

            <h2>2. No Guarantee of Safety</h2>
            <p>
              Risk assessments (<code>HIGH RISK</code>, <code>MEDIUM RISK</code>,{' '}
              <code>LOW RISK</code>, and <code>INSUFFICIENT EVIDENCE</code>) are heuristic guidance
              based on available text and URL indicators. A <code>LOW RISK</code> result does not
              certify that a message, sender, or website is authentic or safe. You remain
              responsible for verifying financial, legal, and account requests directly through
              official channels.
            </p>

            <h2>3. Acceptable Use</h2>
            <p>
              You agree not to misuse Sift to scan internal or private network infrastructure,
              attempt server-side request forgery (SSRF), overwhelm the service with automated
              scraping, or submit sensitive authentication secrets (OTPs, PINs, passwords, CVVs).
            </p>

            <h2>4. Not Legal or Financial Advice</h2>
            <p>
              Information in the Reporting Guide and Scam Library is provided for public
              cyber-literacy awareness and does not constitute formal legal, banking, or
              law-enforcement representation. In active fraud emergencies in India, contact 1930,
              your bank, and{' '}
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
              >
                https://cybercrime.gov.in/
              </a>
              .
            </p>
          </Prose>
        </Stack>
      </Container>
    </PageTransition>
  );
}
