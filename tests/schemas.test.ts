import { describe, expect, it } from 'vitest';
import { createOrderSchema } from '../src/services/schemas';

const valid = {
  side: 'BUY',
  amount: 100,
  portfolio: {
    holdings: [
      { symbol: 'aapl', weight: 60 },
      { symbol: 'TSLA', weight: 40 },
    ],
  },
};

describe('createOrderSchema', () => {
  it('accepts a valid request and normalises symbols to upper case', () => {
    const result = createOrderSchema.parse(valid);
    expect(result.portfolio.holdings[0].symbol).toBe('AAPL');
  });

  it('rejects weights that do not sum to 100', () => {
    const result = createOrderSchema.safeParse({
      ...valid,
      portfolio: { holdings: [{ symbol: 'AAPL', weight: 60 }] },
    });
    expect(result.success).toBe(false);
  });

  it('rejects duplicate symbols', () => {
    const result = createOrderSchema.safeParse({
      ...valid,
      portfolio: {
        holdings: [
          { symbol: 'AAPL', weight: 50 },
          { symbol: 'aapl', weight: 50 },
        ],
      },
    });
    expect(result.success).toBe(false);
  });

  it('rejects an unknown side', () => {
    expect(createOrderSchema.safeParse({ ...valid, side: 'HOLD' }).success).toBe(false);
  });

  it('rejects zero or negative amounts', () => {
    expect(createOrderSchema.safeParse({ ...valid, amount: 0 }).success).toBe(false);
    expect(createOrderSchema.safeParse({ ...valid, amount: -5 }).success).toBe(false);
  });

  it('rejects amounts with more than two decimal places', () => {
    expect(createOrderSchema.safeParse({ ...valid, amount: 10.123 }).success).toBe(false);
  });

  it('rejects empty portfolios and non-positive prices', () => {
    expect(
      createOrderSchema.safeParse({ ...valid, portfolio: { holdings: [] } }).success,
    ).toBe(false);
    expect(
      createOrderSchema.safeParse({
        ...valid,
        portfolio: { holdings: [{ symbol: 'AAPL', weight: 100, price: 0 }] },
      }).success,
    ).toBe(false);
  });

  it('rejects malformed ticker symbols', () => {
    expect(
      createOrderSchema.safeParse({
        ...valid,
        portfolio: { holdings: [{ symbol: '$$$', weight: 100 }] },
      }).success,
    ).toBe(false);
  });
});
