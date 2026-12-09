import {
  Alert,
  Container,
  List,
  ListItem,
  PageHeader,
  PageTransition,
  Stack,
  Table,
  Timeline,
  TimelineItem,
} from '../components/ui';

export function ReportingGuidePage() {
  return (
    <PageTransition>
      <Container narrow>
        <Stack gap={8}>
          <PageHeader>
            <Stack gap={2}>
              <span className="ui-overline">Official Response Channels (India)</span>
              <h1 className="ui-title">Cybercrime &amp; Fraud Reporting Guide</h1>
              <p className="ui-text ui-muted">
                Speed matters in digital financial fraud. This guide separates urgent emergency
                actions to freeze stolen funds from evidence preservation and general reporting.
              </p>
            </Stack>
          </PageHeader>

          <Alert tone="danger" title="Immediate Emergency Action (Golden Hour)">
            If money was debited or credentials were exposed: dial{' '}
            <span className="ui-mono">1930</span> immediately, file at{' '}
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="ui-link"
            >
              https://cybercrime.gov.in/
            </a>
            , and notify your bank or UPI provider right away.
          </Alert>

          <section aria-labelledby="emergency-steps-heading">
            <Stack gap={4}>
              <h2 id="emergency-steps-heading" className="ui-heading">
                1. Emergency Response Sequence
              </h2>

              <Timeline aria-label="Emergency fraud response sequence">
                <TimelineItem
                  title="Call National Cybercrime Helpline 1930 immediately"
                  time="Step 01 · Immediate"
                  current
                >
                  Dial 1930 (Citizen Financial Cyber Fraud Reporting and Management System) as soon
                  as possible so cybercrime cells and banks can place a hold on funds moving
                  through mule accounts.
                </TimelineItem>
                <TimelineItem
                  title="File a formal complaint at cybercrime.gov.in"
                  time="Step 02 · Same Hour"
                >
                  Submit transaction details and screenshots on{' '}
                  <a
                    href="https://cybercrime.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ui-link"
                  >
                    https://cybercrime.gov.in/
                  </a>{' '}
                  (Ministry of Home Affairs / I4C) and retain the acknowledgement number.
                </TimelineItem>
                <TimelineItem
                  title="Notify your bank and UPI app support"
                  time="Step 03 · Urgent"
                >
                  Use the official helpline on the back of your card or inside your official banking
                  app to block compromised cards, freeze NetBanking, and dispute the UTR reference.
                </TimelineItem>
                <TimelineItem
                  title="Revoke remote access and rotate passwords from a clean device"
                  time="Step 04 · Containment"
                >
                  Uninstall any screen-sharing app (AnyDesk, TeamViewer, QuickSupport) or unknown
                  APK, disconnect the affected phone if needed, and change passwords from another
                  trusted device.
                </TimelineItem>
              </Timeline>
            </Stack>
          </section>

          <section aria-labelledby="evidence-heading">
            <Stack gap={4}>
              <h2 id="evidence-heading" className="ui-heading">
                2. Preserve Evidence Before Blocking or Deleting
              </h2>
              <p className="ui-small ui-muted">
                Do not delete scam messages or transaction logs before capturing clear screenshots
                and reference numbers
              </p>

              <Table>
                <thead>
                  <tr>
                    <th>Evidence Type</th>
                    <th>What to Record</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="ui-strong">UPI / Bank Transfer</td>
                    <td>
                      12-digit UTR / Transaction Reference ID, exact date and time, amount, and
                      recipient UPI ID or account number
                    </td>
                  </tr>
                  <tr>
                    <td className="ui-strong">SMS / WhatsApp / Telegram</td>
                    <td>
                      Sender phone number or SMS header, uncropped chat screenshots, group link, and
                      suspicious URLs
                    </td>
                  </tr>
                  <tr>
                    <td className="ui-strong">Phishing Email</td>
                    <td>
                      Full sender email address, subject line, timestamp, and original email headers
                      if available
                    </td>
                  </tr>
                  <tr>
                    <td className="ui-strong">Fraudulent Call</td>
                    <td>
                      Caller phone number, call duration, timestamp, and any claimed badge or ID
                      details
                    </td>
                  </tr>
                </tbody>
              </Table>
            </Stack>
          </section>

          <section aria-labelledby="preventive-heading">
            <Stack gap={4}>
              <h2 id="preventive-heading" className="ui-heading">
                3. Preventive Reporting (When No Money Was Lost)
              </h2>
              <List>
                <ListItem>
                  <Stack gap={1}>
                    <span className="ui-strong">Chakshu on Sanchar Saathi</span>
                    <span className="ui-small ui-muted">
                      Report suspected fraud calls, SMS headers, or WhatsApp impersonation attempts on
                      the Department of Telecommunications portal (sancharsaathi.gov.in).
                    </span>
                  </Stack>
                </ListItem>
                <ListItem>
                  <Stack gap={1}>
                    <span className="ui-strong">National Cyber Crime Reporting Portal</span>
                    <span className="ui-small ui-muted">
                      Even attempted scams and fake websites can be reported at{' '}
                      <a
                        href="https://cybercrime.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ui-link"
                      >
                        https://cybercrime.gov.in/
                      </a>{' '}
                      to assist authorities tracking active fraud domains.
                    </span>
                  </Stack>
                </ListItem>
                <ListItem>
                  <Stack gap={1}>
                    <span className="ui-strong">In-App &amp; Carrier Reporting</span>
                    <span className="ui-small ui-muted">
                      Use the built-in Report Spam and Block controls inside WhatsApp, SMS, and your
                      email client after saving evidence.
                    </span>
                  </Stack>
                </ListItem>
              </List>
            </Stack>
          </section>
        </Stack>
      </Container>
    </PageTransition>
  );
}
