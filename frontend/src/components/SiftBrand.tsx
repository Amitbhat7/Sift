import type { ComponentProps } from 'react';
import { cn } from './ui';

const INK_PATH = 'M8 16H41L13 51V41H8V16Z';
const ACCENT_PATH = 'M52 9V20H56V46H49V55L41 46H22L52 9Z';

export function SiftIcon({
  animated = false,
  className,
  ...props
}: ComponentProps<'svg'> & { animated?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={cn('ca-sift-icon', animated && 'ca-sift-icon--animated', className)}
      aria-hidden="true"
      {...props}
    >
      <g className="ca-sift-group ca-sift-group--ink">
        <path className="ca-sift-half ca-sift-half--ink" d={INK_PATH} />
        {animated ? (
          <path
            pathLength={100}
            className="ca-sift-stroke ca-sift-stroke--ink"
            d={INK_PATH}
          />
        ) : null}
      </g>
      <g className="ca-sift-group ca-sift-group--accent">
        <path className="ca-sift-half ca-sift-half--accent" d={ACCENT_PATH} />
        {animated ? (
          <path
            pathLength={100}
            className="ca-sift-stroke ca-sift-stroke--accent"
            d={ACCENT_PATH}
          />
        ) : null}
      </g>
    </svg>
  );
}

export function SiftLockup({
  size = 'sm',
  animated = false,
  className,
}: {
  size?: 'sm' | 'md' | 'hero' | 'stage';
  animated?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('ca-sift-lockup', `ca-sift-lockup--${size}`, animated && 'ca-sift-lockup--animated', className)}>
      <SiftIcon animated={animated} className="ca-sift-lockup-icon" />
      <span className="ca-sift-wordmark">Sift</span>
    </span>
  );
}
