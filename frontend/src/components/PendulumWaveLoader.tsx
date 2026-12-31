import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

const COUNT = 13;
const SPACING = 16;
const START_X = 20;
const ANCHOR_Y = 8;

export function PendulumWaveLoader({
  compact = false,
  label,
}: {
  compact?: boolean;
  label?: string;
}) {
  const reduced = useReducedMotion();
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const bobRefs = useRef<(SVGCircleElement | null)[]>([]);

  useEffect(() => {
    const start = performance.now();
    // Begin mid-harmonic (offset = 1.65s) so even a brief <1s shift shows a living sine wave immediately
    const phaseOffset = 1.65;
    let rafId = 0;

    const applyFrame = (elapsedSeconds: number) => {
      const t = elapsedSeconds + phaseOffset;
      for (let k = 0; k < COUNT; k++) {
        const px = START_X + k * SPACING;
        const baseLen = (compact ? 26 : 34) + k * (compact ? 2.1 : 2.8);
        const omega = 2.4 + k * 0.34;
        const phase = omega * t;

        const swingX = Math.sin(phase) * (compact ? 8.5 : 11.5);
        const arcLift = Math.sin(phase) * Math.sin(phase) * (compact ? 2.4 : 3.6);
        const bx = px + swingX;
        const by = ANCHOR_Y + baseLen - arcLift;

        // Subtle foreshortened depth modulation on bob radius
        const radius = (compact ? 2.6 : 3.2) + Math.cos(phase) * 0.55;

        const line = lineRefs.current[k];
        if (line) {
          line.setAttribute('x2', bx.toFixed(2));
          line.setAttribute('y2', by.toFixed(2));
        }

        const bob = bobRefs.current[k];
        if (bob) {
          bob.setAttribute('cx', bx.toFixed(2));
          bob.setAttribute('cy', by.toFixed(2));
          bob.setAttribute('r', Math.max(1.8, radius).toFixed(2));
        }
      }
    };

    if (reduced) {
      applyFrame(0);
      return;
    }

    const tick = (now: number) => {
      applyFrame((now - start) * 0.001);
      rafId = window.requestAnimationFrame(tick);
    };

    applyFrame(0);
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [compact, reduced]);

  const viewH = compact ? 74 : 96;

  return (
    <div
      className={`ca-pendulum-loader ${compact ? 'ca-pendulum-loader--compact' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={label || 'Loading'}
    >
      <svg
        viewBox={`0 0 232 ${viewH}`}
        fill="none"
        className="ca-pendulum-svg"
        aria-hidden="true"
      >
        <line
          x1="12"
          y1={ANCHOR_Y}
          x2="220"
          y2={ANCHOR_Y}
          stroke="var(--ui-border-strong)"
          strokeWidth="1"
        />
        {Array.from({ length: COUNT }).map((_, k) => {
          const px = START_X + k * SPACING;
          const isAccent = k === 0 || k === 6 || k === 12;
          return (
            <g key={k}>
              <line
                ref={(el) => {
                  lineRefs.current[k] = el;
                }}
                x1={px}
                y1={ANCHOR_Y}
                x2={px}
                y2={ANCHOR_Y + (compact ? 26 : 34) + k * (compact ? 2.1 : 2.8)}
                stroke={isAccent ? 'var(--ca-crimson)' : 'var(--ca-kon)'}
                strokeOpacity={isAccent ? 0.52 : 0.28}
                strokeWidth="1"
              />
              <circle
                ref={(el) => {
                  bobRefs.current[k] = el;
                }}
                cx={px}
                cy={ANCHOR_Y + (compact ? 26 : 34) + k * (compact ? 2.1 : 2.8)}
                r={compact ? 2.6 : 3.2}
                fill={isAccent ? 'var(--ca-crimson)' : 'var(--ca-kon)'}
              />
            </g>
          );
        })}
      </svg>
      {label ? <span className="ca-pendulum-label ui-mono">{label}</span> : null}
    </div>
  );
}
