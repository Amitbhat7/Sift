import { Badge, PageTransition } from '../components/ui';
import { AppLink } from '../components/AppLink';
import { SiftIcon } from '../components/SiftBrand';

const PRINCIPLES = [
  {
    code: '01',
    title: 'Verify the destination',
    detail: 'Sender display names can be mimicked; real domains and payment rails reveal truth.',
  },
  {
    code: '02',
    title: 'Slow down false urgency',
    detail: 'Countdown threats and sudden rewards are engineered to bypass calm judgment.',
  },
  {
    code: '03',
    title: 'Protect every credential',
    detail: 'No genuine verification ever asks you to share an OTP, UPI PIN, or remote screen.',
  },
] as const;

export function HomePage() {
  return (
    <PageTransition>
      <div className="ca-stage">
        <div className="ca-stage-ribbon" aria-hidden="true" />
        <div className="ca-stage-watermark" aria-hidden="true">
          Sift
        </div>

        <section className="ca-stage-hero ca-fade-up" aria-labelledby="landing-heading">
          <div className="ca-stage-mark" aria-hidden="true">
            <SiftIcon />
          </div>

          <Badge tone="outline" pill>
            Explainable Cyber Awareness Platform
          </Badge>

          <h1 id="landing-heading" className="ca-stage-headline">
            Awareness is the first
            <br />
            line of cyber defense.
          </h1>

          <p className="ca-stage-purpose">
            Most digital scams never break your device—they exploit a hurried moment. Sift helps
            everyday people separate signals from noise, understand manipulation before clicking, and
            respond safely when stakes are real.
          </p>

          <span className="ca-stage-prompt">
            Choose a destination from the menu above whenever you are ready.
          </span>
        </section>

        <div className="ca-stage-footer ca-fade-up ca-delay-1">
          <div className="ca-principles-band" aria-label="Core cyber awareness principles">
            {PRINCIPLES.map((item) => (
              <div key={item.code} className="ca-principle-item">
                <span className="ca-principle-code">{item.code}</span>
                <div className="ca-principle-copy">
                  <strong className="ui-small">{item.title}</strong>
                  <p className="ui-small ui-muted">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="ca-landing-strip">
            <span className="ui-small ui-muted">
              India Cyber Fraud Helpline <span className="ui-mono">1930</span> &middot;{' '}
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="ui-link ui-mono"
              >
                cybercrime.gov.in
              </a>
            </span>
            <div className="ca-landing-strip-links ui-small">
              <AppLink to="/about" className="ui-link ui-muted">
                Methodology
              </AppLink>
              <AppLink to="/privacy" className="ui-link ui-muted">
                Privacy
              </AppLink>
              <AppLink to="/terms" className="ui-link ui-muted">
                Terms
              </AppLink>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
