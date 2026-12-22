import { performance } from 'perf_hooks';

/**
 * Measures how long an operation takes in milliseconds.
 */
export async function timed<T>(
  label: string,
  fn: () => Promise<T> | T,
  log: (line: string) => void = console.log,
): Promise<T> {
  const start = performance.now();
  try {
    return await fn();
  } finally {
    const elapsed = (performance.now() - start).toFixed(2);
    log(`[timing] ${label} completed in ${elapsed} ms`);
  }
}
