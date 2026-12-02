import {
  LAST_MONTH,
  addDays,
  clamp,
  dateInMonth,
  isDate,
  monthEnd,
  monthIndex,
  monthStart,
  weekday,
} from './civil-date.js';
import type { CalendarDate } from './types.js';
import type { DateRules } from './date-model.js';
import { warnOnce } from '../../core/devWarning.js';

export function initialMonth(value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (/^\d{4}-\d{2}$/.test(value) && isDate(`${value}-01`)) {
    return monthIndex(value);
  }
  warnOnce('calendar-default-month', 'Ignore invalid defaultMonth. Use YYYY-MM.');
  return undefined;
}

export function visibleMonthCount(numberOfMonths: number | undefined): number {
  return numberOfMonths !== undefined && Number.isFinite(numberOfMonths)
    ? clamp(Math.trunc(numberOfMonths), 1, 12)
    : 1;
}

export interface CalendarWindow {
  readonly lower: number;
  readonly upper: number;
  readonly first: number;
  readonly last: number;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export function calendarWindow(
  month: number,
  count: number,
  yearLayout: boolean,
  rules: DateRules,
): CalendarWindow {
  const minMonth = monthIndex(rules.min);
  const maxMonth = monthIndex(rules.max);
  let lower = minMonth;
  let upper = Math.min(Math.max(minMonth, maxMonth - count + 1), LAST_MONTH - count + 1);
  if (yearLayout) {
    lower = minMonth - (minMonth % 12);
    upper = maxMonth - (maxMonth % 12);
    month -= month % 12;
  }
  lower = Math.min(lower, upper);
  const first = clamp(month, lower, upper);
  const last = first + count - 1;
  return { lower, upper, first, last, from: monthStart(first), to: monthEnd(last) };
}

export interface CalendarMonth {
  readonly start: CalendarDate;
  readonly end: CalendarDate;
  readonly days: readonly CalendarDate[];
  readonly index: number;
}

export function calendarMonths(first: number, last: number): CalendarMonth[] {
  return Array.from({ length: last - first + 1 }, (_, offset) => {
    const index = first + offset;
    const start = monthStart(index);
    const end = monthEnd(index);
    const days = Array.from({ length: Number(end.slice(8)) }, (_, index) => addDays(start, index));
    return { index, start, end, days };
  });
}

export function nearestAvailable(
  days: readonly CalendarDate[],
  preferred: CalendarDate,
  rules: DateRules,
): CalendarDate | undefined {
  const index = days.indexOf(preferred);
  if (index === -1) {
    return days.find((day) => rules.dayIssue(day) === null);
  }
  for (let distance = 0; distance < days.length; distance++) {
    const earlier = days[index - distance];
    const later = days[index + distance];
    if (earlier && rules.dayIssue(earlier) === null) {
      return earlier;
    }
    if (later && rules.dayIssue(later) === null) {
      return later;
    }
  }
  return undefined;
}

export function dayFromKey(
  day: CalendarDate,
  key: string,
  shift: boolean,
  rtl: boolean,
  weekStart: number,
): CalendarDate | undefined {
  switch (key) {
    case 'ArrowLeft':
      return addDays(day, rtl ? 1 : -1);
    case 'ArrowRight':
      return addDays(day, rtl ? -1 : 1);
    case 'ArrowUp':
      return addDays(day, -7);
    case 'ArrowDown':
      return addDays(day, 7);
    case 'Home':
      return addDays(day, -((weekday(day) - weekStart + 7) % 7));
    case 'End':
      return addDays(day, 6 - ((weekday(day) - weekStart + 7) % 7));
    case 'PageUp':
      return dateInMonth(day, monthIndex(day) - (shift ? 12 : 1));
    case 'PageDown':
      return dateInMonth(day, monthIndex(day) + (shift ? 12 : 1));
    default:
      return undefined;
  }
}
