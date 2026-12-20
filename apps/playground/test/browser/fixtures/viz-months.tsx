import { CalendarHeatmap } from '@docouno/unica/viz';
import '@docouno/unica/viz.css';

const days = Array.from({ length: 33 }, (_, index) => ({
  date: new Date(Date.UTC(2026, 7, index + 1)).toISOString().slice(0, 10),
  count: index % 4,
}));

export default function CalendarMonths() {
  return (
    <CalendarHeatmap
      label="Activity"
      days={days}
      locale="vi-VN"
      summary={<i>Activity summary</i>}
    />
  );
}
