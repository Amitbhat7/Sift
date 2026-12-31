import { forwardRef, useEffect, useId, useImperativeHandle, useRef } from 'react';
import { SIFT_EMBLEM_PATH } from '../SiftLogo';
import { clamp01, easeInOutCubic, easeOutCubic } from './introTimeline';

export interface AnimatedSiftEmblemHandle {
  updateProgress: (
    traceProgress: number,
    fillProgress: number,
    strokeFadeOut: number,
    elapsedMs: number
  ) => void;
}

function buildWaveClipPath(fillProgress: number, elapsedMs: number): string {
  const p = clamp01(fillProgress);
  if (p <= 0.001) {
    return 'M 12 90 L 88 90 L 88 92 L 12 92 Z';
  }
  if (p >= 0.998) {
    return 'M 12 12 L 88 12 L 88 90 L 12 90 Z';
  }

  // Original Sift emblem occupies Y ≈ [19.6 .. 78.4] inside viewBox="16 16 68 68"
  const waterY = 81 - easeInOutCubic(p) * 66;
  const ampScale = Math.sin(p * Math.PI) * 3.1;
  const phase = elapsedMs * 0.0056;
  const startX = 12;
  const endX = 88;
  const steps = 16;

  let d = '';
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = startX + (endX - startX) * u;
    const wave =
      Math.sin(u * Math.PI * 2.2 + phase) * ampScale +
      Math.sin(u * Math.PI * 4.1 - phase * 1.35) * (ampScale * 0.42);
    const y = waterY + wave;
    d += i === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  d += ` L ${endX} 90 L ${startX} 90 Z`;
  return d;
}

export const AnimatedSiftEmblem = forwardRef<AnimatedSiftEmblemHandle>(
  function AnimatedSiftEmblem(_, ref) {
    const rawId = useId();
    const clipId = `sift-ink-fill-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const strokeRef = useRef<SVGPathElement | null>(null);
    const fillPathRef = useRef<SVGPathElement | null>(null);
    const waveClipRef = useRef<SVGPathElement | null>(null);
    const pathLenRef = useRef<number>(260);

    useEffect(() => {
      const el = strokeRef.current;
      if (!el) return;
      try {
        const len = el.getTotalLength();
        if (len > 0) {
          pathLenRef.current = len;
          el.style.strokeDasharray = `${len}`;
          el.style.strokeDashoffset = `${len}`;
          el.style.opacity = '0';
        }
      } catch {
        // Fallback path length already initialized
      }
      if (waveClipRef.current) {
        waveClipRef.current.setAttribute('d', buildWaveClipPath(0, 0));
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        updateProgress(traceProgress, fillProgress, strokeFadeOut, elapsedMs) {
          const strokeEl = strokeRef.current;
          const waveEl = waveClipRef.current;
          const fillEl = fillPathRef.current;

          if (strokeEl) {
            const len = pathLenRef.current;
            const easedTrace = easeOutCubic(traceProgress);
            const dashOffset = len * (1 - easedTrace);
            const strokeAlpha =
              traceProgress <= 0.005 ? 0 : clamp01(traceProgress * 6) * (1 - clamp01(strokeFadeOut));
            strokeEl.style.strokeDashoffset = `${dashOffset.toFixed(2)}`;
            strokeEl.style.opacity = strokeAlpha.toFixed(3);
          }

          if (waveEl) {
            waveEl.setAttribute('d', buildWaveClipPath(fillProgress, elapsedMs));
          }

          if (fillEl) {
            fillEl.style.opacity = fillProgress > 0.004 ? '1' : '0';
          }
        },
      }),
      []
    );

    return (
      <svg
        viewBox="16 16 68 68"
        fill="none"
        className="ca-intro-emblem-svg"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path ref={waveClipRef} d="M 12 90 L 88 90 L 88 92 L 12 92 Z" />
          </clipPath>
        </defs>

        {/* Liquid bottom-to-top Kon ink fill preserving exact original emblem path */}
        <path
          ref={fillPathRef}
          d={SIFT_EMBLEM_PATH}
          fill="var(--ca-kon)"
          clipPath={`url(#${clipId})`}
          style={{ opacity: 0 }}
        />

        {/* Progressive ink outline draw */}
        <path
          ref={strokeRef}
          d={SIFT_EMBLEM_PATH}
          fill="none"
          stroke="var(--ca-kon)"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ opacity: 0 }}
        />
      </svg>
    );
  }
);
