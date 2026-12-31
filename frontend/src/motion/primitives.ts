import type { Transition, Variants } from 'motion/react';

/**
 * Unified Motion Design System for Sift:
 * - Micro-interactions: 120–180ms
 * - Component transitions: 220–320ms
 * - Interface / mask reveals: 300–420ms
 * - Controlled elastic spring: firm damping, minimal overshoot
 */

export const DURATION_MICRO = 0.15;
export const DURATION_COMPONENT = 0.26;
export const DURATION_REVEAL = 0.36;

export const EASE_PRECISE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const CONTROLLED_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 36,
  mass: 0.9,
};

export const MASK_REVEAL_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    clipPath: 'inset(0 0 18% 0)',
    y: 8,
  },
  visible: (custom = 0) => ({
    opacity: 1,
    clipPath: 'inset(0 0 0% 0)',
    y: 0,
    transition: {
      duration: DURATION_REVEAL,
      delay: custom * 0.07,
      ease: EASE_PRECISE,
    },
  }),
};

export const EXPAND_PANEL_TRANSITION: Transition = {
  duration: DURATION_COMPONENT,
  ease: EASE_PRECISE,
};

export const ICON_MORPH_VARIANTS: Variants = {
  initial: { opacity: 0, scale: 0.82, filter: 'blur(3px)' },
  animate: {
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: DURATION_MICRO, ease: EASE_PRECISE },
  },
  exit: {
    opacity: 0,
    scale: 0.82,
    filter: 'blur(3px)',
    transition: { duration: 0.11, ease: EASE_PRECISE },
  },
};
