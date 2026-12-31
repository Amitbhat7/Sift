import { useEffect, useId, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { MorphIcon } from './MorphIcon';

interface HeroUrlSample {
  id: string;
  label: string;
  surfaceTitle: string;
  surfaceText: string;
  scheme: string;
  decoy: string;
  host: string;
  tail: string;
  verdict: string;
  followHint: string;
}

const HERO_CASES: HeroUrlSample[] = [
  {
    id: 'subdomain-spoof',
    label: 'Subdomain Spoof',
    surfaceTitle: 'SBI KYC Notice',
    surfaceText: 'Your account requires verification within 2 hours. Confirm via official link:',
    scheme: 'https://',
    decoy: 'sbi-kyc.alerts.',
    host: 'verify-help.top',
    tail: '/login?otp=1',
    verdict: 'Decoy brand prepended ahead of unknown root host',
    followHint: 'Host isolated: verify-help.top',
  },
  {
    id: 'typosquat',
    label: 'Lookalike Domain',
    surfaceTitle: 'Parcel Redelivery',
    surfaceText: 'India Post delivery paused due to incomplete address. Update details at:',
    scheme: 'http://',
    decoy: 'portal.',
    host: 'indiap0st-fee.xyz',
    tail: '/pay',
    verdict: 'Digit substitution on claimed courier host',
    followHint: 'Lookalike host flagged',
  },
  {
    id: 'upi-trap',
    label: 'UPI Collect Pull',
    surfaceTitle: 'Cashback Reward Link',
    surfaceText: 'Claim instant Rs. 2,500 merchant refund by authorizing payment request:',
    scheme: 'upi://pay?',
    decoy: 'tn=Cashback&',
    host: 'pa=desk@okicici',
    tail: '&am=2500',
    verdict: 'Authorizes Rs. 2,500 outgoing debit upon PIN entry',
    followHint: 'Outgoing debit request',
  },
];

function buildLiquidBlobPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  vx: number,
  vy: number,
  phase: number
): string {
  const pts = 12;
  const coords: Array<{ x: number; y: number }> = [];
  const speed = Math.min(16, Math.hypot(vx, vy));
  for (let i = 0; i < pts; i++) {
    const theta = (i / pts) * Math.PI * 2;
    const harmonic =
      Math.sin(theta * 3 + phase) * (3.5 + speed * 0.3) +
      Math.cos(theta * 2 - phase * 0.8) * 2.8;
    const rX = Math.max(0, rx + harmonic);
    const rY = Math.max(0, ry + harmonic * 0.92);
    coords.push({
      x: cx + Math.cos(theta) * rX,
      y: cy + Math.sin(theta) * rY,
    });
  }
  let d = '';
  for (let i = 0; i < pts; i++) {
    const p0 = coords[i];
    const p1 = coords[(i + 1) % pts];
    const mx = (p0.x + p1.x) / 2;
    const my = (p0.y + p1.y) / 2;
    if (i === 0) {
      const prev = coords[pts - 1];
      d += `M ${((prev.x + p0.x) / 2).toFixed(1)} ${((prev.y + p0.y) / 2).toFixed(1)} `;
    }
    d += `Q ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)} `;
  }
  return `${d}Z`;
}

export default function LiquidRevealHero() {
  const reduced = useReducedMotion();
  const clipId = useId().replace(/:/g, '');
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskPathRef = useRef<SVGPathElement>(null);
  const followTagRef = useRef<HTMLSpanElement>(null);

  const [demoIndex, setDemoIndex] = useState(0);
  const [touchRevealed, setTouchRevealed] = useState(false);
  const [isPointerHover, setIsPointerHover] = useState(false);
  const [isFinePointer, setIsFinePointer] = useState(true);
  const [isVisible, setIsVisible] = useState(true);
  const [themeRevision, setThemeRevision] = useState(0);

  const targetRef = useRef({ x: 240, y: 120, r: 0 });
  const currentRef = useRef({ x: 240, y: 120, r: 0, vx: 0, vy: 0 });

  const activeDemo = HERO_CASES[demoIndex] || HERO_CASES[0];

  useEffect(() => {
    const checkPointer = () => {
      const fine =
        typeof window !== 'undefined' &&
        (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? true);
      setIsFinePointer(fine);
    };
    checkPointer();
    const obs = new MutationObserver(() => setThemeRevision((v) => v + 1));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-scheme'],
    });
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMq = () => setThemeRevision((v) => v + 1);
    mq?.addEventListener?.('change', onMq);
    return () => {
      obs.disconnect();
      mq?.removeEventListener?.('change', onMq);
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (touchRevealed) {
      targetRef.current = {
        x: stage.clientWidth * 0.5,
        y: stage.clientHeight * 0.5,
        r: Math.max(stage.clientWidth, stage.clientHeight) * 0.88,
      };
    } else if (!isPointerHover) {
      targetRef.current.r = 0;
    }
  }, [touchRevealed, isPointerHover]);

  useEffect(() => {
    if (reduced || !isVisible) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const accentColor = styles.getPropertyValue('--sift-accent').trim() || 'currentColor';
    const fgMutedColor = styles.getPropertyValue('--sift-fg-subtle').trim() || 'gray';

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = stage.clientWidth || 440;
      const h = stage.clientHeight || 240;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const t = targetRef.current;
      const c = currentRef.current;
      const dx = (t.x - c.x) * 0.16;
      const dy = (t.y - c.y) * 0.16;
      c.vx = dx;
      c.vy = dy;
      c.x += dx;
      c.y += dy;
      c.r += (t.r - c.r) * 0.14;

      if (maskPathRef.current) {
        if (c.r < 1.5) {
          maskPathRef.current.setAttribute('d', 'M 0 0 Z');
        } else {
          const d = buildLiquidBlobPath(
            c.x,
            c.y,
            c.r,
            c.r * 0.82,
            c.vx,
            c.vy,
            (now - start) * 0.0024
          );
          maskPathRef.current.setAttribute('d', d);
        }
      }

      // Update bounded desktop follow-text annotation coordinates cleanly
      if (followTagRef.current && isFinePointer) {
        const tagW = 164;
        const tagH = 26;
        const fx = Math.max(10, Math.min(w - tagW - 10, c.x + 16));
        const fy = Math.max(10, Math.min(h - tagH - 10, c.y - 26));
        followTagRef.current.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0)`;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const timeSec = (now - start) * 0.001;
      const ys = [h * 0.2, h * 0.44, h * 0.68, h * 0.86];

      ys.forEach((y, rowIdx) => {
        ctx.beginPath();
        ctx.moveTo(w * 0.42, y);
        ctx.lineTo(w * 0.94, y);
        ctx.strokeStyle = rowIdx === 1 ? accentColor : fgMutedColor;
        ctx.globalAlpha = rowIdx === 1 ? 0.9 : 0.34;
        ctx.lineWidth = rowIdx === 1 ? 1.5 : 1;
        ctx.stroke();

        for (let k = 0; k < 6; k++) {
          const nx = w * (0.46 + k * 0.09) + Math.sin(timeSec + k + rowIdx) * 2.2;
          ctx.beginPath();
          ctx.arc(nx, y, rowIdx === 1 && k >= 1 && k <= 4 ? 3.5 : 2.1, 0, Math.PI * 2);
          ctx.fillStyle = rowIdx === 1 && k >= 1 && k <= 4 ? accentColor : fgMutedColor;
          ctx.globalAlpha = rowIdx === 1 && k >= 1 && k <= 4 ? 0.95 : 0.55;
          ctx.fill();
        }
      });

      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(w * (0.46 + k * 0.09), ys[0]);
        ctx.lineTo(w * (0.46 + (k + 0.5) * 0.09), ys[1]);
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [reduced, isVisible, themeRevision, isFinePointer]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isFinePointer || touchRevealed || reduced) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setIsPointerHover(true);
    targetRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      r: Math.min(136, Math.max(92, rect.width * 0.3)),
    };
  };

  const handlePointerLeave = () => {
    setIsPointerHover(false);
    if (!touchRevealed) {
      targetRef.current.r = 0;
    }
  };

  return (
    <div className="ca-hero-webgl-wrap">
      <div
        ref={stageRef}
        className="ca-hero-webgl-stage ca-liquid-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <svg className="ca-liquid-svg-defs" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              <path ref={maskPathRef} d="M 0 0 Z" />
            </clipPath>
          </defs>
        </svg>

        {/* Bounded contextual follow-text annotation on desktop fine-pointer hover */}
        {isFinePointer && isPointerHover && !touchRevealed && !reduced ? (
          <span ref={followTagRef} className="ca-follow-annotation ui-mono" aria-hidden="true">
            {activeDemo.followHint}
          </span>
        ) : null}

        {/* Visible Layer: Everyday surface message as user receives it */}
        <div className="ca-liquid-surface">
          <div className="ca-surface-header">
            <span className="ca-surface-badge ui-mono">VISIBLE MESSAGE</span>
            <span className="ca-surface-hint ui-small ui-muted">
              {isFinePointer ? 'Move cursor to uncover hidden destination' : 'Tap below to uncover host'}
            </span>
          </div>
          <h3 className="ca-surface-title">{activeDemo.surfaceTitle}</h3>
          <p className="ca-surface-text">{activeDemo.surfaceText}</p>
          <p className="ca-surface-link ui-mono">
            {activeDemo.scheme}
            {activeDemo.decoy}
            {activeDemo.host}
            {activeDemo.tail}
          </p>
        </div>

        {/* Underlying Layer: Revealed via Liquid Spotlight Mask (static split toggle on touch/reduced motion) */}
        <div
          className={`ca-liquid-underlay ${
            !isFinePointer || reduced ? 'ca-liquid-underlay--static-open' : ''
          }`}
          style={
            !isFinePointer || reduced
              ? { opacity: touchRevealed ? 1 : 0, pointerEvents: 'none' }
              : { clipPath: `url(#${clipId})` }
          }
          aria-hidden={!touchRevealed}
        >
          <canvas ref={canvasRef} className="ca-hero-canvas" />
          <div className="ca-hero-strata-labels ui-mono">
            <span className="ca-stratum-label ca-stratum-label--muted">
              01 CLAIMED: {activeDemo.decoy || activeDemo.scheme}
            </span>
            <span className="ca-stratum-label ca-stratum-label--crimson">
              02 TRUE HOST: {activeDemo.host}
            </span>
            <span className="ca-stratum-label ca-stratum-label--kon">
              03 SIGNAL: MASKED HOST
            </span>
            <span className="ca-stratum-label ca-stratum-label--muted">
              04 PAYLOAD: {activeDemo.tail}
            </span>
          </div>
        </div>
      </div>

      {/* Readout Strip + Accessible Toggle (Never conceals info behind pointer) */}
      <div className="ca-hero-readout">
        <div className="ca-hero-readout-url ui-mono">
          <span className="ca-token-muted">{activeDemo.scheme}</span>
          <span className="ca-token-kon">{activeDemo.decoy}</span>
          <span className="ca-token-crimson">{activeDemo.host}</span>
          <span className="ca-token-muted">{activeDemo.tail}</span>
        </div>
        <div className="ca-hero-readout-bar">
          <button
            type="button"
            className={`ca-tool-btn ${touchRevealed ? 'ca-demo-switch--active' : ''}`}
            onClick={() => setTouchRevealed((v) => !v)}
            aria-pressed={touchRevealed}
          >
            <MorphIcon stateKey={touchRevealed ? 'hide-layer' : 'show-layer'}>
              {touchRevealed ? (
                <EyeOff size={14} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye size={14} strokeWidth={1.75} aria-hidden="true" />
              )}
            </MorphIcon>
            <span>{touchRevealed ? 'Show Visible View' : 'Reveal Hidden Layer'}</span>
          </button>

          <div className="ca-demo-dots" role="group" aria-label="Cycle inspected URL pattern">
            {HERO_CASES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`ca-demo-switch ${idx === demoIndex ? 'ca-demo-switch--active' : ''}`}
                onClick={() => setDemoIndex(idx)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
