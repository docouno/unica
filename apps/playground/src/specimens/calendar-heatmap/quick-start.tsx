import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { useState } from 'react';
import { CalendarHeatmap } from '@docouno/unica/viz';

const days = Array.from({ length: 90 }, (_, i) => ({
  date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
  count: (i * 13) % 9,
}));

export function Activity() {
  const [date, select] = useState<string | null>(null);
  const current = days.find((day) => day.date === date);
  return (
    <CalendarHeatmap
      label="Daily changes"
      days={days}
      value={date}
      onValueChange={select}
      summary={current ? current.date + ' — ' + current.count : '90 days'}
    />
  );
}
