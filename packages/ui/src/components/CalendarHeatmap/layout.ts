import { dateObject, isDate } from '../Calendar/civil-date.js';
import type { CalendarHeatmapDay } from './types.js';

export function validateDays(days: readonly CalendarHeatmapDay[]): void {
  let previous: number | undefined;
  for (const day of days) {
    if (!isDate(day.date) || !Number.isSafeInteger(day.count) || day.count < 0) {
      throw new RangeError(
        'CalendarHeatmap requires valid civil dates and nonnegative integer counts.',
      );
    }
    const time = dateObject(day.date).getTime();
    if (previous !== undefined && time - previous !== 86_400_000) {
      throw new RangeError('CalendarHeatmap requires consecutive days in ascending order.');
    }
    previous = time;
  }
}

export function level(n: number, thresholds: readonly [number, number, number]): number {
  return n === 0 ? 0 : n < thresholds[0] ? 1 : n < thresholds[1] ? 2 : n < thresholds[2] ? 3 : 4;
}
export function legend(
  [second, third, fourth]: readonly [number, number, number],
  numbers: Intl.NumberFormat,
): string[] {
  const range = (start: number, end: number) =>
    start === end ? numbers.format(start) : numbers.format(start) + '–' + numbers.format(end);
  return [
    numbers.format(0),
    range(1, second - 1),
    range(second, third - 1),
    range(third, fourth - 1),
    numbers.format(fourth) + '+',
  ];
}

interface Week {
  band: number;
  col: number;
  length: number;
}
interface Month extends Week {
  label: string;
  date: string;
}
interface Layout {
  layout: Week[];
  columns: number;
  bands: number;
  monthLabels: Month[][];
}

export function calendarLayout(
  days: readonly CalendarHeatmapDay[],
  offset: number,
  weeks: number,
  width: number,
  formatMonth: (date: string) => string,
): Layout {
  // Balance complete weeks across bands. Keep the same buttons when a pane resizes.
  const available = Math.max(1, width - 32);
  const capacity = Math.max(1, Math.floor(available / 10));
  const bands = width ? Math.max(1, Math.ceil(weeks / capacity)) : 1;
  const layout = Array.from({ length: bands }, (_, band) => {
    const start = Math.floor((band * weeks) / bands);
    const length = Math.floor(((band + 1) * weeks) / bands) - start;
    return Array.from({ length }, (_, col) => ({ band, col, length }));
  }).flat();
  const columns = Math.max(1, Math.ceil(weeks / bands));
  const pitch = width ? Math.min(22, available / columns) : 22;
  const monthLabels = Array.from({ length: bands }, (): Month[] => []);
  days.forEach(({ date }, i) => {
    const week = Math.floor((i + offset) / 7);
    const cell = layout[week];
    if (!cell) {
      return;
    }
    const { col, band, length } = cell;
    const start = i === 0 || (col === 0 && (i + offset) % 7 === 0);
    if (!start && !date.endsWith('-01')) {
      return;
    }
    // Until the first measurement only one label is safe at any width.
    if (!width && monthLabels[band]?.length) {
      return;
    }
    // Skip a leading fragment when the next month needs the same space.
    const nextMonth = new Date(date);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1, 1);
    const remaining = (nextMonth.getTime() - Date.parse(date)) / 86400000;
    const span = Math.floor((((i + offset) % 7) + remaining) / 7);
    if (span * pitch < 32 && col + span < length && i + remaining < days.length) {
      return;
    }
    monthLabels[band]?.push({ ...cell, label: formatMonth(date), date });
  });
  return { layout, columns, bands, monthLabels };
}
