import { size, disabled, readOnly, choice, eventProp } from '../control-props.js';
import { defineComponent } from '../../workbench/types.js';
import { Calendar } from '@docouno/unica';
import { previewProps } from '../preview-code.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  CalendarAnatomy,
  CalendarSizes,
  DayStates,
  RangeGeometry,
  CalendarAvailability,
  CalendarNavigation,
  ConsecutiveMonths,
} from './calendar.examples.js';
import { SelectedPeriod } from './selected-period.js';
import periodSource from './selected-period.tsx?raw';

export default defineComponent({
  id: 'calendar',
  title: 'Calendar',
  category: 'Selection & Pickers',
  status: 'UI',
  summary: 'Choose a single day or a continuous period in a month grid or full-year overview.',
  componentName: 'Calendar',
  props: {
    size,
    disabled,
    readOnly,
    mode: choice(
      'Interaction',
      'Select one date or a complete period.',
      ['single', 'range'],
      'single',
    ),
    layout: choice('Geometry', 'Month grid or full-year overview.', ['months', 'year'], 'months'),
    numberOfMonths: {
      kind: 'number',
      group: 'Geometry',
      default: 1,
      examples: [1, 2, 3],
      publicType: 'number',
      description: 'Number of visible months in the month layout, from one to twelve.',
    },
    onValueChange: eventProp(
      'Receives the accepted date or complete range, according to mode.',
      '(value) => console.log(value)',
      '(value: string | readonly [string, string] | null) => void',
    ),
  },
  constraints: [
    {
      kind: 'precedence',
      when: { layout: 'year' },
      affects: ['numberOfMonths'],
      reason: 'The year overview always renders twelve months.',
    },
  ],
  render: withOverlaySurface(({ values, ctx }) => {
    const { mode, ...geometry } = values;
    const props = {
      ...geometry,
      ...ctx.subject,
      today: '2026-09-16',
      defaultMonth: '2026-09',
      onValueChange: ctx.action('onValueChange'),
    };
    return mode === 'range' ? (
      <Calendar {...props} mode="range" defaultValue={['2026-09-14', '2026-09-18']} />
    ) : (
      <Calendar {...props} defaultValue="2026-09-16" />
    );
  }, 'border-box'),
  code: (values) => {
    const props = previewProps(values, {
      size: 'm',
      disabled: false,
      readOnly: false,
      mode: 'single',
      layout: 'months',
      numberOfMonths: 1,
    });
    const value = values.mode === 'range' ? "{['2026-09-14', '2026-09-18']}" : '"2026-09-16"';
    return `import { Calendar } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function SeptemberCalendar() {
  return <Calendar defaultValue=${value}${props} onValueChange={(value) => console.log(value)} />;
}`;
  },
  states: [
    {
      id: 'sizes',
      rows: 'size',
      group: 'mode',
      title: 'Day sizes and selection modes',
      caption:
        'Seven day columns use 32, 40 or 44px at their natural widths. Single selection starts on September 16. Choose two dates to complete a range. Touch targets use the spacious density.',
    },
  ],
  cases: [
    {
      id: 'day-targets',
      title: 'Full weeks at each size',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'The three independent months sit beside one another when space permits, then wrap as complete calendars. Select a day at either end of a week to compare compact and touch targets.',
      render: withOverlaySurface(CalendarSizes, 'content-box'),
    },
    {
      id: 'anatomy',
      title: 'One month without an outer frame',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'The selected day starts on September 14. September 16 marks today. Navigate to another month and choose a date.',
      render: withOverlaySurface(CalendarAnatomy, 'border-box'),
    },
    {
      id: 'day-states',
      title: 'Day state hierarchy',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Try hover, press and keyboard focus. September 16 combines selection and today, and the 17th is unavailable. Dots mark events.',
      render: withOverlaySurface(DayStates, 'border-box'),
    },
    {
      id: 'ranges',
      title: 'Range geometry',
      mode: 'live',
      kind: 'behavior',
      surface: 'overlay',
      reset: true,
      caption:
        'Compare an accepted period with a single-day range. In the first calendar, choose a new start and move to another day to see the replacement before you accept it.',
      render: RangeGeometry,
    },
    {
      id: 'availability',
      title: 'Availability and boundaries',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Choose 2–10 days within September 7–25, avoiding the unavailable 18th–20th. An unavailable date remains inspectable. Browse away from a fully unavailable month or explore a read-only selection.',
      render: withOverlaySurface(CalendarAvailability, 'border-box'),
    },
    {
      id: 'navigation',
      title: 'Choose a month or year',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Choose a month within the year or a year while keeping the month. Either returns to the day grid. The German calendar starts each week on Sunday.',
      render: withOverlaySurface(CalendarNavigation, 'border-box'),
    },
    {
      id: 'multiple',
      title: 'Consecutive months',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Choose a period across September and October. The selected dates stay visible while you choose a replacement, and both month grids share the new result.',
      render: withOverlaySurface(ConsecutiveMonths, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'year',
      title: 'Year overview',
      mode: 'live',
      reset: true,
      caption:
        'Choose both ends of a period across the twelve compact months. The selected period changes when you confirm the second date. Each month keeps six weeks as the year reflows.',
      render: withOverlaySurface(
        ({ ctx }) => <SelectedPeriod calendarProps={ctx.subject} />,
        'border-box',
      ),
      code: periodSource
        .replace("import type { DateRange } from '@docouno/unica';\n", '')
        .replace('useState<DateRange | null>', 'useState'),
    },
  ],
});
