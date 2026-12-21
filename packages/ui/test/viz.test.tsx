import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { UnicaProvider } from '../src/index.js';
import { AllocationBar, CalendarHeatmap, Meter, type AllocationItem } from '../src/viz.js';

afterEach(cleanup);

const items: AllocationItem[] = [
  { id: 'zero', value: 0, label: 'Empty', series: 1 },
  { id: 'data', value: 75, label: 'Data', series: 2, excluded: 30 },
  { id: 'media', value: 50, label: 'Media', series: 4 },
];
const budget = { label: 'Budget', items, max: 100 };
const days = [
  { date: '2024-02-28', count: 0 },
  { date: '2024-02-29', count: 1 },
  { date: '2024-03-01', count: 8, description: 'March 1, eight builds' },
];

it('distinguishes an empty measurement, missing range, excess and an excluded request', () => {
  const ref = createRef<HTMLSpanElement>();
  const { rerender } = render(<Meter ref={ref} label="Usage" value={0} max={10} />);
  const meter = screen.getByRole('meter', { name: 'Usage' });
  expect(ref.current).toBe(meter);
  expect(meter.getAttribute('aria-valuenow')).toBe('0');
  expect(meter.querySelector<HTMLElement>('.unica-meter-track > span')?.style.inlineSize).toBe(
    '0%',
  );
  rerender(<Meter label="Usage" value={11} max={10} unit="GB" />);
  expect(meter.getAttribute('aria-valuenow')).toBe('10');
  expect(meter.getAttribute('aria-valuetext')).toBe('11 GB of 10 GB Over limit');
  rerender(<Meter label="Usage" value={11} max={10} excluded statusInRow />);
  expect(meter.getAttribute('aria-valuetext')).toBe('11 of 10 Excluded');
  expect(meter.textContent).toBe('11');
  for (const [value, max] of [
    [null, 10],
    [NaN, 10],
    [-1, 10],
    [0, 0],
    [1, Infinity],
  ] as const) {
    rerender(<Meter label="Usage" value={value} max={max} />);
    expect(screen.queryByRole('meter')).toBeNull();
    expect(screen.getByRole('img', { name: 'Usage, unavailable' }).textContent).toBe('—');
    expect(meter.hasAttribute('aria-valuenow')).toBe(false);
  }
});

it('shares the provider locale, accepts local copy and honors explicit reading overrides', () => {
  render(
    <UnicaProvider locale="de-DE">
      <Meter label="Disk" value={1000.5} max={2000} messages={{ of: 'von' }} />
      <Meter label="Audio" value={11} max={10} caption="Eleven" valueText="Quota exceeded" />
      <AllocationBar
        {...budget}
        max={2000}
        messages={{ available: (n) => n + ' frei', excluded: (n) => n + ' extra' }}
      />
    </UnicaProvider>,
  );
  expect(screen.getByRole('meter', { name: 'Disk' }).getAttribute('aria-valuetext')).toBe(
    '1.000,5 von 2.000',
  );
  expect(screen.getByRole('meter', { name: 'Audio' }).getAttribute('aria-valuetext')).toBe(
    'Quota exceeded',
  );
  expect(screen.getByText('Eleven')).toBeTruthy();
  expect(screen.getByText('1.875 frei')).toBeTruthy();
  expect(screen.getAllByText('30 extra')).toHaveLength(2);
});

it('renders a passive distribution with no synthetic zero segment or unaccounted excess', () => {
  const ref = createRef<HTMLDivElement>();
  render(
    <AllocationBar
      {...budget}
      ref={ref}
      className="distribution"
      formatValue={(n, item) => item.id + ' ' + n}
    />,
  );
  expect(ref.current?.classList.contains('distribution')).toBe(true);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  expect(screen.getByText('zero 0')).toBeTruthy();
  expect(screen.getByText('25 over limit')).toBeTruthy();
  expect(screen.getAllByText('30 excluded')).toHaveLength(2);
  const widths = Array.from(
    ref.current?.querySelectorAll<HTMLElement>('.unica-allocation-bar-scale > span') ?? [],
    (node) => node.style.inlineSize,
  );
  expect(widths).toEqual(['60%', '40%', '20%']);
});

it('normalizes keys and respects a controlled filter that declines a change', () => {
  const change = vi.fn();
  const { rerender } = render(
    <AllocationBar
      {...budget}
      selectionMode="multiple"
      value={['missing', 'data', 'data']}
      onValueChange={change}
    />,
  );
  const empty = screen.getByRole('button', { name: /Empty/ });
  const data = screen.getByRole('button', { name: /Data/ });
  fireEvent.click(empty);
  expect(change).toHaveBeenLastCalledWith(['data', 'zero']);
  expect(empty.getAttribute('aria-pressed')).toBe('false');
  expect(data.getAttribute('aria-pressed')).toBe('true');
  rerender(
    <AllocationBar
      {...budget}
      selectionMode="single"
      value={['data', 'zero']}
      onValueChange={change}
    />,
  );
  fireEvent.click(empty);
  expect(change).toHaveBeenLastCalledWith(['zero']);
  fireEvent.click(data);
  expect(change).toHaveBeenLastCalledWith([]);
});

it('keeps filter state outside native form submission and reset', () => {
  const change = vi.fn();
  const submit = vi.fn();
  const { container } = render(
    <form onSubmit={submit}>
      <AllocationBar
        {...budget}
        selectionMode="multiple"
        defaultValue={['zero']}
        onValueChange={change}
      />
      <CalendarHeatmap label="Builds" days={days} />
    </form>,
  );
  fireEvent.click(screen.getByRole('button', { name: /Media/ }));
  expect(change).toHaveBeenLastCalledWith(['zero', 'media']);
  const day = screen.getByRole('button', { name: /February 28/ });
  fireEvent.click(day);
  const form = container.querySelector('form')!;
  expect([...new FormData(form)]).toEqual([]);
  form.reset();
  expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(3);
  fireEvent.click(day);
  expect(day.getAttribute('aria-pressed')).toBe('false');
  expect(submit).not.toHaveBeenCalled();
});

it('keeps missing calendar cells inert and reports ISO dates across a leap day', () => {
  const ref = createRef<HTMLDivElement>();
  const change = vi.fn();
  const { rerender } = render(
    <CalendarHeatmap
      ref={ref}
      label="Builds"
      days={days}
      value="2024-02-29"
      onValueChange={change}
      weekdays={['M', 'T', 'W', 'T', 'F', 'S', 'S']}
      thresholds={[2, 3, 4]}
    />,
  );
  expect(ref.current?.querySelectorAll('[aria-disabled=true]')).toHaveLength(4);
  expect(screen.getByText('4+')).toBeTruthy();
  const leap = screen.getByRole('button', { name: 'February 29, 2024 — 1 change' });
  expect(leap.tabIndex).toBe(0);
  fireEvent.click(leap);
  expect(change).toHaveBeenLastCalledWith(null);
  fireEvent.click(screen.getByRole('button', { name: 'March 1, eight builds' }));
  expect(change).toHaveBeenLastCalledWith('2024-03-01');
  expect(leap.getAttribute('aria-pressed')).toBe('true');
  rerender(<CalendarHeatmap label="Builds" days={[]} value={null} emptyMessage="No readings" />);
  expect(screen.queryByRole('grid')).toBeNull();
  expect(screen.getByText('No readings')).toBeTruthy();
});

it('rejects invalid scales, ambiguous categories and gaps instead of shifting the data', () => {
  expect(() => render(<AllocationBar {...budget} max={0} />)).toThrow(RangeError);
  expect(() => render(<AllocationBar {...budget} items={items.concat(items)} />)).toThrow(
    TypeError,
  );
  const sparse = [...items];
  Reflect.deleteProperty(sparse, '0');
  expect(() => render(<AllocationBar {...budget} items={sparse} />)).toThrow(TypeError);
  expect(() =>
    render(<AllocationBar {...budget} items={[{ ...items[0]!, value: NaN }]} />),
  ).toThrow(RangeError);
  expect(() => render(<CalendarHeatmap label="Days" days={days} thresholds={[2, 2, 5]} />)).toThrow(
    RangeError,
  );
  for (const period of [
    [days[0]!, days[2]!],
    [{ date: '2025-02-29', count: 1 }],
    [{ date: '2025-02-28', count: -1 }],
  ]) {
    expect(() => render(<CalendarHeatmap label="Days" days={period} />)).toThrow(RangeError);
  }
});

it('hydrates the legend, grid and measurement in place before layout measurement', () => {
  const view = (
    <>
      <AllocationBar {...budget} selectionMode="single" onValueChange={vi.fn()} />
      <CalendarHeatmap label="Builds" days={days} defaultValue="2024-02-29" />
      <Meter label="Bandwidth" value={2} max={3} />
    </>
  );
  const host = document.createElement('div');
  host.innerHTML = renderToString(view);
  const nodes = [...host.querySelectorAll('button, [role="meter"]')];
  const onRecoverableError = vi.fn();
  const errors = vi.spyOn(console, 'error');
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    act(() => {
      root = hydrateRoot(host, view, { onRecoverableError });
    });
    const hydrated = host.querySelectorAll('button, [role="meter"]');
    expect(hydrated).toHaveLength(7);
    nodes.forEach((node, i) => expect(hydrated[i]).toBe(node));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
  } finally {
    act(() => root?.unmount());
    errors.mockRestore();
  }
});

it('compares decimal shares and exclusions at the exact limit and reports the real difference', () => {
  const fractional: AllocationItem[] = [
    { id: 'a', label: 'First', value: 0.1, excluded: 0.2, series: 1 },
    { id: 'b', label: 'Second', value: 0.2, excluded: 0.1, series: 2 },
  ];
  const { container, rerender } = render(
    <AllocationBar label="Capacity" items={fractional} max={0.3} />,
  );
  expect(screen.getByText('0 available')).toBeTruthy();
  expect(screen.getByText('0.3 excluded')).toBeTruthy();
  expect(container.querySelector('.unica-allocation-bar-excess')).toBeNull();
  rerender(<AllocationBar label="Capacity" items={fractional} max={0.2999999} />);
  expect(screen.getByText('0.0000001 over limit')).toBeTruthy();
  expect(container.querySelector('.unica-allocation-bar-excess')).not.toBeNull();
  const tiny = fractional.map((item) => ({ ...item, value: 60 * Number.MIN_VALUE }));
  rerender(<AllocationBar label="Capacity" items={tiny} max={119 * Number.MIN_VALUE} />);
  expect(screen.getByText(/over limit/)).toBeTruthy();
  expect(container.querySelector('.unica-allocation-bar-excess')).not.toBeNull();
  const exact = fractional.map((item) => ({ ...item, value: 22 * Number.MIN_VALUE }));
  rerender(<AllocationBar label="Capacity" items={exact} max={44 * Number.MIN_VALUE} />);
  expect(screen.getByText('0 available')).toBeTruthy();
  expect(container.querySelector('.unica-allocation-bar-excess')).toBeNull();
  const adjacent = [{ ...items[1]!, value: 2.2250738585072542e-308 }];
  rerender(<AllocationBar label="Capacity" items={adjacent} max={2.225073858507254e-308} />);
  expect(screen.getByText(/over limit/)).toBeTruthy();
  expect(container.querySelector('.unica-allocation-bar-excess')).not.toBeNull();
});

it('retains the actual reading for very small quantities', () => {
  render(<Meter label="Samples" value={1e-21} max={2e-21} locale="und" />);
  expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe(
    '0.000000000000000000001 of 0.000000000000000000002',
  );
});

it('keeps localized month boundaries aligned with the Gregorian grid', () => {
  render(<CalendarHeatmap label="Builds" days={days} locale="fa-IR" />);
  const date = new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'long',
    calendar: 'gregory',
    timeZone: 'UTC',
  }).format(new Date('2024-02-29'));
  expect(
    screen.getByRole('button', { pressed: false, name: (name) => name.startsWith(date) }),
  ).toBeTruthy();
});

it('preserves integer totals beyond the safe range for individual readings', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const entries: AllocationItem[] = [
    { ...items[0]!, value: max, excluded: max },
    { ...items[1]!, value: 2, excluded: 2 },
  ];
  const { rerender } = render(<AllocationBar label="Capacity" items={entries} max={max} />);
  expect(screen.getByText('9,007,199,254,740,993')).toBeTruthy();
  expect(screen.getByText('9,007,199,254,740,993 excluded')).toBeTruthy();
  expect(screen.getByText('2 over limit')).toBeTruthy();
  rerender(<AllocationBar label="Capacity" items={entries} max={max + 1} />);
  expect(screen.getByText('1 over limit')).toBeTruthy();
});

it('formats large balances and fractional totals at the same precision', () => {
  const view = (limit: number, extra: number) => (
    <AllocationBar
      label="Capacity"
      max={limit}
      items={[
        { ...items[0]!, value: limit, excluded: limit },
        { ...items[1]!, value: extra, excluded: extra },
      ]}
    />
  );
  const { rerender } = render(view(1e21, 1));
  for (const [limit, extra, total] of [
    [1e21, 1, '1,000,000,000,000,000,000,001'],
    [1e14, 0.01, '100,000,000,000,000.01'],
    [2e16, 1.5, '20,000,000,000,000,001.5'],
  ] as const) {
    rerender(view(limit, extra));
    expect(screen.getByText(total)).toBeTruthy();
    expect(screen.getByText(total + ' excluded')).toBeTruthy();
    expect(screen.getByText(extra + ' over limit')).toBeTruthy();
  }
});

it('uses the same precision for totals and warnings and never displays negative zero', () => {
  const values: AllocationItem[] = [
    { ...items[0]!, value: -0 },
    { ...items[1]!, value: 1 / 6, excluded: 1 / 6 },
    { ...items[2]!, value: 5 / 6, excluded: 5 / 6 },
  ];
  const { container, rerender } = render(
    <>
      <AllocationBar label="Capacity" items={values} max={1} />
      <Meter label="Samples" value={-0} max={1} />
    </>,
  );
  expect(screen.getByText('0 available')).toBeTruthy();
  expect(screen.getByText('1 excluded')).toBeTruthy();
  expect(container.querySelector('.unica-allocation-bar-excess')).toBeNull();
  expect(container.textContent).not.toContain('-0');
  expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('0 of 1');
  rerender(<AllocationBar label="Capacity" items={values} max={2} />);
  expect(screen.getByText('1')).toBeTruthy();
  expect(screen.getByText('1 excluded')).toBeTruthy();
  expect(screen.getByText('1 available')).toBeTruthy();
});

it('bounds the meter fill independently of the reported amount', () => {
  const { container, rerender } = render(<Meter label="Size" value={1} max={2} />);
  const fill = container.querySelector<HTMLElement>('.unica-meter-track > span')!;
  expect(fill.style.inlineSize).toBe('50%');
  rerender(<Meter label="Size" value={3} max={2} />);
  expect(fill.style.inlineSize).toBe('100%');
});

it('maps boundary counts to the displayed calendar levels, including a zero summary', () => {
  const period = Array.from({ length: 8 }, (_, count) => ({
    date: '2024-01-0' + (count + 1),
    count,
    description: 'Day ' + count,
  }));
  const { container, rerender } = render(
    <CalendarHeatmap label="Builds" days={period} summary={0} />,
  );
  expect(container.querySelector('.unica-calendar-heatmap-summary')?.textContent).toBe('0');
  const levels = () =>
    period.map(
      ({ count }) =>
        screen.getByRole('button', { name: 'Day ' + count }).dataset.unicaCalendarHeatmapLevel,
    );
  expect(levels()).toEqual(['0', '1', '2', '2', '3', '3', '3', '4']);
  rerender(<CalendarHeatmap label="Builds" days={period} thresholds={[2, 3, 4]} locale="fa-IR" />);
  expect(levels()).toEqual(['0', '1', '2', '3', '4', '4', '4', '4']);
  expect(container.querySelector('.unica-calendar-heatmap-ranges')?.textContent).toContain(
    new Intl.NumberFormat('fa-IR').format(4) + '+',
  );
});

it('omits empty calendar summaries so they do not reserve a legend row', () => {
  const { container, rerender } = render(<CalendarHeatmap label="Builds" days={days} />);
  const empty = (
    <>
      {false}
      {null}
    </>
  );
  for (const summary of ['', ' ', [], empty]) {
    rerender(<CalendarHeatmap label="Builds" days={days} summary={summary} />);
    expect(container.querySelector('.unica-calendar-heatmap-summary')).toBeNull();
  }
});

it('rejects gaps in weekday and threshold arrays', () => {
  const weekdays = Array<string>(7);
  weekdays[6] = 'Sun';
  expect(() => render(<CalendarHeatmap label="Days" days={days} weekdays={weekdays} />)).toThrow(
    RangeError,
  );
  const thresholds: [number, number, number] = [2, 4, 7];
  Reflect.deleteProperty(thresholds, '1');
  expect(() =>
    render(<CalendarHeatmap label="Days" days={days} thresholds={thresholds} />),
  ).toThrow(RangeError);
});

it('keeps focus through moves and recovers a surviving key in a shadow tree', () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  const container = root.appendChild(document.createElement('div'));
  const all = [...items, { ...items[0]!, id: 'last' }];
  const view = (source: AllocationItem[]) => (
    <AllocationBar {...budget} items={source} selectionMode="multiple" onValueChange={vi.fn()} />
  );
  try {
    const { rerender } = render(view(all), { container });
    const buttons = container.querySelectorAll('button');
    act(() => buttons[0]!.focus());
    rerender(view([all[1]!, all[0]!, ...all.slice(2)]));
    expect(root.activeElement).toBe(buttons[0]);
    rerender(view(all));
    act(() => buttons[1]!.focus());
    expect(root.activeElement).toBe(buttons[1]);
    rerender(view(all.slice(2)));
    expect(root.activeElement).toBe(buttons[2]);
  } finally {
    host.remove();
  }
});

it('respects canceled clicks and disabled fieldsets on all selection targets', () => {
  const change = vi.fn();
  const { container, rerender } = render(
    <fieldset onClickCapture={(event) => event.preventDefault()}>
      <AllocationBar
        {...budget}
        selectionMode="single"
        defaultValue={['data']}
        onValueChange={change}
      />
      <CalendarHeatmap label="Builds" days={days} onValueChange={change} />
    </fieldset>,
  );
  const clickTargets = () => {
    fireEvent.click(screen.getByRole('button', { name: /Data/ }));
    fireEvent.click(container.querySelector('.unica-allocation-bar-part')!);
    fireEvent.click(screen.getByRole('button', { name: /February 29/ }));
    expect(change).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  };
  clickTargets();
  rerender(
    <fieldset disabled>
      <AllocationBar
        {...budget}
        selectionMode="single"
        defaultValue={['data']}
        onValueChange={change}
      />
      <CalendarHeatmap label="Builds" days={days} onValueChange={change} />
    </fieldset>,
  );
  clickTargets();
  expect(fireEvent.keyDown(screen.getByRole('button', { name: /Data/ }), { key: 'Escape' })).toBe(
    true,
  );
  expect(
    fireEvent.keyDown(screen.getByRole('button', { name: /February 29/ }), { key: 'ArrowDown' }),
  ).toBe(true);
  expect(change).not.toHaveBeenCalled();
});

it('leaves canceled and composing keys with the host', () => {
  const change = vi.fn();
  render(
    <div
      onKeyDownCapture={(e) => {
        if (!e.nativeEvent.isComposing) {
          e.preventDefault();
        }
      }}
    >
      <AllocationBar
        {...budget}
        selectionMode="single"
        defaultValue={['data']}
        onValueChange={change}
      />
      <CalendarHeatmap label="Builds" days={days} />
    </div>,
  );
  const day = screen.getByRole('button', { name: /February 29/ });
  act(() => day.focus());
  for (const isComposing of [true, false]) {
    fireEvent.keyDown(day, { key: 'ArrowDown', isComposing });
    expect(document.activeElement).toBe(day);
    fireEvent.keyDown(screen.getByRole('button', { name: /Data/ }), { key: 'Escape', isComposing });
    expect(change).not.toHaveBeenCalled();
  }
});
