import { forwardRef, useId, useImperativeHandle, useMemo, useRef } from 'react';
import { TIMELINE, easeOutCubic, fbm1D, lerp, segment } from './introTimeline';

export interface InkLandscapeHandle {
  updateProgress: (elapsedMs: number) => void;
}

interface RidgeConfig {
  seed: number;
  baseY: number;
  amplitude: number;
  peaks: Array<{ center: number; height: number; width: number }>;
  fillId: string;
  opacityStart: number;
  opacityEnd: number;
  risePx: number;
  parallaxX: number;
}

function buildInkRidgePath(cfg: RidgeConfig): string {
  const width = 1440;
  const height = 340;
  const samples = 110;
  let d = `M 0 ${height}`;

  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = u * width;

    let ridgeHeight = 0;
    for (const peak of cfg.peaks) {
      const dist = (u - peak.center) / peak.width;
      ridgeHeight += peak.height * Math.exp(-(dist * dist));
    }

    const noise =
      fbm1D(u * 9.5, cfg.seed, 4) * cfg.amplitude +
      fbm1D(u * 23.0, cfg.seed + 53, 2) * (cfg.amplitude * 0.28);

    // Subtle organic saddle & natural silhouette without symmetrical triangles
    const y = Math.max(18, Math.min(height - 12, cfg.baseY - ridgeHeight - noise));
    d += i === 0 ? ` L 0 ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }

  d += ` L ${width} ${height} Z`;
  return d;
}

export const InkLandscape = forwardRef<InkLandscapeHandle>(function InkLandscape(_, ref) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const layerRefs = useRef<Array<SVGGElement | null>>([]);

  const layers = useMemo(() => {
    const configs: RidgeConfig[] = [
      // Layer 1 (Distant Mist Ridge — lightest, tallest atmospheric silhouettes)
      {
        seed: 14,
        baseY: 205,
        amplitude: 26,
        peaks: [
          { center: 0.14, height: 68, width: 0.11 },
          { center: 0.37, height: 52, width: 0.13 },
          { center: 0.62, height: 74, width: 0.12 },
          { center: 0.87, height: 84, width: 0.11 },
        ],
        fillId: `${rawId}-ridge-1`,
        opacityStart: 0.11,
        opacityEnd: 0.015,
        risePx: 46,
        parallaxX: -7,
      },
      // Layer 2 (Mid-distant Ink Wash)
      {
        seed: 41,
        baseY: 236,
        amplitude: 22,
        peaks: [
          { center: 0.08, height: 54, width: 0.10 },
          { center: 0.28, height: 64, width: 0.12 },
          { center: 0.53, height: 48, width: 0.13 },
          { center: 0.78, height: 66, width: 0.11 },
          { center: 0.96, height: 42, width: 0.08 },
        ],
        fillId: `${rawId}-ridge-2`,
        opacityStart: 0.18,
        opacityEnd: 0.035,
        risePx: 40,
        parallaxX: 6,
      },
      // Layer 3 (Mid-foreground Ink Ridge)
      {
        seed: 89,
        baseY: 266,
        amplitude: 18,
        peaks: [
          { center: 0.19, height: 50, width: 0.11 },
          { center: 0.44, height: 56, width: 0.10 },
          { center: 0.70, height: 44, width: 0.12 },
          { center: 0.90, height: 58, width: 0.10 },
        ],
        fillId: `${rawId}-ridge-3`,
        opacityStart: 0.26,
        opacityEnd: 0.065,
        risePx: 34,
        parallaxX: -4,
      },
      // Layer 4 (Foreground Base Wash — slightly darker, anchors viewport edge)
      {
        seed: 137,
        baseY: 298,
        amplitude: 14,
        peaks: [
          { center: 0.11, height: 34, width: 0.12 },
          { center: 0.35, height: 30, width: 0.14 },
          { center: 0.61, height: 36, width: 0.11 },
          { center: 0.85, height: 38, width: 0.12 },
        ],
        fillId: `${rawId}-ridge-4`,
        opacityStart: 0.36,
        opacityEnd: 0.14,
        risePx: 26,
        parallaxX: 3,
      },
    ];

    return configs.map((cfg) => ({
      ...cfg,
      d: buildInkRidgePath(cfg),
    }));
  }, [rawId]);

  useImperativeHandle(
    ref,
    () => ({
      updateProgress(elapsedMs) {
        layers.forEach((layer, idx) => {
          const g = layerRefs.current[idx];
          if (!g) return;
          const start = TIMELINE.LANDSCAPE_START + idx * TIMELINE.LANDSCAPE_LAYER_STAGGER;
          const raw = segment(elapsedMs, start, start + TIMELINE.LANDSCAPE_LAYER_DURATION);
          const p = easeOutCubic(raw);
          const drift = easeOutCubic(
            segment(elapsedMs, TIMELINE.LANDSCAPE_START, TIMELINE.HANDOFF_START)
          );
          const y = lerp(layer.risePx, 0, p);
          const x = lerp(layer.parallaxX, 0, drift);
          g.style.opacity = p.toFixed(3);
          g.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        });
      },
    }),
    [layers]
  );

  return (
    <svg
      viewBox="0 0 1440 340"
      preserveAspectRatio="none"
      className="ca-intro-landscape-svg"
      aria-hidden="true"
    >
      <defs>
        {layers.map((layer, idx) => (
          <linearGradient
            key={layer.fillId}
            id={layer.fillId}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor={idx < 2 ? 'var(--ca-nezumi)' : 'var(--ca-kon)'}
              stopOpacity={layer.opacityStart}
            />
            <stop
              offset="62%"
              stopColor={idx === 0 ? 'var(--ca-nezumi)' : 'var(--ca-kon)'}
              stopOpacity={(layer.opacityStart + layer.opacityEnd) * 0.45}
            />
            <stop offset="100%" stopColor="var(--ca-kon)" stopOpacity={layer.opacityEnd} />
          </linearGradient>
        ))}
      </defs>

      {layers.map((layer, idx) => (
        <g
          key={layer.fillId}
          ref={(el) => {
            layerRefs.current[idx] = el;
          }}
          style={{ opacity: 0, willChange: 'transform, opacity' }}
        >
          <path d={layer.d} fill={`url(#${layer.fillId})`} />
        </g>
      ))}
    </svg>
  );
});
