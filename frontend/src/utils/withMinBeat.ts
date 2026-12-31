/**
 * Ensures fast local actions pause briefly so the PendulumWaveLoader
 * renders a composed minimum beat rather than snapping abruptly.
 * Automatically resolves with 0ms added delay under prefers-reduced-motion.
 */
export async function withMinBeat<T>(promise: Promise<T>, minMs = 260): Promise<T> {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (reduced || minMs <= 0) {
    return promise;
  }

  const [result] = await Promise.all([
    promise,
    new Promise<void>((resolve) => window.setTimeout(resolve, minMs)),
  ]);
  return result;
}
