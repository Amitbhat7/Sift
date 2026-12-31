import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { AnimatedSiftEmblem, type AnimatedSiftEmblemHandle } from './intro/AnimatedSiftEmblem';
import {
  InkFlowCanvas,
  type InkFlowCanvasHandle,
  type IntroGeometry,
  type IntroPalette,
} from './intro/InkFlowCanvas';
import { InkLandscape, type InkLandscapeHandle } from './intro/InkLandscape';
import {
  TIMELINE,
  TOTAL_DURATION_MS,
  clamp01,
  cssColorToRgb,
  easeInOutCubic,
  easeOutCubic,
  getWashiGrainDataUrl,
  lerp,
  segment,
} from './intro/introTimeline';
import './intro/BrandIntro.css';

const TOP_NOISE = ['URGENT', 'VERIFY NOW', '••••••', 'ACCOUNT BLOCKED'] as const;
const BOTTOM_NOISE = ['CLAIM REWARD', 'PAYMENT PENDING', 'UNKNOWN SENDER', 'example.invalid'] as const;
const WORDMARK_LETTERS = ['S', 'i', 'f', 't'] as const;
const SKIP_FADE_MS = 240;

const DEFAULT_PALETTE: IntroPalette = {
  bg: { r: 255, g: 240, b: 220, a: 1 },
  kon: { r: 121, g: 11, b: 19, a: 1 },
  crimson: { r: 121, g: 11, b: 19, a: 1 },
  nezumi: { r: 121, g: 11, b: 19, a: 0.62 },
};

export function BrandIntro({
  open,
  onFinished,
}: {
  open: boolean;
  onFinished: () => void;
}) {
  const reduced = useReducedMotion();
  const [isCompact, setIsCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<InkFlowCanvasHandle | null>(null);
  const emblemRef = useRef<AnimatedSiftEmblemHandle | null>(null);
  const landscapeRef = useRef<InkLandscapeHandle | null>(null);

  const lockupRowRef = useRef<HTMLDivElement | null>(null);
  const emblemWrapRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const topNoiseRef = useRef<HTMLDivElement | null>(null);
  const bottomNoiseRef = useRef<HTMLDivElement | null>(null);
  const taglineTextRef = useRef<HTMLSpanElement | null>(null);
  const periodRef = useRef<HTMLSpanElement | null>(null);

  const probeBgRef = useRef<HTMLSpanElement | null>(null);
  const probeKonRef = useRef<HTMLSpanElement | null>(null);
  const probeCrimsonRef = useRef<HTMLSpanElement | null>(null);
  const probeNezumiRef = useRef<HTMLSpanElement | null>(null);

  const paletteRef = useRef<IntroPalette>(DEFAULT_PALETTE);
  const geometryRef = useRef<IntroGeometry & { initialEmblemShiftX: number }>({
    originX: 640,
    originY: 320,
    lockupRightX: 740,
    periodX: 710,
    periodY: 380,
    periodRadius: 3.2,
    initialEmblemShiftX: 52,
  });

  const finishedRef = useRef(false);
  const skipTriggerTimeRef = useRef<number | null>(null);
  const skipInitialOpacityRef = useRef<number>(1);
  const currentOpacityRef = useRef<number>(1);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const grainUrl = useMemo(() => getWashiGrainDataUrl(), []);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishedRef.current();
  }, []);

  const readPalette = useCallback(() => {
    const bgCss = probeBgRef.current ? getComputedStyle(probeBgRef.current).color : '';
    const konCss = probeKonRef.current ? getComputedStyle(probeKonRef.current).color : '';
    const crimsonCss = probeCrimsonRef.current
      ? getComputedStyle(probeCrimsonRef.current).color
      : '';
    const nezumiCss = probeNezumiRef.current
      ? getComputedStyle(probeNezumiRef.current).color
      : '';

    paletteRef.current = {
      bg: bgCss ? cssColorToRgb(bgCss, DEFAULT_PALETTE.bg) : DEFAULT_PALETTE.bg,
      kon: konCss ? cssColorToRgb(konCss, DEFAULT_PALETTE.kon) : DEFAULT_PALETTE.kon,
      crimson: crimsonCss
        ? cssColorToRgb(crimsonCss, DEFAULT_PALETTE.crimson)
        : DEFAULT_PALETTE.crimson,
      nezumi: nezumiCss
        ? cssColorToRgb(nezumiCss, DEFAULT_PALETTE.nezumi)
        : DEFAULT_PALETTE.nezumi,
    };
  }, []);

  const measureGeometry = useCallback(() => {
    const rootEl = rootRef.current;
    const lockupEl = lockupRowRef.current;
    const emblemEl = emblemWrapRef.current;
    const periodEl = periodRef.current;
    if (!rootEl || !lockupEl || !emblemEl || !periodEl) return;

    const vw = rootEl.clientWidth || window.innerWidth;
    const vh = rootEl.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvasRef.current?.resize(vw, vh, dpr);
    setIsCompact((prev) => {
      const next = vw < 768;
      return prev === next ? prev : next;
    });

    const rootRect = rootEl.getBoundingClientRect();
    const lockupRect = lockupEl.getBoundingClientRect();
    const periodRect = periodEl.getBoundingClientRect();

    // offsetLeft & offsetWidth remain invariant under CSS transform on emblemEl
    const emblemW = emblemEl.offsetWidth || 56;
    const emblemRestCenterInLockup = emblemEl.offsetLeft + emblemW * 0.5;
    const lockupCenterInLockup = lockupRect.width * 0.5;
    const initialEmblemShiftX = lockupCenterInLockup - emblemRestCenterInLockup;

    const originX = lockupRect.left - rootRect.left + lockupCenterInLockup;
    const originY = lockupRect.top - rootRect.top + lockupRect.height * 0.5;
    const lockupRightX = lockupRect.right - rootRect.left;

    const periodX = periodRect.left - rootRect.left + periodRect.width * 0.5;
    const periodY = periodRect.top - rootRect.top + periodRect.height * 0.5;
    const periodRadius = Math.max(2.1, Math.min(4.8, periodRect.width * 0.5));

    geometryRef.current = {
      originX,
      originY,
      lockupRightX,
      periodX,
      periodY,
      periodRadius,
      initialEmblemShiftX,
    };
  }, []);

  // Reset per-open session guard cleanly
  useEffect(() => {
    if (!open) {
      finishedRef.current = false;
      skipTriggerTimeRef.current = null;
      currentOpacityRef.current = 1;
      return;
    }
    finishedRef.current = false;
    skipTriggerTimeRef.current = null;
    currentOpacityRef.current = 1;
  }, [open]);

  // Respect prefers-reduced-motion immediately without double callback
  useEffect(() => {
    if (!open || !reduced) return;
    finishOnce();
  }, [open, reduced, finishOnce]);

  const handleSkip = useCallback(() => {
    if (!open || finishedRef.current || skipTriggerTimeRef.current !== null) return;
    skipTriggerTimeRef.current = performance.now();
    skipInitialOpacityRef.current = currentOpacityRef.current;
  }, [open]);

  // Main synchronized master timeline loop, resize/font observers, theme observer & Escape listener
  useEffect(() => {
    if (!open || reduced) return;

    let rafId = 0;
    let active = true;
    const startTime = performance.now();

    readPalette();
    measureGeometry();

    // Re-measure once webfonts finish settling so wordmark & period pixel alignment is exact
    let fontsCancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontsCancelled && active) {
          measureGeometry();
        }
      });
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && rootRef.current
        ? new ResizeObserver(() => measureGeometry())
        : null;
    if (resizeObserver && rootRef.current) {
      resizeObserver.observe(rootRef.current);
    }

    const onWindowResize = () => measureGeometry();
    window.addEventListener('resize', onWindowResize);

    // Watch live Light/Dark/System scheme changes without interrupting playback
    const themeObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => readPalette())
        : null;
    if (themeObserver) {
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-color-scheme', 'style', 'class'],
      });
    }

    const darkMql = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onSchemeMediaChange = () => readPalette();
    darkMql?.addEventListener?.('change', onSchemeMediaChange);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const tick = (now: number) => {
      if (!active) return;

      const elapsedMs = Math.min(TOTAL_DURATION_MS, Math.max(0, now - startTime));
      const geo = geometryRef.current;
      const palette = paletteRef.current;

      // 1. Render Canvas ink current, particles, Ensō vortex, sun & landing ripples
      canvasRef.current?.renderFrame(elapsedMs, geo, palette);

      // 2. Scene 02: Floating suspicious text fragments above & below ribbons
      const textEnter = easeOutCubic(
        segment(elapsedMs, TIMELINE.TEXT_NOISE_START, TIMELINE.TEXT_NOISE_PEAK_START)
      );
      const textExit = easeInOutCubic(
        segment(elapsedMs, TIMELINE.TEXT_NOISE_FADE_START, TIMELINE.TEXT_NOISE_FADE_END)
      );
      const noiseOpacity = clamp01(textEnter * (1 - textExit));
      const noiseShift = lerp(10, 0, textEnter) - textExit * 8;

      if (topNoiseRef.current) {
        topNoiseRef.current.style.opacity = noiseOpacity.toFixed(3);
        topNoiseRef.current.style.transform = `translate3d(0, ${noiseShift.toFixed(2)}px, 0)`;
      }
      if (bottomNoiseRef.current) {
        bottomNoiseRef.current.style.opacity = noiseOpacity.toFixed(3);
        bottomNoiseRef.current.style.transform = `translate3d(0, ${(-noiseShift).toFixed(2)}px, 0)`;
      }

      // 3. Scene 04: Emblem outline draw & bottom-to-top liquid wave Kon fill
      const traceP = segment(elapsedMs, TIMELINE.EMBLEM_TRACE_START, TIMELINE.EMBLEM_TRACE_END);
      const fillP = segment(elapsedMs, TIMELINE.EMBLEM_FILL_START, TIMELINE.EMBLEM_FILL_END);
      const strokeFadeOut = segment(
        elapsedMs,
        TIMELINE.EMBLEM_STROKE_FADE_START,
        TIMELINE.EMBLEM_STROKE_FADE_END
      );
      emblemRef.current?.updateProgress(traceP, fillP, strokeFadeOut, elapsedMs);

      // 4. Scene 05: Glide completed emblem smoothly left & stagger reveal S -> i -> f -> t
      const slideP = easeInOutCubic(
        segment(elapsedMs, TIMELINE.LOCKUP_SLIDE_START, TIMELINE.LOCKUP_SLIDE_END)
      );
      if (emblemWrapRef.current) {
        const shiftX = geo.initialEmblemShiftX * (1 - slideP);
        emblemWrapRef.current.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0)`;
      }

      WORDMARK_LETTERS.forEach((_, idx) => {
        const el = letterRefs.current[idx];
        if (!el) return;
        const start = TIMELINE.LETTER_BASE_START + idx * TIMELINE.LETTER_STAGGER;
        const raw = segment(elapsedMs, start, start + TIMELINE.LETTER_DURATION);
        const eased = easeOutCubic(raw);
        const yPct = lerp(62, 0, eased);
        const clipBottom = lerp(100, 0, eased);
        el.style.opacity = clamp01(eased * 1.18).toFixed(3);
        el.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
        el.style.clipPath = `inset(0 0 ${clipBottom.toFixed(1)}% 0)`;
      });

      // 5. Scene 06: 4-Layer Ink-Wash Japanese Mountain Landscape
      landscapeRef.current?.updateProgress(elapsedMs);

      // 6. Scene 07: Tagline text reveal + precision handoff of Crimson Sun onto final period
      const tagP = easeOutCubic(
        segment(elapsedMs, TIMELINE.TAGLINE_TEXT_START, TIMELINE.TAGLINE_TEXT_END)
      );
      if (taglineTextRef.current) {
        const ty = lerp(12, 0, tagP);
        taglineTextRef.current.style.opacity = tagP.toFixed(3);
        taglineTextRef.current.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`;
      }
      if (periodRef.current) {
        const landedOpacity =
          elapsedMs >= TIMELINE.SUN_FLIGHT_END
            ? clamp01((elapsedMs - TIMELINE.SUN_FLIGHT_END) / 70)
            : 0;
        periodRef.current.style.opacity = landedOpacity.toFixed(3);
      }

      // 7. Scene 09 / Skip: Smooth application handoff dissolve
      let overlayOpacity = 1;
      if (skipTriggerTimeRef.current !== null) {
        const skipElapsed = now - skipTriggerTimeRef.current;
        const skipP = easeInOutCubic(clamp01(skipElapsed / SKIP_FADE_MS));
        overlayOpacity = lerp(skipInitialOpacityRef.current, 0, skipP);
        currentOpacityRef.current = overlayOpacity;
        if (rootRef.current) {
          rootRef.current.style.opacity = overlayOpacity.toFixed(3);
        }
        if (skipP >= 1) {
          finishOnce();
          return;
        }
      } else {
        const handoffP = easeInOutCubic(
          segment(elapsedMs, TIMELINE.HANDOFF_START, TIMELINE.HANDOFF_END)
        );
        overlayOpacity = 1 - handoffP;
        currentOpacityRef.current = overlayOpacity;
        if (rootRef.current) {
          rootRef.current.style.opacity = overlayOpacity.toFixed(3);
        }
        if (elapsedMs >= TOTAL_DURATION_MS) {
          finishOnce();
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      active = false;
      fontsCancelled = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      themeObserver?.disconnect();
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('keydown', onKeyDown);
      darkMql?.removeEventListener?.('change', onSchemeMediaChange);
    };
  }, [open, reduced, readPalette, measureGeometry, handleSkip, finishOnce]);

  if (!open || reduced) return null;

  return (
    <div
      ref={rootRef}
      className="ca-brand-intro"
      role="dialog"
      aria-modal="true"
      aria-label="Sift brand introduction"
    >
      {/* Hidden theme probe tokens for Canvas 2D live light/dark resolution */}
      <div className="ca-intro-color-probes" aria-hidden="true">
        <span ref={probeBgRef} className="ca-probe-bg" />
        <span ref={probeKonRef} className="ca-probe-kon" />
        <span ref={probeCrimsonRef} className="ca-probe-crimson" />
        <span ref={probeNezumiRef} className="ca-probe-nezumi" />
      </div>

      {/* Scene 01: Cached subtle static washi paper grain texture */}
      {grainUrl ? (
        <div
          className="ca-intro-paper-grain"
          style={{ backgroundImage: `url(${grainUrl})` }}
          aria-hidden="true"
        />
      ) : null}

      {/* Scene 06: 4-Layer Japanese Ink-Wash Landscape */}
      <div className="ca-intro-landscape-wrap" aria-hidden="true">
        <InkLandscape ref={landscapeRef} />
      </div>

      {/* Scene 01, 02, 03, 07: Master Canvas (Sun, Ink Ribbons, Particles, Ensō, Flight & Ripples) */}
      <InkFlowCanvas ref={canvasRef} isCompact={isCompact} />

      {/* Center Editorial Stage */}
      <div className="ca-intro-stage">
        <div ref={topNoiseRef} className="ca-intro-noise-band ca-intro-noise-band--top" aria-hidden="true">
          {TOP_NOISE.map((frag, idx) => (
            <span key={frag} className={idx % 2 === 0 ? 'ca-noise-kon' : 'ca-noise-nezumi'}>
              {frag}
            </span>
          ))}
        </div>

        <div className="ca-intro-center-cluster">
          <div ref={lockupRowRef} className="ca-intro-lockup-row">
            <div ref={emblemWrapRef} className="ca-intro-emblem-wrap">
              <AnimatedSiftEmblem ref={emblemRef} />
            </div>

            <span className="ca-intro-wordmark" aria-label="Sift">
              {WORDMARK_LETTERS.map((ch, idx) => (
                <span key={ch} className="ca-intro-letter-clip" aria-hidden="true">
                  <span
                    ref={(el) => {
                      letterRefs.current[idx] = el;
                    }}
                    className="ca-intro-letter"
                  >
                    {ch}
                  </span>
                </span>
              ))}
            </span>
          </div>

          <p className="ca-intro-tagline" aria-label="See through the scam.">
            <span className="ca-intro-tagline-clip">
              <span ref={taglineTextRef} className="ca-intro-tagline-text">
                See through the scam
              </span>
            </span>
            <span ref={periodRef} className="ca-intro-period-mark" aria-hidden="true" />
          </p>
        </div>

        <div
          ref={bottomNoiseRef}
          className="ca-intro-noise-band ca-intro-noise-band--bottom"
          aria-hidden="true"
        >
          {BOTTOM_NOISE.map((frag, idx) => (
            <span key={frag} className={idx % 2 === 1 ? 'ca-noise-kon' : 'ca-noise-nezumi'}>
              {frag}
            </span>
          ))}
        </div>
      </div>

      <button type="button" className="ca-intro-skip" onClick={handleSkip}>
        Skip intro
      </button>
    </div>
  );
}
