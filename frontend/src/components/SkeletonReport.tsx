import { Stack } from './ui';
import { PendulumWaveLoader } from './PendulumWaveLoader';

export function SkeletonReport() {
  return (
    <Stack gap={4} aria-label="Analyzing submission" aria-busy="true" className="ca-pendulum-report-wait">
      <PendulumWaveLoader label="Analyzing structure and patterns" />
    </Stack>
  );
}
