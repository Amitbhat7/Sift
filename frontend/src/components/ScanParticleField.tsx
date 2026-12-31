import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface Particle {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  isCrimson: boolean;
  size: number;
  delay: number;
}

/**
 * Controlled Canvas particle disintegration representing decorative URL fragments
 * dissolving through an inspection seam into ordered assessment bands.
 * Automatically pauses when offscreen and respects prefers-reduced-motion.
 */
export default function ScanParticleField({
  sampleText,
}: {
  sampleText: string;
}) {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const resolveDark = () => {
      const attr = document.documentElement.getAttribute('data-color-scheme');
      if (attr === 'dark') return true;
      if (attr === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    };
    setIsDark(resolveDark());
    const obs = new MutationObserver(() => setIsDark(resolveDark()));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-scheme'],
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !visible) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = Math.max(260, wrap.clientWidth);
    const h = 76;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    // Seed 64 structured particles emitting from left URL bar through central inspection slit
    const particles: Particle[] = [];
    const total = 64;
    for (let i = 0; i < total; i++) {
      const row = i % 3;
      const sx = 24 + (i / total) * (w * 0.28);
      const sy = 22 + row * 16 + Math.sin(i * 1.4) * 3;
      const tx = w * 0.66 + ((i % 16) / 16) * (w * 0.26);
      const ty = 22 + row * 16;
      particles.push({
        x: sx,
        y: sy,
        targetX: tx,
        targetY: ty,
        vx: 0.8 + (i % 5) * 0.22,
        vy: Math.cos(i) * 0.35,
        isCrimson: row === 1 || i % 7 === 0,
        size: row === 1 ? 2.4 : 1.7,
        delay: (i / total) * 0.35,
      });
    }

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const sec = (now - start) * 0.001;
      const cycle = Math.min(1, sec / 0.85);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const styles = getComputedStyle(document.documentElement);
      const fgColor = styles.getPropertyValue('--sift-fg-muted').trim() || 'currentColor';
      const accentColor = styles.getPropertyValue('--sift-accent').trim() || 'currentColor';
      const seamX = w * 0.5;

      // Central Scrutiny Aperture Line
      ctx.beginPath();
      ctx.moveTo(seamX, 8);
      ctx.lineTo(seamX, h - 8);
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.globalAlpha = 1;

      particles.forEach((p, idx) => {
        const localT = Math.max(0, Math.min(1, (cycle - p.delay) / (1 - p.delay)));
        const ease = 1 - Math.pow(1 - localT, 3);
        const arcBoost = Math.sin(localT * Math.PI) * Math.sin(idx) * 14;
        const px = p.x + (p.targetX - p.x) * ease;
        const py = p.y + (p.targetY - p.y) * ease + arcBoost;

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.isCrimson ? accentColor : fgColor;
        ctx.fill();
      });

      ctx.restore();
      if (cycle < 1) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [reduced, visible, isDark, sampleText]);

  const tokenPreview = sampleText.trim().slice(0, 38) || 'suspicious-payload';

  return (
    <div ref={wrapRef} className="ca-particle-field" aria-hidden="true">
      {reduced ? (
        <div className="ca-particle-static ui-mono">
          <span>TOKEN: {tokenPreview}</span>
          <span className="ca-stratum-label--crimson">INSPECTING PATTERNS</span>
          <span>VERDICT PENDING</span>
        </div>
      ) : (
        <canvas ref={canvasRef} className="ca-particle-canvas" />
      )}
    </div>
  );
}
