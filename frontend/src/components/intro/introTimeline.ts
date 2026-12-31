export const TOTAL_DURATION_MS = 4400;

export const TIMELINE = {
  // Scene 01 — The Awakening (0.00s - 0.65s)
  SUN_APPEAR_START: 0,
  SUN_APPEAR_END: 480,
  AWAKENING_RIPPLE_1_START: 120,
  AWAKENING_RIPPLE_1_END: 720,
  AWAKENING_RIPPLE_2_START: 280,
  AWAKENING_RIPPLE_2_END: 880,

  // Scene 02 — The Incoming Noise (0.20s - 1.35s)
  RIBBON_START: 200,
  RIBBON_FULL_IN: 920,
  RIBBON_FADE_START: 1260,
  RIBBON_FADE_END: 1960,
  TEXT_NOISE_START: 220,
  TEXT_NOISE_PEAK_START: 540,
  TEXT_NOISE_FADE_START: 1020,
  TEXT_NOISE_FADE_END: 1500,

  // Scene 03 — The Ink Vortex (0.70s - 2.30s)
  VORTEX_START: 700,
  VORTEX_FULL: 1280,
  VORTEX_COLLAPSE_START: 1760,
  VORTEX_COLLAPSE_END: 2150,
  SUN_TO_ORBIT_START: 660,
  SUN_TO_ORBIT_END: 1040,
  SUN_ORBIT_END: 2020,

  // Scene 04 — The Emblem Reveal (0.95s - 2.15s)
  EMBLEM_TRACE_START: 950,
  EMBLEM_TRACE_END: 1560,
  EMBLEM_FILL_START: 1300,
  EMBLEM_FILL_END: 2100,
  EMBLEM_STROKE_FADE_START: 1960,
  EMBLEM_STROKE_FADE_END: 2200,

  // Scene 05 — The Wordmark (1.85s - 2.95s)
  LOCKUP_SLIDE_START: 2020,
  LOCKUP_SLIDE_END: 2620,
  LETTER_BASE_START: 2140,
  LETTER_STAGGER: 78,
  LETTER_DURATION: 430,

  // Scene 06 — The Living Landscape (1.90s - 3.50s)
  LANDSCAPE_START: 1900,
  LANDSCAPE_LAYER_STAGGER: 140,
  LANDSCAPE_LAYER_DURATION: 1120,

  // Scene 07 — The Signature Detail (2.00s - 3.70s)
  TAGLINE_TEXT_START: 2420,
  TAGLINE_TEXT_END: 3060,
  SUN_FLIGHT_START: 2020,
  SUN_FLIGHT_END: 3420,
  LANDING_RIPPLE_START: 3390,
  LANDING_RIPPLE_END: 3860,

  // Scene 08 & 09 — Breath & Application Handoff (3.40s - 4.40s)
  BREATH_START: 3400,
  HANDOFF_START: 3920,
  HANDOFF_END: 4400,
} as const;

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function segment(tMs: number, startMs: number, endMs: number): number {
  if (endMs <= startMs) return tMs >= endMs ? 1 : 0;
  return clamp01((tMs - startMs) / (endMs - startMs));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  const p = clamp01(t);
  return 1 - Math.pow(1 - p, 3);
}

export function easeOutQuart(t: number): number {
  const p = clamp01(t);
  return 1 - Math.pow(1 - p, 4);
}

export function easeInOutCubic(t: number): number {
  const p = clamp01(t);
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

export function easeInOutQuint(t: number): number {
  const p = clamp01(t);
  return p < 0.5 ? 16 * p * p * p * p * p : 1 - Math.pow(-2 * p + 2, 5) / 2;
}

export function cubicBezierPoint(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  p3x: number,
  p3y: number,
  t: number
): { x: number; y: number } {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0x + 3 * uu * t * p1x + 3 * u * tt * p2x + ttt * p3x,
    y: uuu * p0y + 3 * uu * t * p1y + 3 * u * tt * p2y + ttt * p3y,
  };
}

/** Deterministic PRNG for zero-variance procedural generation across reloads */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash1D(n: number, seed: number): number {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function valueNoise1D(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1D(i, seed), hash1D(i + 1, seed), u);
}

export function fbm1D(x: number, seed: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * (valueNoise1D(x * freq, seed + o * 17) * 2 - 1);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return norm > 0 ? sum / norm : 0;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

let colorProbeCtx: CanvasRenderingContext2D | null = null;

export function cssColorToRgb(cssColor: string, fallback: RgbColor): RgbColor {
  if (typeof document === 'undefined') return fallback;
  if (!colorProbeCtx) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    colorProbeCtx = c.getContext('2d', { willReadFrequently: true });
  }
  const ctx = colorProbeCtx;
  if (!ctx) return fallback;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = cssColor;
  ctx.fillRect(0, 0, 1, 1);
  const px = ctx.getImageData(0, 0, 1, 1).data;
  if (px[3] === 0 && !cssColor.includes('0)')) {
    return fallback;
  }
  return {
    r: px[0],
    g: px[1],
    b: px[2],
    a: px[3] / 255,
  };
}

export function rgbaString(c: RgbColor, alpha: number): string {
  const finalAlpha = Math.max(0, Math.min(1, c.a * alpha));
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${finalAlpha.toFixed(4)})`;
}

/** Generate a small cached tileable washi paper grain data URL once per session */
let cachedGrainUrl: string | null = null;
export function getWashiGrainDataUrl(): string {
  if (cachedGrainUrl) return cachedGrainUrl;
  if (typeof document === 'undefined') return '';
  const size = 180;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const rng = mulberry32(847291);
  for (let i = 0; i < img.data.length; i += 4) {
    const speck = rng();
    const isDark = speck > 0.55;
    const tone = isDark ? 92 : 242;
    const alpha = speck > 0.88 ? 16 : speck > 0.68 ? 8 : 3;
    img.data[i] = tone;
    img.data[i + 1] = tone - 4;
    img.data[i + 2] = tone - 10;
    img.data[i + 3] = alpha;
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainUrl = canvas.toDataURL('image/png');
  return cachedGrainUrl;
}
