import { useEffect } from 'react';
import { SiftLockup } from './SiftBrand';

export type SplashPhase = 'enter' | 'exit' | 'done';

export function SplashScreen({
  phase,
  onStartExit,
}: {
  phase: SplashPhase;
  onStartExit: () => void;
}) {
  useEffect(() => {
    if (phase !== 'enter') return;

    const exitTimer = window.setTimeout(onStartExit, 3400);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onStartExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(exitTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [phase, onStartExit]);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      className={`ca-splash ${phase === 'exit' ? 'ca-splash--exit' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Sift opening"
      onClick={onStartExit}
    >
      {/* Full-viewport opposing diagonal shutters that part smoothly on exit */}
      <div className="ca-splash-curtain ca-splash-curtain--tl" aria-hidden="true" />
      <div className="ca-splash-curtain ca-splash-curtain--br" aria-hidden="true" />

      {/* Full-bleed atmospheric architectural field */}
      <div className="ca-splash-grid-field" aria-hidden="true" />
      <div className="ca-splash-ribbon" aria-hidden="true" />
      <div className="ca-splash-slash" aria-hidden="true" />

      {/* Viewport-wide concentric kinetic shockwaves */}
      <div className="ca-splash-wave ca-splash-wave--1" aria-hidden="true" />
      <div className="ca-splash-wave ca-splash-wave--2" aria-hidden="true" />
      <div className="ca-splash-wave ca-splash-wave--3" aria-hidden="true" />

      {/* Edge-to-edge monumental watermark */}
      <div className="ca-splash-giant-bg" aria-hidden="true">
        Sift
      </div>

      {/* Four viewport-corner optical framing brackets */}
      <span className="ca-splash-corner ca-splash-corner--tl" aria-hidden="true" />
      <span className="ca-splash-corner ca-splash-corner--tr" aria-hidden="true" />
      <span className="ca-splash-corner ca-splash-corner--bl" aria-hidden="true" />
      <span className="ca-splash-corner ca-splash-corner--br" aria-hidden="true" />

      {/* Top edge caption & bottom interactive cue spanning full screen */}
      <div className="ca-splash-topmeta" aria-hidden="true">
        <span>SIGNAL &middot; CLARITY</span>
        <span>00 · 01</span>
      </div>

      <div className="ca-splash-stage">
        <div className="ca-splash-brand">
          <SiftLockup size="stage" animated />
        </div>

        <div className="ca-splash-horizon" aria-hidden="true" />

        <p className="ca-splash-tagline">
          <span className="ca-splash-line ca-splash-line--1">Every scam begins with hurry.</span>
          <span className="ca-splash-line ca-splash-line--2">Protection begins with pause.</span>
        </p>
      </div>

      <span className="ca-splash-cue">Click anywhere or press Esc</span>
    </div>
  );
}
