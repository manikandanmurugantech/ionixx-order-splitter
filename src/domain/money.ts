/**
 * Money is handled in integer cents to avoid floating point drift.
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Truncates (floors) a value to the given number of decimal places.
 * Truncation is used so the computed quantity never exceeds the amount that can be funded.
 */
export function truncateToDecimals(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  // Small epsilon guards against values like 0.29999999999 when they should be 0.3.
  return Math.floor(value * factor + 1e-9) / factor;
}

/**
 * Splits a total in cents across weights using the largest remainder method.
 * The resulting parts always sum exactly to the total.
 */
export function allocateCents(totalCents: number, weights: number[]): number[] {
  const raw = weights.map((w) => (totalCents * w) / 100);
  const floors = raw.map((r) => Math.floor(r));
  let remainder = totalCents - floors.reduce((sum, v) => sum + v, 0);

  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  const result = [...floors];
  for (const { index } of order) {
    if (remainder <= 0) break;
    result[index] += 1;
    remainder -= 1;
  }
  return result;
}
