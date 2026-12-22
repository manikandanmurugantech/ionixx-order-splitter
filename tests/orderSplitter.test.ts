import { describe, expect, it } from 'vitest';
import { splitOrder } from '../src/domain/orderSplitter';

const options = { shareDecimalPlaces: 3, defaultStockPrice: 100 };

describe('splitOrder', () => {
  it('matches the challenge example: USD 100 across AAPL 60% and TSLA 40%', () => {
    const lines = splitOrder(
      [
        { symbol: 'AAPL', weight: 60 },
        { symbol: 'TSLA', weight: 40 },
      ],
      100,
      options,
    );

    expect(lines).toEqual([
      { symbol: 'AAPL', weight: 60, amount: 60, price: 100, priceSource: 'default', quantity: 0.6 },
      { symbol: 'TSLA', weight: 40, amount: 40, price: 100, priceSource: 'default', quantity: 0.4 },
    ]);
  });

  it('gives partner-supplied prices priority over the default price', () => {
    const [line] = splitOrder([{ symbol: 'AAPL', weight: 100, price: 50 }], 100, options);
    expect(line.price).toBe(50);
    expect(line.priceSource).toBe('partner');
    expect(line.quantity).toBe(2);
  });

  it('respects the configured share decimal places', () => {
    const holdings = [{ symbol: 'AAPL', weight: 100 }];
    const three = splitOrder(holdings, 10, { ...options, shareDecimalPlaces: 3 });
    const seven = splitOrder(holdings, 10, { ...options, shareDecimalPlaces: 7 });
    expect(three[0].quantity).toBe(0.1);
    expect(seven[0].quantity).toBe(0.1);

    const thirds = splitOrder([{ symbol: 'X', weight: 100, price: 3 }], 1, {
      ...options,
      shareDecimalPlaces: 7,
    });
    expect(thirds[0].quantity).toBe(0.3333333);
  });

  it('allocates amounts that always sum to the total', () => {
    const lines = splitOrder(
      [
        { symbol: 'A', weight: 33.33 },
        { symbol: 'B', weight: 33.33 },
        { symbol: 'C', weight: 33.34 },
      ],
      100,
      options,
    );
    const total = lines.reduce((sum, l) => sum + l.amount, 0);
    expect(Math.round(total * 100)).toBe(10000);
  });

  it('works for SELL-sized amounts with fractional cents in the input', () => {
    const lines = splitOrder([{ symbol: 'AAPL', weight: 100 }], 99.99, options);
    expect(lines[0].amount).toBe(99.99);
    expect(lines[0].quantity).toBe(0.999);
  });
});
