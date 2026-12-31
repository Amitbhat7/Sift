import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

const FLYTHROUGH_BEATS = [
  {
    step: '01',
    title: 'URL or message enters the aperture',
    detail: 'Raw submitted tokens enter passive inspection without executing scripts or opening destinations.',
  },
  {
    step: '02',
    title: 'Claimed identity separates from actual destination',
    detail: 'Decoy brand prefixes are peeled away to isolate the true registered host or UPI payee.',
  },
  {
    step: '03',
    title: 'Psychological manipulation markers surface',
    detail: 'Artificial deadlines, impersonated authority claims, and OTP traps become clearly visible.',
  },
  {
    step: '04',
    title: 'Resolved into a clear assessment',
    detail: 'Signals consolidate into plain guidance and emergency 1930 actions when speed matters.',
  },
];

/**
 * Scroll-driven restrained 3D inspection flythrough inside "How Sift works."
 * Responds purely to natural window scroll without blocking or hijacking user scrolling.
 */
export function StoryFlythrough() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 85%', 'end 35%'],
  });

  // Gentle depth & separation transforms driven directly by scrollYProgress
  const rotX = useTransform(scrollYProgress, [0, 0.5, 1], [16, 6, 0]);
  const layerPrefixZ = useTransform(scrollYProgress, [0.1, 0.65], [0, 38]);
  const layerHostY = useTransform(scrollYProgress, [0.2, 0.65], [0, 22]);
  const layerHostOpacity = useTransform(scrollYProgress, [0.15, 0.45], [0.45, 1]);
  const verdictOpacity = useTransform(scrollYProgress, [0.65, 0.95], [0.35, 1]);
  const lineFill = useTransform(scrollYProgress, [0, 1], [0.08, 1]);

  return (
    <div ref={containerRef} className="ca-flythrough-wrap">
      <div className="ca-grid-12 ca-flythrough-grid">
        {/* Left: Restrained 3D Layered Scrutiny Camera */}
        <div className="ca-col-6 ca-flythrough-stage">
          <motion.div
            className="ca-flythrough-scene"
            style={
              reduced
                ? undefined
                : {
                    rotateX: rotX,
                  }
            }
          >
            {/* Plane 1: Claimed Brand Surface */}
            <motion.div
              className="ca-fly-plane ca-fly-plane--claimed"
              style={reduced ? undefined : { z: layerPrefixZ }}
            >
              <span className="ui-mono ca-fly-tag">CLAIMED SURFACE</span>
              <span className="ui-mono ca-fly-code">sbi-kyc.alerts.</span>
            </motion.div>

            {/* Plane 2: Exposed Root Host (Crimson Depth Separation) */}
            <motion.div
              className="ca-fly-plane ca-fly-plane--host"
              style={
                reduced
                  ? undefined
                  : {
                      y: layerHostY,
                      opacity: layerHostOpacity,
                    }
              }
            >
              <span className="ui-mono ca-fly-tag ca-stratum-label--crimson">
                TRUE REGISTERED HOST
              </span>
              <span className="ui-mono ca-fly-code ca-stratum-label--crimson">
                verify-help.top
              </span>
            </motion.div>

            {/* Plane 3: Resolved Risk Assessment Bar */}
            <motion.div
              className="ca-fly-plane ca-fly-plane--verdict"
              style={reduced ? undefined : { opacity: verdictOpacity }}
            >
              <span className="ui-mono ca-fly-tag">DETECTED ASSESSMENT</span>
              <span className="ui-small">
                Fake KYC Impersonation — Verify only through official app or 1930
              </span>
            </motion.div>
          </motion.div>

          <div className="ca-scroll-track" aria-hidden="true">
            <div className="ca-scroll-track-base" />
            <motion.div
              className="ca-scroll-track-fill"
              style={reduced ? { scaleX: 1 } : { scaleX: lineFill }}
            />
          </div>
        </div>

        {/* Right: Clear 4-Step Editorial Sequence */}
        <div className="ca-col-6 ca-flythrough-steps">
          {FLYTHROUGH_BEATS.map((beat) => (
            <div key={beat.step} className="ca-fly-step">
              <span className="ca-fly-step-num ui-mono">{beat.step}</span>
              <div>
                <h3 className="ca-fly-step-title">{beat.title}</h3>
                <p className="ui-small ui-muted">{beat.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
