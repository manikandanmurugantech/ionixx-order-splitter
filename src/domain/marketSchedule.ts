import { DateTime } from 'luxon';

export interface MarketSchedule {
  timeZone: string;
  openHour: number;
  openMinute: number;
  closeHour: number;
  closeMinute: number;
}

/**
 * Returns the time orders should execute at.
 * - During a weekday market session, orders execute immediately.
 * - Otherwise, orders execute at the next market open (Monday to Friday).
 * Exchange holidays are not modelled; see ANSWERS for this assumption.
 */
export function nextExecutionTime(now: Date, schedule: MarketSchedule): Date {
  const local = DateTime.fromJSDate(now, { zone: schedule.timeZone });

  const open = local.set({
    hour: schedule.openHour,
    minute: schedule.openMinute,
    second: 0,
    millisecond: 0,
  });
  const close = local.set({
    hour: schedule.closeHour,
    minute: schedule.closeMinute,
    second: 0,
    millisecond: 0,
  });

  const isWeekday = local.weekday <= 5; // Luxon: 1 = Monday ... 7 = Sunday
  if (isWeekday && local >= open && local < close) {
    return now;
  }

  let candidate = local < open && isWeekday ? open : open.plus({ days: 1 });
  while (candidate.weekday > 5) {
    candidate = candidate.plus({ days: 1 });
  }
  return candidate.toJSDate();
}
