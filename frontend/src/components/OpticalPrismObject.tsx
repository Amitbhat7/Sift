import { useState } from 'react';
import { Layers } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { SIFT_EMBLEM_PATH } from './SiftLogo';
import { MorphIcon } from './MorphIcon';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

/**
 * Interactive 3D Optical Filtration Prism representing Sift's layered analysis architecture.
 * Supports smooth cursor-driven optical tilt, localized pond ripple on tap/click, and layer separation.
 */
export default function OpticalPrismObject() {
  const reduced = useReducedMotion();
  const [separated, setSeparated] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const px = useMotionValue(0);
  const py = useMotionValue(0);

  const rotY = useSpring(useTransform(px, [-1, 1], [-12, 12]), {
    stiffness: 220,
    damping: 26,
  });
  const rotX = useSpring(useTransform(py, [-1, 1], [10, -10]), {
    stiffness: 220,
    damping: 26,
  });
  const sheenOffset = useSpring(useTransform(px, [-1, 1], [-30, 30]), {
    stiffness: 180,
    damping: 28,
  });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    px.set(((e.clientX - rect.left) / rect.width) * 2 - 1);
    py.set(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  const handleLeave = () => {
    px.set(0);
    py.set(0);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = e.clientX - rect.left;
    const ry = e.clientY - rect.top;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id, x: rx, y: ry }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 620);
  };

  const zOffsets = separated ? [54, 18, -18, -54] : [18, 6, -6, -18];

  return (
    <div className="ca-prism-wrap">
      <div
        className="ca-prism-stage"
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        onClick={handleStageClick}
        aria-label="Interactive 3D Sift Optical Filtration Prism"
      >
        <AnimatePresence>
          {ripples.map((r) => (
            <motion.span
              key={r.id}
              className="ca-pond-ripple"
              style={{ left: r.x, top: r.y }}
              initial={{ scale: 0.4, opacity: 0.65 }}
              animate={{ scale: 5.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
            />
          ))}
        </AnimatePresence>

        <motion.div
          className="ca-prism-assembly"
          style={
            reduced
              ? undefined
              : {
                  rotateX: rotX,
                  rotateY: rotY,
                }
          }
        >
          {/* Layer 4 (Back): Structural Datum Frame */}
          <motion.div
            className="ca-prism-plate ca-prism-plate--datum"
            animate={{ z: zOffsets[3] }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          >
            <span className="ca-prism-plate-tag ui-mono">04 VERDICT DATUM</span>
          </motion.div>

          {/* Layer 3: Accent Filtration Plane */}
          <motion.div
            className="ca-prism-plate ca-prism-plate--filter"
            animate={{ z: zOffsets[2] }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          >
            <svg viewBox="0 0 120 120" className="ca-prism-svg" aria-hidden="true">
              <line
                x1="18"
                y1="96"
                x2="102"
                y2="24"
                stroke="var(--sift-accent)"
                strokeWidth="2"
              />
              <circle
                cx="60"
                cy="60"
                r="34"
                stroke="var(--sift-accent)"
                strokeOpacity="0.4"
                strokeWidth="1"
                fill="none"
              />
            </svg>
            <span className="ca-prism-plate-tag ca-prism-plate-tag--crimson ui-mono">
              03 SCRUTINY AXIS
            </span>
          </motion.div>

          {/* Layer 2: Organic Pebble Glass Aperture + Specular Reflection */}
          <motion.div
            className="ca-prism-plate ca-prism-plate--glass"
            animate={{ z: zOffsets[1] }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          >
            <motion.div
              className="ca-prism-sheen"
              style={reduced ? undefined : { x: sheenOffset }}
              aria-hidden="true"
            />
            <svg viewBox="16 16 68 68" className="ca-prism-emblem" aria-hidden="true">
              <path d={SIFT_EMBLEM_PATH} fill="var(--sift-fg)" fillOpacity="0.9" />
            </svg>
            <span className="ca-prism-plate-tag ui-mono">02 SIFT APERTURE</span>
          </motion.div>

          {/* Layer 1 (Front): Precision Optical Calibration Lens */}
          <motion.div
            className="ca-prism-plate ca-prism-plate--lens"
            animate={{ z: zOffsets[0] }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          >
            <svg viewBox="0 0 120 120" className="ca-prism-svg" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="46"
                stroke="var(--sift-fg)"
                strokeOpacity="0.48"
                strokeWidth="1"
                strokeDasharray="4 4"
                fill="none"
              />
              <line x1="60" y1="8" x2="60" y2="20" stroke="var(--sift-accent)" strokeWidth="1.5" />
              <line
                x1="60"
                y1="100"
                x2="60"
                y2="112"
                stroke="var(--sift-fg)"
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <line
                x1="8"
                y1="60"
                x2="20"
                y2="60"
                stroke="var(--sift-fg)"
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <line
                x1="100"
                y1="60"
                x2="112"
                y2="60"
                stroke="var(--sift-fg)"
                strokeOpacity="0.55"
                strokeWidth="1"
              />
            </svg>
            <span className="ca-prism-plate-tag ui-mono">01 OPTICAL LENS</span>
          </motion.div>
        </motion.div>
      </div>

      <div className="ca-prism-controls">
        <span className="ui-small ui-muted">
          Tilt cursor or tap glass · Separate optical layers
        </span>
        <button
          type="button"
          className={`ca-tool-btn ${separated ? 'ca-demo-switch--active' : ''}`}
          onClick={() => setSeparated((v) => !v)}
          aria-pressed={separated}
        >
          <MorphIcon stateKey={separated ? 'assemble' : 'explode'}>
            <Layers size={15} strokeWidth={1.75} aria-hidden="true" />
          </MorphIcon>
          <span>{separated ? 'Assemble Layers' : 'Separate Layers'}</span>
        </button>
      </div>
    </div>
  );
}
