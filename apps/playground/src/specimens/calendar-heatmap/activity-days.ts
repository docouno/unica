const dayMs = 86400000;
const dayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
export function dayLabel(iso: string) {
  return dayFormat.format(new Date(iso));
}

export interface Day {
  date: string;
  count: number;
}
const year: Day[] = Array.from({ length: 365 }, (_, i) => {
  const n = 364 - i;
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
  return { date: date.toISOString().slice(0, 10), count };
});

export function activityDays(length: number, pattern = 'regular'): Day[] {
  const days = year.slice(-length);
  if (pattern === 'empty') {
    return days.map(({ date }) => ({ date, count: 0 }));
  }
  if (pattern === 'spike') {
    const peak = days.at(-5);
    if (peak) {
      days[days.length - 5] = { date: peak.date, count: 300 };
    }
  }
  return days;
}
