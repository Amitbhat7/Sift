import { ArrowRight, BookOpen, Compass, HelpCircle, ShieldCheck } from 'lucide-react';
import { Badge, PageTransition, Row, Stack, buttonClass } from '../components/ui';
import { AppLink } from '../components/AppLink';
import { AwarenessSubNav } from '../components/AwarenessSubNav';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

const AWARENESS_PARTS = [
  {
    num: '01',
    title: 'Scam Library',
    meta: '22 Cases · 9 Categories',
    href: '/library',
    cta: 'Browse Scam Library',
    icon: BookOpen,
    summary:
      'Real-life-inspired Indian and global scam dossiers covering KYC freezes, UPI collect traps, digital arrest calls, APK malware, and fake job deposits.',
  },
  {
    num: '02',
    title: 'Awareness Quiz',
    meta: '5 Tracks · 22 Questions',
    href: '/quiz',
    cta: 'Start Awareness Quiz',
    icon: HelpCircle,
    summary:
      'Practice and assessment modes across four distinct question formats: real scenarios, legitimate-vs-scam drills, domain forensics, and golden-hour response.',
  },
  {
    num: '03',
    title: 'Daily Cyber Tips',
    meta: '24 Habits · 7 Topics',
    href: '/tips',
    cta: 'Explore Daily Tips',
    icon: ShieldCheck,
    summary:
      'Decluttered everyday habits covering OTP boundaries, UPI PIN safety, reading root domains from the right, Aadhaar biometric locks, and family codewords.',
  },
  {
    num: '04',
    title: 'Real-World Scenarios',
    meta: '10 Walkthroughs',
    href: '/scenarios',
    cta: 'Read Scenarios',
    icon: Compass,
    summary:
      'Step-by-step fictional walkthroughs isolating the exact turning point where a victim is pressured—and the simple verification habit that stops the loss.',
  },
] as const;

export function AwarenessPage() {
  return (
    <PageTransition>
      <Stack gap={6}>
        <AwarenessSubNav />
        <section className="ca-fade-up" aria-labelledby="awareness-hub-heading">
          <Stack gap={3}>
            <Row gap={2}>
              <Badge tone="primary" dot pill>
                Cyber Awareness Hub
              </Badge>
              <Badge tone="outline" pill>
                4 Learning Modules
              </Badge>
            </Row>
            <h1 id="awareness-hub-heading" className="ui-display">
              Learn to spot manipulation before clicking.
            </h1>
            <p className="ui-lead ui-muted">
              Awareness turns every suspicious message into a pattern you already recognise. Choose
              one of the four modules below to explore real cases, test your instincts, or build
              everyday digital habits.
            </p>
          </Stack>
        </section>

        <section className="ca-awareness-grid ca-fade-up ca-delay-1" aria-label="Awareness modules">
          {AWARENESS_PARTS.map((item) => {
            const Icon = item.icon;
            return (
              <AppLink key={item.href} to={item.href} className="ca-awareness-tile">
                <Row between gap={3}>
                  <Row gap={2}>
                    <span className="ca-menu-num">{item.num}</span>
                    <Icon className="ui-icon ui-muted" aria-hidden="true" />
                  </Row>
                  <Badge tone="outline">{item.meta}</Badge>
                </Row>

                <Stack gap={2}>
                  <h2 className="ui-heading">{item.title}</h2>
                  <p className="ui-small ui-muted">{item.summary}</p>
                </Stack>

                <div className="ca-awareness-tile-foot">
                  <span className={buttonClass({ size: 'sm', variant: 'outline' })}>
                    <span>{item.cta}</span>
                    <ArrowRight className="ui-icon" aria-hidden="true" />
                  </span>
                </div>
              </AppLink>
            );
          })}
        </section>

        <DisclaimerBanner />
      </Stack>
    </PageTransition>
  );
}
