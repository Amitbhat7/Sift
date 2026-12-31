import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import {
  TIMELINE,
  clamp01,
  cubicBezierPoint,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuart,
  fbm1D,
  lerp,
  mulberry32,
  rgbaString,
  segment,
  type RgbColor,
} from './introTimeline';

export interface IntroPalette {
  bg: RgbColor;
  kon: RgbColor;
  crimson: RgbColor;
  nezumi: RgbColor;
}

export interface IntroGeometry {
  originX: number;
  originY: number;
  lockupRightX: number;
  periodX: number;
  periodY: number;
  periodRadius: number;
}

export interface InkFlowCanvasHandle {
  renderFrame: (elapsedMs: number, geometry: IntroGeometry, palette: IntroPalette) => void;
  resize: (width: number, height: number, dpr: number) => void;
}

interface StrandSpec {
  side: -1 | 1;
  normOffset: number; // -1 .. +1 across bundle thickness
  phase: number;
  freqScale: number;
  noiseSeed: number;
  baseWidth: number;
  baseAlpha: number;
  isCrimson: boolean;
  swirlRadiusOffset: number;
}

interface ParticleSpec {
  side: -1 | 1;
  strandIndex: number;
  uBase: number;
  speed: number;
  radius: number;
  lateralOffset: number;
  alpha: number;
  isCrimson: boolean;
  phase: number;
}

interface EnsoStrokeSpec {
  radiusOffset: number;
  startAngle: number;
  arcSpan: number;
  noiseSeed: number;
  noiseAmp: number;
  width: number;
  alpha: number;
  rotSpeed: number;
  delayNorm: number;
  isCrimson: boolean;
}

interface ProceduralData {
  strands: StrandSpec[];
  particles: ParticleSpec[];
  ensoStrokes: EnsoStrokeSpec[];
}

function createProceduralData(isCompact: boolean): ProceduralData {
  const rng = mulberry32(20260409);
  const perSideCount = isCompact ? 30 : 58;
  const strands: StrandSpec[] = [];

  for (const side of [-1, 1] as const) {
    for (let i = 0; i < perSideCount; i++) {
      const bandT = (i / Math.max(1, perSideCount - 1)) * 2 - 1;
      const isCrimson = rng() < 0.11;
      strands.push({
        side,
        normOffset: bandT + (rng() - 0.5) * 0.08,
        phase: rng() * Math.PI * 2,
        freqScale: 0.88 + rng() * 0.28,
        noiseSeed: Math.floor(rng() * 10000),
        baseWidth: (isCompact ? 0.52 : 0.62) + rng() * 0.52,
        baseAlpha: isCrimson ? 0.24 + rng() * 0.26 : 0.12 + rng() * 0.34,
        isCrimson,
        swirlRadiusOffset: (rng() - 0.5) * 20,
      });
    }
  }

  const particleCount = isCompact ? 96 : 200;
  const particles: ParticleSpec[] = [];
  for (let i = 0; i < particleCount; i++) {
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const strandPoolStart = side === -1 ? 0 : perSideCount;
    const strandIndex = strandPoolStart + Math.floor(rng() * perSideCount);
    const isCrimson = rng() < 0.16;
    particles.push({
      side,
      strandIndex,
      uBase: rng(),
      speed: 0.14 + rng() * 0.22,
      radius: (isCompact ? 0.65 : 0.75) + rng() * 1.45,
      lateralOffset: (rng() - 0.5) * 14,
      alpha: isCrimson ? 0.35 + rng() * 0.35 : 0.2 + rng() * 0.42,
      isCrimson,
      phase: rng() * Math.PI * 2,
    });
  }

  const ensoCount = isCompact ? 9 : 13;
  const ensoStrokes: EnsoStrokeSpec[] = [];
  for (let i = 0; i < ensoCount; i++) {
    const frac = i / Math.max(1, ensoCount - 1);
    const isCrimson = i === ensoCount - 2;
    ensoStrokes.push({
      radiusOffset: lerp(-9, 10, frac) + (rng() - 0.5) * 4,
      startAngle: -Math.PI * 0.92 + (rng() - 0.5) * 1.4,
      arcSpan: Math.PI * (1.56 + rng() * 0.36),
      noiseSeed: 300 + i * 37,
      noiseAmp: 1.8 + rng() * 2.6,
      width: isCrimson ? 0.85 : 0.7 + (1 - Math.abs(frac - 0.5) * 1.6) * 1.35 + rng() * 0.35,
      alpha: isCrimson ? 0.28 : 0.22 + (1 - Math.abs(frac - 0.45)) * 0.38,
      rotSpeed: 0.36 + rng() * 0.18,
      delayNorm: frac * 0.24,
      isCrimson,
    });
  }

  return { strands, particles, ensoStrokes };
}

function sampleStrandPoint(
  strand: StrandSpec,
  u: number,
  width: number,
  height: number,
  originX: number,
  originY: number,
  ensoR: number,
  timeSec: number,
  swirlMix: number
): { x: number; y: number } {
  const edgeOffset = Math.max(24, width * 0.035);
  const startX = strand.side === -1 ? -edgeOffset : width + edgeOffset;
  const baseX = lerp(startX, originX, u);

  // Asymmetric S-current across left & right spans matching reference ribbon silhouette
  const waveAmp = Math.min(height * 0.11, 108);
  const carrier =
    Math.sin(u * Math.PI * 1.72 * strand.freqScale - 0.32 + timeSec * 0.95) *
    waveAmp *
    (strand.side === -1 ? -1 : 1);

  const secondaryHarmonic =
    Math.sin(u * Math.PI * 3.1 + strand.phase * 0.35 - timeSec * 1.2) * (waveAmp * 0.22);

  // Ribbon thickness fans gracefully in mid-wing and pinches cleanly toward center
  const maxSpread = Math.min(height * 0.135, 118);
  const outerProfile = 0.32 + 0.68 * Math.sin(clamp01(u * 1.05) * Math.PI * 0.88);
  const innerPinch = 1 - Math.pow(clamp01((u - 0.72) / 0.28), 1.45) * 0.88;
  const turb = fbm1D(u * 4.4 + timeSec * 0.26, strand.noiseSeed, 3) * (maxSpread * 0.26);

  const spreadY = strand.normOffset * maxSpread * outerProfile * innerPinch;
  const centerConverge = 1 - Math.pow(clamp01((u - 0.76) / 0.24), 1.35);

  const baseY = originY + (carrier + secondaryHarmonic + turb) * centerConverge + spreadY;

  if (swirlMix <= 0.001 || u < 0.62) {
    return { x: baseX, y: baseY };
  }

  // Smoothly wrap inner stream ends into tangential circular Ensō orbit
  const innerU = clamp01((u - 0.62) / 0.38);
  const targetR = ensoR + strand.swirlRadiusOffset * (1 - innerU * 0.35);
  const baseAngle = strand.side === -1 ? Math.PI : 0;
  const arcAngle = baseAngle + innerU * Math.PI * 1.18 + timeSec * 0.28;
  const orbitX = originX + Math.cos(arcAngle) * targetR;
  const orbitY = originY + Math.sin(arcAngle) * targetR;

  const blend = easeInOutCubic(innerU) * swirlMix;
  return {
    x: lerp(baseX, orbitX, blend),
    y: lerp(baseY, orbitY, blend),
  };
}

export const InkFlowCanvas = forwardRef<
  InkFlowCanvasHandle,
  { isCompact: boolean }
>(function InkFlowCanvas({ isCompact }, ref) {
  const data = useMemo(() => createProceduralData(isCompact), [isCompact]);
  const canvasSizeRef = useRef({ width: 1280, height: 720, dpr: 1 });
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const ctxCachedRef = useRef<CanvasRenderingContext2D | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      resize(width: number, height: number, dpr: number) {
        canvasSizeRef.current = { width, height, dpr };
        const canvasEl = canvasElRef.current;
        if (!canvasEl) return;
        const targetW = Math.max(1, Math.round(width * dpr));
        const targetH = Math.max(1, Math.round(height * dpr));
        if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
          canvasEl.width = targetW;
          canvasEl.height = targetH;
        }
        ctxCachedRef.current = canvasEl.getContext('2d');
      },

      renderFrame(elapsedMs: number, geometry: IntroGeometry, palette: IntroPalette) {
        const el = canvasElRef.current;
        if (!el) return;
        const ctx = ctxCachedRef.current ?? el.getContext('2d');
        if (!ctx) return;
        ctxCachedRef.current = ctx;

        const { width, height, dpr } = canvasSizeRef.current;
        if (width <= 0 || height <= 0) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        const timeSec = elapsedMs * 0.001;
        const { originX, originY, lockupRightX, periodX, periodY, periodRadius } = geometry;
        const minDim = Math.min(width, height);
        const ensoBaseR = Math.min(Math.max(minDim * 0.148, 60), 124);

        // 1. Scene 02 & 03: Flowing Ink Ribbons
        const ribbonEnter = easeOutCubic(
          segment(elapsedMs, TIMELINE.RIBBON_START, TIMELINE.RIBBON_FULL_IN)
        );
        const ribbonExit = easeInOutCubic(
          segment(elapsedMs, TIMELINE.RIBBON_FADE_START, TIMELINE.RIBBON_FADE_END)
        );
        const ribbonMasterAlpha = clamp01(ribbonEnter * 1.15) * (1 - ribbonExit);
        const swirlMix = easeInOutCubic(
          segment(elapsedMs, TIMELINE.VORTEX_START, TIMELINE.VORTEX_FULL + 180)
        );

        if (ribbonMasterAlpha > 0.008) {
          const uMax = clamp01(0.06 + ribbonEnter * 0.94);
          const segmentsPerStrand = isCompact ? 34 : 52;

          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          for (const strand of data.strands) {
            const alpha = strand.baseAlpha * ribbonMasterAlpha;
            if (alpha <= 0.006) continue;

            ctx.beginPath();
            const stepMax = Math.max(4, Math.floor(segmentsPerStrand * uMax));
            for (let s = 0; s <= stepMax; s++) {
              const u = (s / segmentsPerStrand) * uMax;
              const pt = sampleStrandPoint(
                strand,
                u,
                width,
                height,
                originX,
                originY,
                ensoBaseR,
                timeSec,
                swirlMix
              );
              if (s === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }

            ctx.lineWidth = strand.baseWidth;
            ctx.strokeStyle = rgbaString(
              strand.isCrimson ? palette.crimson : palette.kon,
              alpha
            );
            ctx.stroke();
          }

          // 2. Scene 02 & 03: ~150-250 Silk Ink Particles riding the current
          const particleAlphaMaster =
            easeOutCubic(segment(elapsedMs, TIMELINE.RIBBON_START + 70, TIMELINE.RIBBON_FULL_IN)) *
            (1 - ribbonExit);

          if (particleAlphaMaster > 0.01) {
            for (const p of data.particles) {
              const strand = data.strands[p.strandIndex];
              if (!strand) continue;
              const u = (p.uBase + timeSec * p.speed) % 1;
              if (u > uMax) continue;

              const pt = sampleStrandPoint(
                strand,
                u,
                width,
                height,
                originX,
                originY,
                ensoBaseR,
                timeSec,
                swirlMix
              );
              const edgeFade = Math.sin(clamp01(u) * Math.PI);
              const a = p.alpha * particleAlphaMaster * clamp01(edgeFade * 1.35);
              if (a <= 0.01) continue;

              const jitterY = Math.sin(timeSec * 2.1 + p.phase) * p.lateralOffset * (1 - u * 0.65);
              ctx.beginPath();
              ctx.arc(pt.x, pt.y + jitterY, p.radius, 0, Math.PI * 2);
              ctx.fillStyle = rgbaString(p.isCrimson ? palette.crimson : palette.kon, a);
              ctx.fill();
            }
          }
        }

        // 3. Scene 03: Imperfect Hand-Brushed Japanese Ensō Vortex
        const vortexEnter = easeOutCubic(
          segment(elapsedMs, TIMELINE.VORTEX_START, TIMELINE.VORTEX_FULL)
        );
        const vortexCollapse = easeInOutCubic(
          segment(elapsedMs, TIMELINE.VORTEX_COLLAPSE_START, TIMELINE.VORTEX_COLLAPSE_END)
        );
        const vortexAlphaMaster = vortexEnter * (1 - vortexCollapse);
        const currentEnsoR = ensoBaseR * lerp(1.04, 0.64, vortexCollapse);

        if (vortexAlphaMaster > 0.008) {
          const globalRot = segment(elapsedMs, TIMELINE.VORTEX_START, TIMELINE.VORTEX_COLLAPSE_END) * 0.48;
          const ensoSteps = isCompact ? 54 : 76;

          ctx.lineCap = 'round';
          for (const stroke of data.ensoStrokes) {
            const localDraw = clamp01((vortexEnter - stroke.delayNorm) / (1 - stroke.delayNorm));
            if (localDraw <= 0.02) continue;

            const span = stroke.arcSpan * easeOutCubic(localDraw);
            const angleStart = stroke.startAngle + globalRot * stroke.rotSpeed;

            // Render in subtle sub-segments to taper brush entry & tail opacity cleanly
            const subCount = 4;
            const stepsPerSub = Math.max(8, Math.floor(ensoSteps / subCount));

            for (let sub = 0; sub < subCount; sub++) {
              const subU0 = sub / subCount;
              const subU1 = (sub + 1) / subCount;
              const midU = (subU0 + subU1) * 0.5;
              const taper = Math.sin(midU * Math.PI);
              const subAlpha =
                stroke.alpha * vortexAlphaMaster * (0.28 + 0.72 * taper);

              if (subAlpha <= 0.008) continue;

              ctx.beginPath();
              for (let k = 0; k <= stepsPerSub; k++) {
                const u = lerp(subU0, subU1, k / stepsPerSub);
                const ang = angleStart + span * u;
                const wobble =
                  fbm1D(ang * 2.15 + timeSec * 0.14, stroke.noiseSeed, 2) * stroke.noiseAmp;
                const r =
                  currentEnsoR +
                  stroke.radiusOffset * (1 - vortexCollapse * 0.45) +
                  wobble * (1 - vortexCollapse * 0.3);
                const x = originX + Math.cos(ang) * r;
                const y = originY + Math.sin(ang) * r;
                if (k === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }

              ctx.lineWidth = stroke.width * (0.72 + 0.42 * taper);
              ctx.strokeStyle = rgbaString(
                stroke.isCrimson ? palette.crimson : palette.kon,
                subAlpha
              );
              ctx.stroke();
            }
          }
        }

        // 4. Scene 01: Concentric Ink Awakening Ripples
        const sunStartR = Math.min(Math.max(minDim * 0.021, 11), 16);
        const rippleMaxR = Math.min(Math.max(minDim * 0.085, 44), 66);

        for (const [rStart, rEnd, maxOpacity] of [
          [TIMELINE.AWAKENING_RIPPLE_1_START, TIMELINE.AWAKENING_RIPPLE_1_END, 0.32],
          [TIMELINE.AWAKENING_RIPPLE_2_START, TIMELINE.AWAKENING_RIPPLE_2_END, 0.22],
        ] as const) {
          const rp = segment(elapsedMs, rStart, rEnd);
          if (rp > 0 && rp < 1) {
            const eased = easeOutCubic(rp);
            const r = lerp(sunStartR * 0.9, rippleMaxR, eased);
            const alpha = maxOpacity * (1 - easeOutCubic(rp));
            ctx.beginPath();
            ctx.arc(originX, originY, r, 0, Math.PI * 2);
            ctx.lineWidth = 1.1;
            ctx.strokeStyle = rgbaString(palette.crimson, alpha);
            ctx.stroke();
          }
        }

        // 5. Scene 01 -> 03 -> 07: The Crimson Sun Lifecycle
        const sunAppear = easeOutQuart(
          segment(elapsedMs, TIMELINE.SUN_APPEAR_START, TIMELINE.SUN_APPEAR_END)
        );
        const toOrbit = easeInOutCubic(
          segment(elapsedMs, TIMELINE.SUN_TO_ORBIT_START, TIMELINE.SUN_TO_ORBIT_END)
        );
        const orbitAngle = lerp(
          -Math.PI * 0.72,
          -Math.PI * 0.21,
          easeInOutCubic(segment(elapsedMs, TIMELINE.SUN_TO_ORBIT_START, TIMELINE.SUN_ORBIT_END))
        );
        const orbitRadius = currentEnsoR + 2.5;
        const sunOrbitR = Math.min(Math.max(minDim * 0.0088, 5.2), 7.2);

        const flightRaw = segment(elapsedMs, TIMELINE.SUN_FLIGHT_START, TIMELINE.SUN_FLIGHT_END);
        const flightP = easeInOutCubic(flightRaw);

        // Anchor P0 where orbiting sun leaves the Ensō ring
        const p0x = originX + Math.cos(-Math.PI * 0.21) * orbitRadius;
        const p0y = originY + Math.sin(-Math.PI * 0.21) * orbitRadius;

        let sunX = originX;
        let sunY = originY;
        let sunR = sunStartR * sunAppear;

        if (elapsedMs < TIMELINE.SUN_FLIGHT_START) {
          const targetOrbitX = originX + Math.cos(orbitAngle) * orbitRadius;
          const targetOrbitY = originY + Math.sin(orbitAngle) * orbitRadius;
          sunX = lerp(originX, targetOrbitX, toOrbit);
          sunY = lerp(originY, targetOrbitY, toOrbit);
          sunR = lerp(sunStartR * sunAppear, sunOrbitR, toOrbit);
        } else {
          // Graceful Bezier trajectory arching past wordmark right into DOM period target
          const rightSwing = Math.min(
            width - 28,
            Math.max(lockupRightX + (isCompact ? 34 : 84), p0x + (isCompact ? 42 : 96))
          );
          const c1x = lerp(p0x, rightSwing, 0.72);
          const c1y = p0y - (isCompact ? 6 : 14);
          const c2x = rightSwing;
          const c2y = lerp(p0y, periodY, 0.52) + 8;

          const pos = cubicBezierPoint(p0x, p0y, c1x, c1y, c2x, c2y, periodX, periodY, flightP);
          sunX = pos.x;
          sunY = pos.y;
          sunR = lerp(sunOrbitR, periodRadius, flightP);
        }

        // Draw crisp subtle paper halo behind sun when dense ink ribbons cross center
        if (ribbonMasterAlpha > 0.05 && elapsedMs < TIMELINE.SUN_FLIGHT_START) {
          ctx.beginPath();
          ctx.arc(sunX, sunY, sunR + 3, 0, Math.PI * 2);
          ctx.fillStyle = rgbaString(palette.bg, 0.72 * ribbonMasterAlpha);
          ctx.fill();
        }

        // Fade canvas sun smoothly at handoff to crisp DOM period dot after landing ripples start
        const postLandingFade =
          1 - clamp01((elapsedMs - (TIMELINE.SUN_FLIGHT_END + 40)) / 90);
        if (sunR > 0.3 && postLandingFade > 0.01) {
          ctx.beginPath();
          ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
          ctx.fillStyle = rgbaString(palette.crimson, sunAppear * postLandingFade);
          ctx.fill();
        }

        // 6. Scene 07: 3 Ultra-subtle ink ripples upon crimson sun landing on period
        if (elapsedMs >= TIMELINE.LANDING_RIPPLE_START) {
          const rippleOffsets = [0, 110, 220];
          rippleOffsets.forEach((offsetMs, idx) => {
            const rp = segment(
              elapsedMs,
              TIMELINE.LANDING_RIPPLE_START + offsetMs,
              TIMELINE.LANDING_RIPPLE_END + offsetMs * 0.65
            );
            if (rp > 0 && rp < 1) {
              const eased = easeOutCubic(rp);
              const maxRad = periodRadius + 15 + idx * 7;
              const r = lerp(periodRadius + 0.5, maxRad, eased);
              const alpha = (0.26 - idx * 0.05) * (1 - eased);
              ctx.beginPath();
              ctx.arc(periodX, periodY, r, 0, Math.PI * 2);
              ctx.lineWidth = 0.95;
              ctx.strokeStyle = rgbaString(palette.crimson, alpha);
              ctx.stroke();
            }
          });
        }
      },
    }),
    [data, isCompact]
  );

  return (
    <canvas
      ref={(node) => {
        canvasElRef.current = node;
        if (node) {
          ctxCachedRef.current = node.getContext('2d');
        }
      }}
      className="ca-intro-flow-canvas"
      aria-hidden="true"
    />
  );
});
