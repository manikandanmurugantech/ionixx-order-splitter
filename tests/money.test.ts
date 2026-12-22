import { describe, expect, it } from 'vitest';
import { allocateCents, toCents, truncateToDecimals } from '../src/domain/money';

describe('toCents', () => {
  it('converts dollars to integer cents without float drift', () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(100)).toBe(10000);
  });
});

describe('truncateToDecimals', () => {
  it('truncates rather than rounds up', () => {
    expect(truncateToDecimals(2 / 3, 3)).toBe(0.666);
  });

  it('handles exact values without floating point loss', () => {
    expect(truncateToDecimals(0.3, 1)).toBe(0.3);
    expect(truncateToDecimals(1.1, 1)).toBe(1.1);
  });

  it('supports larger decimal precision for future configuration', () => {
    expect(truncateToDecimals(1 / 3, 7)).toBe(0.3333333);
  });

  it('supports zero decimal places', () => {
    expect(truncateToDecimals(7.9, 0)).toBe(7);
  });
});

describe('allocateCents', () => {
  it('splits exactly by weight when divisible', () => {
    expect(allocateCents(10000, [60, 40])).toEqual([6000, 4000]);
  });

  it('always sums exactly to the total, even with awkward weights', () => {
    const parts = allocateCents(10000, [33.33, 33.33, 33.34]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(10000);
  });

  it('distributes leftover cents using the largest remainder', () => {
    // 100 cents split three ways: 33.33 each, one extra cent goes to the first index
    expect(allocateCents(100, [100 / 3, 100 / 3, 100 / 3])).toEqual([34, 33, 33]);
  });
});
