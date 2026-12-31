import { Grid, PageTransition, Row, Stack, buttonClass } from '../components/ui';
import { AppLink } from '../components/AppLink';
import { AwarenessSubNav } from '../components/AwarenessSubNav';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

export function AwarenessPage() {
  return (
    <PageTransition>
      <Stack gap={6}>
        <AwarenessSubNav />

        <section aria-labelledby="awareness-hub-heading">
          <Stack gap={3}>
            <h1 id="awareness-hub-heading" className="ui-display">
              Cyber Awareness Resources
            </h1>
            <p className="ui-lead ui-muted">
              Learn how common Indian and international scams operate, practise recognizing warning
              signs across message formats, and build practical verification habits.
            </p>
          </Stack>
        </section>

        <Grid min="19rem" gap={8} top className="ca-awareness-layout">
          <section className="ca-awareness-group" aria-label="Case references and walkthroughs">
            <h2 className="ui-heading">Case Reference &amp; Walkthroughs</h2>
            <div className="ca-awareness-list">
              <div className="ca-awareness-entry">
                <Stack gap={2}>
                  <Row between gap={2}>
                    <h3 className="ui-subheading">Scam Library</h3>
                    <span className="ui-small ui-mono ui-muted">22 cases in 9 categories</span>
                  </Row>
                  <p className="ui-small ui-muted">
                    Documented Indian and global fraud patterns covering KYC suspension threats, UPI
                    collect traps, digital arrest calls, APK lures, and fake job deposits—each ready
                    to test inside the Inspector.
                  </p>
                </Stack>
                <div>
                  <AppLink to="/library" className={buttonClass({ size: 'sm', variant: 'outline' })}>
                    Browse Scam Library
                  </AppLink>
                </div>
              </div>

              <div className="ca-awareness-entry">
                <Stack gap={2}>
                  <Row between gap={2}>
                    <h3 className="ui-subheading">Real-World Scenarios</h3>
                    <span className="ui-small ui-mono ui-muted">10 case walkthroughs</span>
                  </Row>
                  <p className="ui-small ui-muted">
                    Step-by-step fictional walkthroughs isolating the turning point where urgency
                    escalates and the verification check that prevents loss.
                  </p>
                </Stack>
                <div>
                  <AppLink to="/scenarios" className={buttonClass({ size: 'sm', variant: 'outline' })}>
                    Read Scenarios
                  </AppLink>
                </div>
              </div>
            </div>
          </section>

          <section className="ca-awareness-group" aria-label="Training and daily habits">
            <h2 className="ui-heading">Training &amp; Everyday Habits</h2>
            <div className="ca-awareness-list">
              <div className="ca-awareness-entry">
                <Stack gap={2}>
                  <Row between gap={2}>
                    <h3 className="ui-subheading">Awareness Quiz</h3>
                    <span className="ui-small ui-mono ui-muted">22 questions in 5 tracks</span>
                  </Row>
                  <p className="ui-small ui-muted">
                    Practice and assessment modes across four question formats: scenario checks,
                    legitimate-vs-scam comparisons, domain forensics, and incident containment.
                  </p>
                </Stack>
                <div>
                  <AppLink to="/quiz" className={buttonClass({ size: 'sm', variant: 'outline' })}>
                    Start Awareness Quiz
                  </AppLink>
                </div>
              </div>

              <div className="ca-awareness-entry">
                <Stack gap={2}>
                  <Row between gap={2}>
                    <h3 className="ui-subheading">Daily Cyber Tips</h3>
                    <span className="ui-small ui-mono ui-muted">24 practical habits</span>
                  </Row>
                  <p className="ui-small ui-muted">
                    Actionable digital hygiene rules covering OTP boundaries, UPI PIN limits, reading
                    registered domains from right to left, Aadhaar biometric locking, and family checks.
                  </p>
                </Stack>
                <div>
                  <AppLink to="/tips" className={buttonClass({ size: 'sm', variant: 'outline' })}>
                    Explore Cyber Tips
                  </AppLink>
                </div>
              </div>
            </div>
          </section>
        </Grid>

        <DisclaimerBanner />
      </Stack>
    </PageTransition>
  );
}
