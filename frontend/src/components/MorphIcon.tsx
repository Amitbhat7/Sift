import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ICON_MORPH_VARIANTS } from '../motion/primitives';

/**
 * Transitions smoothly between icon states (copy -> check, search -> active, etc.)
 * using 150ms opacity, subtle blur, and scale interpolation.
 */
export function MorphIcon({
  stateKey,
  children,
}: {
  stateKey: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className="ca-morph-icon-slot">{children}</span>;
  }

  return (
    <span className="ca-morph-icon-slot">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={stateKey}
          className="ca-morph-icon-inner"
          variants={ICON_MORPH_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
