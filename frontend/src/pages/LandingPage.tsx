import { Suspense, lazy, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppLink } from '../components/AppLink';
import { AnimatedHeadline } from '../components/AnimatedHeadline';
import { ElasticShowcaseCard } from '../components/ElasticShowcaseCard';
import { InspectorPanel } from '../components/InspectorPanel';
import { PageTransition } from '../components/PageTransition';
import { StoryFlythrough } from '../components/StoryFlythrough';
import type { SampleCase } from '../data/samples';

const LiquidRevealHero = lazy(() => import('../components/LiquidRevealHero'));
const OpticalPrismObject = lazy(() => import('../components/OpticalPrismObject'));

interface PatternRow {
  num: string;
  title: string;
  channel: string;
  summary: string;
  signal: string;
  sample: SampleCase;
  librarySlug: string;
}

const PATTERN_CASES: PatternRow[] = [
  {
    num: '01',
    title: 'Fake bank KYC alerts',
    channel: 'SMS / Text',
    summary:
      'Threatens immediate account suspension unless a PAN or KYC link is opened within hours.',
    signal: 'Artificial deadline paired with an unofficial lookalike domain.',
    librarySlug: 'fake-bank-kyc-update',
    sample: {
      id: 'landing-kyc',
      label: 'Fake Bank KYC Alert',
      tag: 'Loaded from Pattern 01',
      inputType: 'sms',
      senderClaim: 'SBI',
      content:
        'Dear Customer, your SBI YONO account will be blocked within 2 hours due to pending PAN KYC. Update immediately at http://sbi-kyc-verify.top to avoid suspension.',
    },
  },
  {
    num: '02',
    title: 'Suspicious parcel delivery messages',
    channel: 'URL / Link',
    summary:
      'Claims an undelivered package needs an address confirmation or small customs fee to release.',
    signal: 'Trusted courier name placed as a decoy subdomain ahead of an unrelated root host.',
    librarySlug: 'india-post-parcel-redelivery',
    sample: {
      id: 'landing-parcel',
      label: 'Lookalike Courier Link',
      tag: 'Loaded from Pattern 02',
      inputType: 'url',
      senderClaim: 'India Post',
      content: 'https://indiapost.co.in.parcel-redelivery-fee.xyz/track?pa=customs@ybl',
    },
  },
  {
    num: '03',
    title: 'Fraudulent UPI payment requests',
    channel: 'UPI / QR',
    summary:
      'Invites the victim to scan a QR code or enter their UPI PIN in order to receive cashback or refunds.',
    signal: 'UPI deep link triggers an outgoing debit authorization rather than an incoming credit.',
    librarySlug: 'upi-collect-request-fraud',
    sample: {
      id: 'landing-upi',
      label: 'UPI Payment Deep Link',
      tag: 'Loaded from Pattern 03',
      inputType: 'url',
      senderClaim: 'PhonePe',
      content:
        'upi://pay?pa=helpdesk-claim@okicici&pn=Cashback%20Desk&am=2500&cu=INR&tn=VerifyReward',
    },
  },
  {
    num: '04',
    title: 'Fake job and task offers',
    channel: 'WhatsApp',
    summary:
      'Offers daily income for liking listings before pressuring targets into prepaid merchant deposits.',
    signal: 'Unsolicited high-return remote work escalating to advance-fee tasks.',
    librarySlug: 'part-time-task-prepaid-job-scam',
    sample: {
      id: 'landing-job',
      label: 'Fake Task Offer Message',
      tag: 'Loaded from Pattern 04',
      inputType: 'whatsapp',
      content:
        'Part-time remote work offer: Earn Rs. 2,500 to Rs. 5,000 daily rating hotel bookings. Complete first prepaid VIP merchant task deposit to unlock instant withdrawal at https://task-bonus-hub.top/join.',
    },
  },
];

const HERO_CONTAINER = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const HERO_ITEM = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.44, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function LandingPage() {
  const reduced = useReducedMotion();
  const inspectorSectionRef = useRef<HTMLElement>(null);

  const [selectedSample, setSelectedSample] = useState<SampleCase | null>(null);
  const [sampleVersion, setSampleVersion] = useState(0);

  const handleLoadIntoInspector = (sample: SampleCase) => {
    setSelectedSample(sample);
    setSampleVersion((v) => v + 1);
    inspectorSectionRef.current?.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <PageTransition>
      <div className="ca-landing">
        {/* ── 12-Column Asymmetric Hero Section (7 Cols Editorial + 5 Cols Liquid Cursor Reveal) ── */}
        <motion.section
          className="ca-grid-12 ca-hero-editorial"
          aria-labelledby="hero-headline"
          variants={HERO_CONTAINER}
          initial={reduced ? false : 'hidden'}
          animate="visible"
        >
          <div className="ca-col-7 ca-hero-copy">
            <motion.div variants={HERO_ITEM}>
              <AnimatedHeadline
                id="hero-headline"
                lines={['See through', 'the scam']}
                className="ca-hero-serif"
              />
            </motion.div>

            <motion.p className="ca-hero-sub" variants={HERO_ITEM}>
              Inspect suspicious messages and links. Understand the warning signs and know what to
              do next.
            </motion.p>

            <motion.div className="ca-hero-actions" variants={HERO_ITEM}>
              <a
                href="#landing-inspector"
                onClick={(e) => {
                  e.preventDefault();
                  inspectorSectionRef.current?.scrollIntoView({
                    behavior: reduced ? 'auto' : 'smooth',
                    block: 'start',
                  });
                }}
                className="ca-link-underline"
              >
                Inspect a message below
              </a>
              <span className="ca-hero-sep" aria-hidden="true">/</span>
              <AppLink to="/reporting" className="ca-link-quiet">
                India 1930 emergency guide
              </AppLink>
            </motion.div>
          </div>

          <motion.div className="ca-col-5 ca-hero-visual" variants={HERO_ITEM}>
            <Suspense fallback={<div className="ca-lazy-box" aria-hidden="true" />}>
              <LiquidRevealHero />
            </Suspense>
          </motion.div>
        </motion.section>

        {/* ── Precision Inspector Instrument aligned to 12-Column Grid ── */}
        <motion.section
          ref={inspectorSectionRef}
          id="landing-inspector"
          className="ca-landing-inspector"
          aria-labelledby="inspector-section-heading"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="ca-grid-12 ca-section-intro-row">
            <div className="ca-col-4">
              <h2 id="inspector-section-heading" className="ca-section-title">
                Inspector<span className="ca-crimson-dot">.</span>
              </h2>
            </div>
            <div className="ca-col-8">
              <p className="ca-section-note ui-small">
                Select a message channel or paste a link to inspect claimed identity, linguistic
                manipulation, and hidden destinations.
              </p>
            </div>
          </div>

          <InspectorPanel
            externalSample={selectedSample}
            externalSampleVersion={sampleVersion}
          />
        </motion.section>

        {/* ── Below the Fold: Inverted Editorial Band + 3D Filtration Mechanism ── */}
        <section className="ca-band-inverted" aria-labelledby="prism-section-heading">
          <div className="ca-grid-12 ca-prism-layout">
            <div className="ca-col-6 ca-prism-intro">
              <h2 id="prism-section-heading" className="ca-editorial-h2">
                Separate deception from truth<span className="ca-crimson-dot">.</span>
              </h2>
              <p className="ca-editorial-lead">
                Sift scrutinizes every submission through distinct structural planes: surface claim
                extraction, destination domain parsing, manipulation analysis, and plain recovery
                actions.
              </p>

              <div className="ca-showcase-pair">
                <ElasticShowcaseCard className="ca-showcase-card">
                  <span className="ui-mono ca-showcase-code">01 · QUICK TEST</span>
                  <h3 className="ca-showcase-title">Bank KYC SMS</h3>
                  <p className="ui-small ui-muted">
                    Load an urgent account suspension alert with a lookalike `.top` destination.
                  </p>
                  <button
                    type="button"
                    className="ca-btn-outline-accent"
                    onClick={() => handleLoadIntoInspector(PATTERN_CASES[0].sample)}
                  >
                    Load SMS example
                  </button>
                </ElasticShowcaseCard>

                <ElasticShowcaseCard className="ca-showcase-card">
                  <span className="ui-mono ca-showcase-code">02 · QUICK TEST</span>
                  <h3 className="ca-showcase-title">UPI Debit Trap</h3>
                  <p className="ui-small ui-muted">
                    Inspect how a `upi://pay` link hides an outgoing Rs. 2,500 transfer request.
                  </p>
                  <button
                    type="button"
                    className="ca-btn-outline-accent"
                    onClick={() => handleLoadIntoInspector(PATTERN_CASES[2].sample)}
                  >
                    Load UPI example
                  </button>
                </ElasticShowcaseCard>
              </div>
            </div>

            <div className="ca-col-6">
              <Suspense fallback={<div className="ca-lazy-box" aria-hidden="true" />}>
                <OpticalPrismObject />
              </Suspense>
            </div>
          </div>
        </section>

        {/* ── Below the Fold: Scroll-Driven 3D Flythrough ("How Sift works.") ── */}
        <section className="ca-editorial-section" aria-labelledby="how-sift-heading">
          <div className="ca-grid-12 ca-section-head-grid">
            <h2 id="how-sift-heading" className="ca-col-5 ca-editorial-h2">
              How Sift works<span className="ca-crimson-dot">.</span>
            </h2>
            <p className="ca-col-7 ca-editorial-lead">
              Scroll naturally through the four scrutiny planes below—every verdict separates
              verified domain telemetry from unverified sender claims.
            </p>
          </div>

          <StoryFlythrough />
        </section>

        {/* ── Below the Fold: Recognise the pattern. (12-Column Ledger) ── */}
        <section className="ca-editorial-section" aria-labelledby="pattern-heading">
          <div className="ca-grid-12 ca-section-head-grid">
            <h2 id="pattern-heading" className="ca-col-5 ca-editorial-h2">
              Recognise the pattern<span className="ca-crimson-dot">.</span>
            </h2>
            <p className="ca-col-7 ca-editorial-lead">
              Four widespread fraud formats encountered across India—each relies on urgency rather
              than technical intrusion. Load any example directly into the inspector above.
            </p>
          </div>

          <div className="ca-pattern-ledger">
            {PATTERN_CASES.map((item, idx) => (
              <motion.article
                key={item.num}
                className="ca-grid-12 ca-pattern-row"
                initial={reduced ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.36,
                  delay: idx * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className="ca-col-1 ca-pattern-index ui-mono">{item.num}</div>

                <div className="ca-col-7 ca-pattern-main">
                  <div className="ca-pattern-title-line">
                    <h3 className="ca-pattern-title">{item.title}</h3>
                    <span className="ca-pattern-channel ui-mono">{item.channel}</span>
                  </div>
                  <p className="ca-pattern-summary">{item.summary}</p>
                  <p className="ca-pattern-signal ui-small">
                    <span className="ui-strong">Key signal:</span> {item.signal}
                  </p>
                </div>

                <div className="ca-col-4 ca-pattern-actions">
                  <button
                    type="button"
                    className="ca-btn-outline-accent"
                    onClick={() => handleLoadIntoInspector(item.sample)}
                  >
                    Inspect example
                  </button>
                  <AppLink to={`/library/${item.librarySlug}`} className="ca-link-quiet ui-small">
                    Read pattern breakdown
                  </AppLink>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* ── Dedicated Emergency Reporting Band (India 12-Col Grid) ── */}
        <section className="ca-emergency-band" aria-labelledby="emergency-india-heading">
          <div className="ca-grid-12">
            <div className="ca-col-5 ca-emergency-lead">
              <h2 id="emergency-india-heading" className="ca-editorial-h2">
                Report suspected financial fraud<span className="ca-crimson-dot">.</span>
              </h2>
              <p className="ca-editorial-lead">
                Emergency reporting requires no prior inspection. Act immediately if money has left
                an account, a remote-access tool was installed, or banking credentials were shared.
              </p>
            </div>

            <div className="ca-col-7 ca-emergency-channels">
              <div className="ca-channel-item">
                <span className="ca-channel-label">National Cybercrime Helpline (India)</span>
                <span className="ca-channel-value ui-mono">1930</span>
                <span className="ui-small ui-muted">
                  Call immediately so cyber cells can place a hold on outbound transfers.
                </span>
              </div>

              <div className="ca-channel-item">
                <span className="ca-channel-label">Official MHA Reporting Portal</span>
                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ca-channel-link ui-mono"
                >
                  cybercrime.gov.in
                </a>
                <span className="ui-small ui-muted">
                  Submit transaction UTR numbers, screenshots, and retain your acknowledgement ID.
                </span>
              </div>

              <div className="ca-channel-foot">
                <AppLink to="/reporting" className="ca-btn-crimson">
                  Open step-by-step response guide
                </AppLink>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
