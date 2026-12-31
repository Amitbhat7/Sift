import type { ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';

/**
 * Applies restrained cursor tilt and subtle elastic press compression ONLY to selected
 * non-critical showcase cards. Keeps typography clear and critical scan warnings rigid.
 */
export function ElasticShowcaseCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);

  const rotateY = useSpring(useTransform(px, [-1, 1], [-2.5, 2.5]), {
    stiffness: 340,
    damping: 32,
  });
  const rotateX = useSpring(useTransform(py, [-1, 1], [2.5, -2.5]), {
    stiffness: 340,
    damping: 32,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    px.set(((e.clientX - rect.left) / rect.width) * 2 - 1);
    py.set(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  const handlePointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={`ca-elastic-card ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
      }}
      whileTap={{ scale: 0.988 }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    >
      {children}
    </motion.div>
  );
}
