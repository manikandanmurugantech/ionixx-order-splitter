export interface AppConfig {
  port: number;
  /** Decimal places allowed for share quantities. Configurable per environment. */
  shareDecimalPlaces: number;
  /** Price used for any stock whose price the partner does not supply. */
  defaultStockPrice: number;
  /** Market session in the exchange's time zone (NYSE/NASDAQ defaults). */
  marketTimeZone: string;
  marketOpenHour: number;
  marketOpenMinute: number;
  marketCloseHour: number;
  marketCloseMinute: number;
}

function readNumber(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`Environment variable ${name} must be a number, got "${raw}"`);
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const shareDecimalPlaces = readNumber(env, 'SHARE_DECIMAL_PLACES', 3);
  if (!Number.isInteger(shareDecimalPlaces) || shareDecimalPlaces < 0 || shareDecimalPlaces > 8) {
    throw new Error('SHARE_DECIMAL_PLACES must be an integer between 0 and 8');
  }
  const defaultStockPrice = readNumber(env, 'DEFAULT_STOCK_PRICE', 100);
  if (defaultStockPrice <= 0) {
    throw new Error('DEFAULT_STOCK_PRICE must be greater than 0');
  }
  return {
    port: readNumber(env, 'PORT', 3000),
    shareDecimalPlaces,
    defaultStockPrice,
    marketTimeZone: env.MARKET_TIME_ZONE || 'America/New_York',
    marketOpenHour: 9,
    marketOpenMinute: 30,
    marketCloseHour: 16,
    marketCloseMinute: 0,
  };
}
