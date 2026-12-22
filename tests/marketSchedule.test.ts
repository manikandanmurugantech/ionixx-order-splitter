import { describe, expect, it } from 'vitest';
import { nextExecutionTime, MarketSchedule } from '../src/domain/marketSchedule';

const schedule: MarketSchedule = {
  timeZone: 'America/New_York',
  openHour: 9,
  openMinute: 30,
  closeHour: 16,
  closeMinute: 0,
};

// December is Eastern Standard Time (UTC-5), so 09:30 ET is 14:30 UTC.
const at = (iso: string) => new Date(iso);

describe('nextExecutionTime', () => {
  it('executes immediately during a weekday session', () => {
    const now = at('2026-12-21T15:00:00Z'); // Monday 10:00 ET
    expect(nextExecutionTime(now, schedule).toISOString()).toBe(now.toISOString());
  });

  it('waits for the open on a weekday before the session starts', () => {
    const now = at('2026-12-21T13:00:00Z'); // Monday 08:00 ET
    expect(nextExecutionTime(now, schedule).toISOString()).toBe('2026-12-21T14:30:00.000Z');
  });

  it('moves to the next day after the close on a weekday', () => {
    const now = at('2026-12-21T21:00:00Z'); // Monday 16:00 ET, session closed
    expect(nextExecutionTime(now, schedule).toISOString()).toBe('2026-12-22T14:30:00.000Z');
  });

  it('skips the weekend on a Friday evening', () => {
    const now = at('2026-12-18T22:00:00Z'); // Friday 17:00 ET
    expect(nextExecutionTime(now, schedule).toISOString()).toBe('2026-12-21T14:30:00.000Z');
  });

  it('moves a Saturday request to Monday open', () => {
    const now = at('2026-12-19T12:00:00Z'); // Saturday
    expect(nextExecutionTime(now, schedule).toISOString()).toBe('2026-12-21T14:30:00.000Z');
  });

  it('moves a Sunday request to Monday open', () => {
    const now = at('2026-12-20T12:00:00Z'); // Sunday
    expect(nextExecutionTime(now, schedule).toISOString()).toBe('2026-12-21T14:30:00.000Z');
  });
});
