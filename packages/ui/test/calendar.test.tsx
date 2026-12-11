import { fireEvent, render, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Calendar, DateRangePicker, FormField } from '../src/index.js';
import type { CalendarProps, DatePickerProps, DateRangePickerProps } from '../src/index.js';

it('commits a single full range while keeping the selected days during a replacement', () => {
  const commit = vi.fn();
  const props = {
    today: '2026-09-14',
    numberOfMonths: 2,
    minRangeDays: 2,
    unavailable: [{ date: '2026-09-18', reason: 'Maintenance' }],
    onValueChange: commit,
  } as const;
  const { container, rerender } = render(
    <Calendar {...props} mode="range" value={['2026-09-11', '2026-09-13']} />,
  );
  const day = (iso: string) =>
    container.querySelector<HTMLButtonElement>(`[data-unica-calendar-date="${iso}"]`)!;
  expect(container.querySelectorAll('[role=grid]')).toHaveLength(2);
  expect(container.querySelectorAll('[role=grid] button[tabindex="0"]')).toHaveLength(1);
  fireEvent.click(day('2026-09-14'));
  expect(commit).not.toHaveBeenCalled();
  expect(day('2026-09-14').parentElement?.getAttribute('aria-selected')).toBe('false');
  expect(day('2026-09-13').parentElement?.getAttribute('aria-selected')).toBe('true');
  rerender(<Calendar {...props} mode="range" value={['2026-09-11', '2026-09-13']} />);
  fireEvent.click(day('2026-09-18'));
  expect(commit).not.toHaveBeenCalled();
  fireEvent.click(day('2026-09-17'));
  expect(commit).toHaveBeenCalledExactlyOnceWith(['2026-09-14', '2026-09-17']);
});

it('keeps a single input, a linked label and an atomic form transport', () => {
  const { container } = render(
    <form>
      <FormField label="Period" description="Inclusive dates" status="success" message="Available">
        <DateRangePicker
          fromName="day"
          toName="day"
          defaultValue={['2026-09-01', '2026-09-03']}
          today="2026-09-16"
        />
      </FormField>
    </form>,
  );
  const form = container.querySelector('form')!;
  const input = within(form).getByRole('textbox', { name: 'Period' });
  expect(input.getAttribute('name')).toBeNull();
  expect([...new FormData(form)]).toEqual([
    ['day', '2026-09-01'],
    ['day', '2026-09-03'],
  ]);
  fireEvent.input(input, { target: { value: '04/09/2026' } });
  expect(input).toHaveProperty(
    'validationMessage',
    'Enter a date range in DD/MM/YYYY – DD/MM/YYYY format.',
  );
  fireEvent.blur(input);
  expect(within(form).queryByText('Available')).toBeNull();
  expect(within(form).getByText('Inclusive dates')).toBeTruthy();
  fireEvent.input(input, { target: { value: '04/09/2026 – 05/09/2026' } });
  expect([...new FormData(form)]).toEqual([
    ['day', '2026-09-04'],
    ['day', '2026-09-05'],
  ]);
  expect(within(form).getByText('Available')).toBeTruthy();
});

it('constrains unrelated props and accepts readonly tuples in the public types', () => {
  const accepted = ['2026-09-01', '2026-09-03'] as const;
  const calendar: CalendarProps = { mode: 'range', value: accepted };
  const single: DatePickerProps = { name: 'review', width: 'auto' };
  const range: DateRangePickerProps = {
    fromName: 'start',
    toName: 'end',
    value: accepted,
    width: 'full',
  };
  // @ts-expect-error Range constraints belong to mode="range".
  const singleWithRange: CalendarProps = { value: '2026-09-01', minRangeDays: 2 };
  // @ts-expect-error Both successful range names are required.
  const halfName: DateRangePickerProps = { fromName: 'start' };
  // @ts-expect-error A partial or loose array is not a date range.
  const halfValue: DateRangePickerProps = { value: ['2026-09-01'] };
  // @ts-expect-error Field width accepts only the full and auto roles.
  const customWidth: DatePickerProps = { width: '300px' };
  expect([calendar, single, range, singleWithRange, halfName, halfValue, customWidth]).toHaveLength(
    7,
  );
});

it('starts a new selection when the public mode changes', () => {
  const single = vi.fn();
  const { container, rerender } = render(<Calendar mode="range" value={null} today="2026-09-16" />);
  const day = (iso: string) =>
    container.querySelector<HTMLButtonElement>(`[data-unica-calendar-date="${iso}"]`)!;
  fireEvent.click(day('2026-09-12'));
  rerender(<Calendar value={null} today="2026-09-16" onValueChange={single} />);
  fireEvent.click(day('2026-09-13'));
  expect(single).toHaveBeenCalledExactlyOnceWith('2026-09-13');
  rerender(
    <Calendar mode="range" today="2026-09-16" defaultValue={['2026-09-15', '2026-09-18']} />,
  );
  expect(day('2026-09-16').parentElement?.getAttribute('aria-selected')).toBe('true');
});

it('uses a visible accepted date as the initial roving target even when unavailable', () => {
  const { container } = render(
    <Calendar value="2026-09-18" today="2026-09-16" unavailable={['2026-09-18']} />,
  );
  const active = container.querySelector('[role=grid] button[tabindex="0"]');
  expect(active?.getAttribute('data-unica-calendar-date')).toBe('2026-09-18');
  expect(active?.getAttribute('aria-disabled')).toBe('true');
});
