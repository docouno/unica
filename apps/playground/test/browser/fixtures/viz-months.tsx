import { CalendarHeatmap } from '@docouno/unica/viz';
import '@docouno/unica/viz.css';

function period(month: number, day: number, length: number) {
  return Array.from({ length }, (_, index) => ({
    date: new Date(Date.UTC(2026, month - 1, day + index)).toISOString().slice(0, 10),
    count: index % 4,
  }));
}

export default function CalendarMonths() {
  return (
    <div style={{ inlineSize: 272 }}>
      <CalendarHeatmap
        label="Activity"
        days={period(8, 1, 33)}
        locale="vi-VN"
        summary={<i>Activity summary</i>}
      />
      <CalendarHeatmap label="Four weeks" days={period(8, 10, 24)} locale="vi-VN" />
      <CalendarHeatmap label="Fifteen weeks" days={period(6, 1, 99)} locale="vi-VN" />
      <CalendarHeatmap label="Two weeks" days={period(8, 24, 10)} locale="vi-VN" />
      <CalendarHeatmap
        label="Five months"
        days={period(6, 1, 153)}
        locale="vi-VN"
        style={{ inlineSize: 286 }}
      />
      <CalendarHeatmap
        label="Crowded year"
        days={period(1, 1, 365).map((day) => ({ ...day, description: day.date }))}
        locale="vi-VN"
        formatMonth={(date) => 'Month ' + date.slice(5, 7)}
        style={{ inlineSize: 562 }}
      />
    </div>
  );
}
