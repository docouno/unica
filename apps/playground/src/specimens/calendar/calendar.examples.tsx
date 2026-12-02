import type { ReactNode } from 'react';
import { Calendar, Stack, Text } from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';

const today = '2026-09-16';
const september = '2026-09';
const unavailable = ['2026-09-18', '2026-09-19', '2026-09-20'];

function CalendarStudy({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <Stack gap={8} style={{ alignItems: 'start', minInlineSize: 0 }}>
      <Text size="caption-l" color="secondary">
        {label}
      </Text>
      {children}
    </Stack>
  );
}

export function CalendarSizes({ ctx }: PreviewProps) {
  return (
    <div
      style={{
        display: 'grid',
        gap: 'var(--space-24)',
        inlineSize: '100%',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 308px), 1fr))',
      }}
    >
      {(['s', 'm', 'l'] as const).map((size) => (
        <CalendarStudy key={size} label={`${size.toUpperCase()} · single date`}>
          <Calendar {...ctx.subject} size={size} today={today} defaultValue={today} />
        </CalendarStudy>
      ))}
    </div>
  );
}

export function CalendarAnatomy({ ctx }: PreviewProps) {
  return <Calendar {...ctx.subject} defaultValue="2026-09-14" today={today} />;
}

export function DayStates({ ctx }: PreviewProps) {
  return (
    <Calendar
      {...ctx.subject}
      today={today}
      defaultValue={today}
      unavailable={[{ date: '2026-09-17', reason: 'Review team unavailable' }, '2026-09-18']}
      getDayIndicator={(date) =>
        ['2026-09-11', today, '2026-09-23'].includes(date) ? 'Reviews scheduled' : null
      }
    />
  );
}

export function RangeGeometry({ ctx }: PreviewProps) {
  return (
    <Stack gap={24}>
      <CalendarStudy label="Replace an accepted period">
        <Calendar
          {...ctx.subject}
          mode="range"
          today={today}
          defaultValue={['2026-09-11', '2026-09-23']}
        />
      </CalendarStudy>
      <CalendarStudy label="One-day period">
        <Calendar {...ctx.subject} mode="range" today={today} defaultValue={[today, today]} />
      </CalendarStudy>
    </Stack>
  );
}

export function CalendarAvailability({ ctx }: PreviewProps) {
  return (
    <Stack gap={24}>
      <CalendarStudy label="Restricted selection">
        <Calendar
          {...ctx.subject}
          mode="range"
          today={today}
          min="2026-09-07"
          max="2026-09-25"
          unavailable={unavailable}
          minRangeDays={2}
          maxRangeDays={10}
        />
      </CalendarStudy>
      <CalendarStudy label="No availability this month">
        <Calendar
          {...ctx.subject}
          today={today}
          defaultMonth={september}
          unavailable={Array.from(
            { length: 30 },
            (_, index) => `2026-09-${String(index + 1).padStart(2, '0')}`,
          )}
        />
      </CalendarStudy>
      <CalendarStudy label="Selected date has become unavailable">
        <Calendar {...ctx.subject} today={today} value={today} unavailable={[today]} />
      </CalendarStudy>
      <CalendarStudy label="Read only">
        <Calendar {...ctx.subject} today={today} readOnly defaultValue={today} />
      </CalendarStudy>
    </Stack>
  );
}

export function CalendarNavigation({ ctx }: PreviewProps) {
  return (
    <Calendar
      {...ctx.subject}
      defaultMonth={september}
      today={today}
      locale="de-DE"
      weekStartsOn={0}
    />
  );
}

export function ConsecutiveMonths({ ctx }: PreviewProps) {
  return (
    <Calendar
      {...ctx.subject}
      defaultMonth={september}
      today={today}
      mode="range"
      numberOfMonths={2}
      defaultValue={['2026-09-25', '2026-10-07']}
    />
  );
}
