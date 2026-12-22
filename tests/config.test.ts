import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';

describe('loadConfig', () => {
  it('uses defaults when no environment variables are set', () => {
    const config = loadConfig({});
    expect(config.shareDecimalPlaces).toBe(3);
    expect(config.defaultStockPrice).toBe(100);
  });

  it('reads share decimal places from the environment', () => {
    expect(loadConfig({ SHARE_DECIMAL_PLACES: '7' }).shareDecimalPlaces).toBe(7);
  });

  it('rejects an invalid share decimal setting', () => {
    expect(() => loadConfig({ SHARE_DECIMAL_PLACES: '2.5' })).toThrow();
    expect(() => loadConfig({ SHARE_DECIMAL_PLACES: '12' })).toThrow();
  });

  it('rejects a non-numeric value', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/must be a number/);
  });
});
