const dayMs = 86400000;
const dayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
export function dayLabel(iso: string) {
  return dayFormat.format(new Date(iso));
}

export interface Day {
  date: string;
  count: number;
}
export function activityDays(length: number, pattern = 'regular'): Day[] {
  return Array.from({ length }, (_, i) => {
    const n = length - i - 1;
    const date = new Date(Date.UTC(2026, 11, 14) - n * dayMs);
    const seed = Math.abs(Math.sin((n + 31) * 441.27) * 3117) % 1;
    const weekend = date.getUTCDay() % 6 === 0;
    const count =
      n === 0
        ? 5
        : n === 1
          ? 0
          : seed < (weekend ? 0.8 : 0.29)
            ? 0
            : 1 + Math.floor(9 * ((seed - 0.29) / 0.71) ** 2);
    return {
      date: date.toISOString().slice(0, 10),
      count: pattern === 'empty' ? 0 : pattern === 'spike' && n === 4 ? 300 : count,
    };
  });
}
