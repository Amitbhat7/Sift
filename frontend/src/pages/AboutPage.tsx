import {
  Alert,
  Button,
  Container,
  DescriptionList,
  PageHeader,
  PageTransition,
  Row,
  Stack,
} from '../components/ui';
import { AppLink } from '../components/AppLink';

export function AboutPage() {
  return (
    <PageTransition>
      <Container narrow>
        <Stack gap={8}>
          <PageHeader>
            <Stack gap={2}>
              <span className="ui-overline">Platform Architecture &amp; Mission</span>
              <h1 className="ui-title">About Sift</h1>
              <p className="ui-text ui-muted">
                Understand the threat. Recognise the signs. Stay protected.
              </p>
            </Stack>
          </PageHeader>

          <section>
            <Stack gap={3}>
              <h2 className="ui-heading">Why Explainable Scam Detection Matters</h2>
              <p className="ui-text">
                Most consumer security tools show a binary verdict such as &ldquo;Safe&rdquo; or
                &ldquo;Scam&rdquo; without explaining how that judgment was reached. When users are
                not told why a message is manipulative, they remain vulnerable when attackers change
                wording or register a fresh domain.
              </p>
              <p className="ui-text">
                Sift pairs a transparent, rule-grounded analysis engine with Indian and
                international cyber-awareness resources so everyday users learn to recognize
                structural mismatches and social engineering tactics themselves.
              </p>
            </Stack>
          </section>

          <section>
            <Stack gap={4}>
              <h2 className="ui-heading">How the Inspection Pipeline Works</h2>
              <DescriptionList
                items={[
                  {
                    label: '1. Validation & Sanitization',
                    value:
                      'Strips control characters, detects hidden zero-width obfuscation, and isolates untrusted message content from system logic.',
                  },
                  {
                    label: '2. Entity & Token Extraction',
                    value:
                      'Identifies referenced banks, UPI apps, couriers, and government departments alongside embedded URLs, emails, and UPI handles.',
                  },
                  {
                    label: '3. Phrase & Psychological Analysis',
                    value:
                      'Evaluates scam indicators (KYC threats, UPI PIN traps, prepaid job fees, digital arrest intimidation) balanced against protective anti-fraud advisories.',
                  },
                  {
                    label: '4. URL & SSRF Inspection',
                    value:
                      'Parses registered domains, subdomains, lookalike brand spellings, Punycode, shorteners, and parameters while blocking private, loopback, and reserved IP ranges.',
                  },
                  {
                    label: '5. Modular Threat Intelligence',
                    value:
                      'Optionally queries configured reputation providers using only the URL and reports unavailability transparently when keys are not set.',
                  },
                  {
                    label: '6. Three-Part Explanation',
                    value:
                      'Separates risk category from evidence strength across Part 1 (Identity vs Destination), Part 2 (Psychological Triggers), and Part 3 (Actionable Advice).',
                  },
                ]}
              />
            </Stack>
          </section>

          <Alert tone="warning" title="Known Limitations">
            <ul className="ca-bullet-list ui-small">
              <li>
                Text-only submissions do not contain cryptographic email headers (SPF, DKIM, DMARC)
                or telecom DLT sender-ID signatures; Sift never claims a sender is verified
                from raw message text alone.
              </li>
              <li>
                Newly registered phishing domains may not yet appear in external threat intelligence
                feeds; a <span className="ui-mono">LOW RISK</span> result never guarantees safety.
              </li>
              <li>
                Sift is an educational and defensive guidance tool and does not replace
                official bank fraud desks, law enforcement investigation, or legal advice.
              </li>
            </ul>
          </Alert>

          <Row between gap={4}>
            <Row gap={4}>
              <AppLink to="/inspector" className="ui-link ui-small">
                Open Scam Inspector &rarr;
              </AppLink>
              <AppLink to="/privacy" className="ui-link ui-small">
                Privacy Policy
              </AppLink>
              <AppLink to="/terms" className="ui-link ui-small">
                Terms of Service
              </AppLink>
            </Row>
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.dispatchEvent(new CustomEvent('sift:replay-intro'))}
            >
              Replay Opening Screen
            </Button>
          </Row>
        </Stack>
      </Container>
    </PageTransition>
  );
}
