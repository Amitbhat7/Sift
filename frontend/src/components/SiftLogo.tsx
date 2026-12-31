import type { ComponentProps } from 'react';
import { cn } from './ui';

export const SIFT_EMBLEM_PATH =
  'M 26.2 72.3 C 22.2 66.2 21.0 56.5 21.8 47.0 C 23.0 37.5 29.0 33.4 39.2 31.8 C 48.8 30.2 55.4 25.0 63.0 22.3 C 70.6 19.6 77.8 23.2 79.6 32.8 C 81.4 43.2 80.6 56.2 76.4 65.2 C 71.8 74.4 61.5 78.2 48.2 78.3 C 38.2 78.4 31.6 77.0 27.8 74.6 C 32.0 69.8 38.6 64.4 46.2 60.4 C 52.8 57.0 58.6 55.4 60.2 50.4 C 61.4 46.4 58.6 43.2 54.4 43.6 C 49.4 44.2 46.2 49.6 42.6 55.4 C 38.4 61.8 31.8 66.8 26.2 72.3 Z';

export function SiftLogo({
  className,
  ...props
}: ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="16 16 68 68"
      fill="none"
      className={cn('ca-sift-icon', className)}
      aria-hidden="true"
      {...props}
    >
      <path className="ca-sift-emblem-fill" d={SIFT_EMBLEM_PATH} />
    </svg>
  );
}

export function SiftLockup({
  size = 'sm',
  className,
}: {
  size?: 'sm' | 'md' | 'hero' | 'stage';
  className?: string;
}) {
  return (
    <span className={cn('ca-sift-lockup', `ca-sift-lockup--${size}`, className)}>
      <SiftLogo className="ca-sift-lockup-icon" />
      <span className="ca-sift-wordmark">Sift</span>
    </span>
  );
}
