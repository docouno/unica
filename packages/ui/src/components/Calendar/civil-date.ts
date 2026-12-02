import { warnOnce } from '../../core/devWarning.js';
import type { CalendarDate, DateRange } from './types.js';

export const FIRST_DATE = '0001-01-01';
export const LAST_DATE = '9999-12-31';
export const LAST_MONTH: number = 9999 * 12 - 1;
const DAY_MS = 86_400_000;

export function dateObject(date: CalendarDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function isDate(value: unknown): value is `${number}-${number}-${number}` {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < FIRST_DATE) {
    return false;
  }
  const date = dateObject(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function dateParts(year: number, month: number, day: number): CalendarDate {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function localToday(now: Date): CalendarDate {
  return dateParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function clamp(number: number, min: number, max: number): number {
  return Math.min(Math.max(number, min), max);
}

export function monthIndex(date: string): number {
  return (Number(date.slice(0, 4)) - 1) * 12 + Number(date.slice(5, 7)) - 1;
}

export function monthStart(index: number): CalendarDate {
  return dateParts(Math.floor(index / 12) + 1, (index % 12) + 1, 1);
}

export function monthEnd(index: number): CalendarDate {
  return index === LAST_MONTH ? LAST_DATE : addDays(monthStart(index + 1), -1);
}

export function addDays(date: CalendarDate, count: number): CalendarDate {
  const target = dateObject(date).getTime() + count * DAY_MS;
  const time = clamp(target, dateObject(FIRST_DATE).getTime(), dateObject(LAST_DATE).getTime());
  return new Date(time).toISOString().slice(0, 10);
}

export function dateInMonth(date: CalendarDate, target: number): CalendarDate {
  const index = clamp(target, 0, LAST_MONTH);
  const day = Math.min(Number(date.slice(8)), Number(monthEnd(index).slice(8)));
  return `${monthStart(index).slice(0, 8)}${String(day).padStart(2, '0')}`;
}

export function weekday(date: CalendarDate): number {
  return dateObject(date).getUTCDay();
}

export function rangeDays([from, to]: DateRange): number {
  return (dateObject(to).getTime() - dateObject(from).getTime()) / DAY_MS + 1;
}

export function orderedRange(a: CalendarDate, b: CalendarDate): DateRange {
  return a <= b ? [a, b] : [b, a];
}

export type DateAnswer = CalendarDate | DateRange | null;
export type DateMode = 'single' | 'range';

export function normalizeAnswer(value: unknown, mode: DateMode): DateAnswer | undefined {
  if (value === null || value === undefined) {
    return value;
  }
  if (mode === 'single' && isDate(value)) {
    return value;
  }
  if (
    mode === 'range' &&
    Array.isArray(value) &&
    value.length === 2 &&
    isDate(value[0]) &&
    isDate(value[1]) &&
    value[0] <= value[1]
  ) {
    return [value[0], value[1]];
  }
  warnOnce(`calendar-value-${mode}`, 'Pass a valid ISO date or ordered ISO date range, or null.');
  return null;
}

export function answerKey(value: DateAnswer): string {
  return typeof value === 'string' ? value : (value?.join('/') ?? '');
}

export function equalAnswer(a: DateAnswer, b: DateAnswer): boolean {
  return a === b || answerKey(a) === answerKey(b);
}

export function firstDate(value: DateAnswer): CalendarDate | undefined {
  return typeof value === 'string' ? value : value?.[0];
}

export function optionalDate(value: unknown, name: string): CalendarDate | undefined {
  if (value === undefined || isDate(value)) {
    return value;
  }
  warnOnce(`calendar-${name}`, `Ignore invalid ${name}. Use a Gregorian ISO date.`);
  return undefined;
}
