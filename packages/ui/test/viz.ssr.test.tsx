// @vitest-environment node

import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { AllocationBar, CalendarHeatmap, Meter } from '../src/viz.js';

it('renders stable readings and an initial calendar without browser measurements', () => {
  const markup = renderToString(
    <>
      <AllocationBar
        items={[{ id: 'files', label: 'Files', series: 1, value: 30 }]}
        label="Usage"
        max={100}
      />
      <CalendarHeatmap label="Builds" days={[{ date: '0001-01-01', count: 0 }]} />
      <Meter label="Bandwidth" value={2} max={3} />
    </>,
  );
  expect(markup).toContain('70 available');
  expect(markup).toContain('role="grid"');
  expect(markup).toContain('January 1, 1 — No changes');
  expect(markup.match(/tabindex="0"/gi)).toHaveLength(1);
  expect(markup).toContain('aria-valuetext="2 of 3"');
});

it('reserves one month guide until the grid can measure the space between labels', () => {
  const days = Array.from({ length: 60 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
    count: i,
  }));
  const markup = renderToString(<CalendarHeatmap label="Builds" days={days} locale="vi-VN" />);
  expect(markup.match(/class="unica-calendar-heatmap-month"/g)).toHaveLength(1);
  expect(markup.match(/aria-pressed=/g)).toHaveLength(days.length);
});

it('keeps the name, focus target and owned content intact through untyped spreads', () => {
  const spread: object = {
    role: 'button',
    tabIndex: 0,
    contentEditable: true,
    'aria-labelledby': 'other',
    'aria-valuetext': '10 MB',
    dangerouslySetInnerHTML: { __html: 'unrelated' },
  };
  const markup = renderToString(
    <>
      <AllocationBar {...spread} label="Usage" items={[]} max={10} />
      <CalendarHeatmap {...spread} label="Week" days={[]} />
      <Meter {...spread} label="Disk" value={null} max={10} />
    </>,
  );
  expect(markup).not.toMatch(
    /tabindex|aria-labelledby|aria-valuetext|contenteditable|unrelated|role="button"/i,
  );
  expect(markup).toContain('Disk, unavailable');
});
