import { motion, useReducedMotion } from 'motion/react';

export function AnimatedHeadline({
  id,
  lines,
  className,
}: {
  id?: string;
  lines: string[];
  className?: string;
}) {
  const reduced = useReducedMotion();
  const lastIndex = lines.length - 1;

  return (
    <motion.h1
      id={id}
      className={className}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
    >
      {lines.map((line, idx) => (
        <span key={idx} className="ca-headline-line">
          {line}
          {idx === lastIndex ? <span className="ca-crimson-dot" aria-hidden="true">.</span> : null}
        </span>
      ))}
    </motion.h1>
  );
}
