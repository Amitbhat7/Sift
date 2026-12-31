import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SIFT_EMBLEM_PATH } from './SiftLogo';

const TOP_NOISE = ['URGENT', 'VERIFY NOW', '••••••', 'ACCOUNT BLOCKED'];
const BOTTOM_NOISE = ['CLAIM REWARD', 'PAYMENT PENDING', 'UNKNOWN SENDER', 'example.invalid'];

export function BrandIntro({
  open,
  onFinished,
}: {
  open: boolean;
  onFinished: () => void;
}) {
  const reduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!open) {
      setExiting(false);
      return;
    }

    if (reduced) {
      onFinished();
      return;
    }

    setExiting(false);
    const transitionTimer = window.setTimeout(() => setExiting(true), 3050);
    const doneTimer = window.setTimeout(() => onFinished(), 3900);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExiting(true);
        window.setTimeout(() => onFinished(), 260);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(transitionTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, reduced, onFinished]);

  if (!open || reduced) return null;

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => onFinished(), 260);
  };

  return (
    <motion.div
      className="ca-brand-intro"
      role="dialog"
      aria-modal="true"
      aria-label="Sift brand introduction"
      initial={{ opacity: 1 }}
      animate={exiting ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Scene 01: Subtle washi grain paper field */}
      <svg className="ca-intro-grain" aria-hidden="true">
        <filter id="intro-washi-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#intro-washi-noise)" opacity="0.032" />
      </svg>

      {/* Scene 05: Rising navy landscape contours emerging from bottom horizon */}
      <motion.svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="ca-intro-horizon-mountains"
        aria-hidden="true"
        initial={{ opacity: 0, y: 42 }}
        animate={exiting ? { opacity: 0.32, y: 0 } : { opacity: 0, y: 42 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <path
          d="M0 240 L0 190 Q240 130 520 172 C760 206 940 94 1140 112 C1260 124 1340 165 1440 155 L1440 240 Z"
          fill="none"
          stroke="var(--ca-kon)"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />
        <path
          d="M0 220 H1440 M180 232 H1260"
          stroke="var(--ca-kon)"
          strokeWidth="0.9"
          strokeOpacity="0.25"
        />
      </motion.svg>

      <div className="ca-intro-center">
        {/* Scene 02 & 03: Typographic noise bands swept cleanly by filtration line */}
        <motion.div
          className="ca-intro-noise-band ca-intro-noise-band--top"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0, 0.78, 0.78, 0],
            clipPath: [
              'inset(0 0% 0 0)',
              'inset(0 0% 0 0)',
              'inset(0 0% 0 0)',
              'inset(0 0% 0 100%)',
            ],
          }}
          transition={{
            duration: 1.92,
            times: [0, 0.25, 0.72, 1],
            delay: 0.44,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {TOP_NOISE.map((frag, idx) => (
            <motion.span
              key={frag}
              className={idx % 2 === 0 ? 'ca-noise-kon' : 'ca-noise-nezumi'}
              initial={{ x: idx < 2 ? -24 : 24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.46 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              {frag}
            </motion.span>
          ))}
        </motion.div>

        {/* Scene 03: Razor-thin Crimson Filtration Line sweeping through the scattered noise */}
        <motion.div
          className="ca-intro-filter-line"
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{
            scaleX: [0, 1, 1, 0],
            opacity: [0, 0.95, 0.95, 0],
          }}
          transition={{
            duration: 0.95,
            times: [0, 0.38, 0.75, 1],
            delay: 1.32,
            ease: [0.16, 1, 0.3, 1],
          }}
        />

        {/* Scene 01 -> 03 -> 04 -> 05: Rising crimson circle -> Uploaded Sift Emblem -> Wordmark -> Header */}
        <motion.div
          className="ca-intro-lockup"
          initial={false}
          animate={
            exiting
              ? { scale: 0.44, x: '-26vw', y: '-34vh', opacity: 0 }
              : { scale: 1, x: 0, y: 0, opacity: 1 }
          }
          transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="ca-intro-mark-wrap">
            <svg viewBox="16 16 68 68" fill="none" className="ca-intro-mark-svg" aria-hidden="true">
              {/* Scene 01 -> 03: Crimson ink sun nestled inside teardrop focal cavity, softening into logo */}
              <motion.circle
                cx="50"
                cy="50"
                r="7.5"
                fill="var(--ca-crimson)"
                initial={{ scale: 0.05, opacity: 0, x: 0, y: 0 }}
                animate={
                  exiting
                    ? { x: 14, y: -14, scale: 1.1, opacity: 0.85 }
                    : { scale: [0.05, 1, 1, 0], opacity: [0, 1, 1, 0], x: 0, y: 0 }
                }
                style={{ originX: '50px', originY: '50px' }}
                transition={{
                  duration: exiting ? 0.7 : 2.1,
                  times: exiting ? undefined : [0, 0.22, 0.76, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
              />

              {/* Scene 03: Continuous stroke trace + Kon ink fill forming the uploaded Sift emblem */}
              <motion.path
                d={SIFT_EMBLEM_PATH}
                stroke="var(--ca-kon)"
                strokeWidth="1.5"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: [0, 1, 0] }}
                transition={{ duration: 0.9, delay: 1.42, ease: 'easeInOut' }}
              />
              <motion.path
                d={SIFT_EMBLEM_PATH}
                fill="var(--ca-kon)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.48, delay: 1.78, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </div>

          {/* Scene 04: Horizontal typographic mask reveal for Sift wordmark */}
          <motion.span
            className="ca-intro-wordmark"
            initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0 }}
            animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
            transition={{ duration: 0.56, delay: 2.22, ease: [0.22, 1, 0.36, 1] }}
          >
            Sift
          </motion.span>
        </motion.div>

        {/* Scene 04: Understated tagline */}
        <motion.p
          className="ca-intro-tagline"
          initial={{ opacity: 0, y: 8 }}
          animate={exiting ? { opacity: 0, y: -4 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: exiting ? 0 : 2.48, ease: [0.22, 1, 0.36, 1] }}
        >
          See through the scam<span className="ca-crimson-dot">.</span>
        </motion.p>

        {/* Lower typographic noise band */}
        <motion.div
          className="ca-intro-noise-band ca-intro-noise-band--bottom"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0, 0.72, 0.72, 0],
            clipPath: [
              'inset(0 0% 0 0)',
              'inset(0 0% 0 0)',
              'inset(0 0% 0 0)',
              'inset(0 100% 0 0)',
            ],
          }}
          transition={{
            duration: 1.92,
            times: [0, 0.25, 0.72, 1],
            delay: 0.48,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {BOTTOM_NOISE.map((frag, idx) => (
            <motion.span
              key={frag}
              className={idx % 2 === 1 ? 'ca-noise-kon' : 'ca-noise-nezumi'}
              initial={{ x: idx < 2 ? -20 : 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.52 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              {frag}
            </motion.span>
          ))}
        </motion.div>
      </div>

      {/* Discreet Skip Control */}
      <button type="button" className="ca-intro-skip" onClick={handleSkip}>
        Skip intro
      </button>
    </motion.div>
  );
}
