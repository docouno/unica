# Calendar

Calendar displays and selects Gregorian civil dates in the page flow. Use [DatePicker](date-picker.md) or [DateRangePicker](date-range-picker.md) when the date belongs in a text field or form.

```tsx
import { Calendar } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function ReviewWindow() {
  return (
    <Calendar
      mode="range"
      defaultValue={['2026-09-25', '2026-10-07']}
      numberOfMonths={2}
      minRangeDays={2}
      unavailable={[{ date: '2026-10-09', reason: 'Review team unavailable' }]}
    />
  );
}
```

## Props

| Prop | Contract |
| --- | --- |
| `mode` | `'single'` (default) or `'range'`. |
| `value`, `defaultValue`, `onValueChange` | A `CalendarDate` in single mode or a `DateRange` in range mode, with `null` for an empty selection. Supply `value` to control the selection. Changing modes initializes a new selection. |
| `layout`, `numberOfMonths` | `layout="months"` shows 1–12 consecutive months. `layout="year"` shows all twelve months of one year in a responsive grid. |
| `defaultMonth` | Initial `YYYY-MM` view. It takes priority over the selected date and today. |
| `size` | `'s' \| 'm' \| 'l'`, default `'m'`. Day spacing is 32, 40, or 44 px at natural width. The year layout uses compact spacing and touch uses 44 px targets where the available width permits. |
| `min`, `max`, `unavailable` | Inclusive bounds and specific unavailable days. Entries can provide a reason with `{ date, reason }`. |
| `minRangeDays`, `maxRangeDays`, `allowUnavailableInRange` | Range mode only. Length includes both dates, with a minimum of one day and no upper limit by default. Unavailable days can be allowed inside the range. Both endpoints still have to be available. |
| `getDayIndicator` | Return a short label to show an indicator and include its meaning in the day's accessible name. Return `null` for no indicator. |
| `locale`, `weekStartsOn`, `today` | Locale defaults to `en-GB`. An explicit first weekday uses 0 for Sunday through 6 for Saturday. Today defaults to the user's local date. Supply a date to keep the initial view deterministic across time zones. |
| `messages` | Partial `CalendarMessages` for navigation, instructions and reasons. The default copy is English. Day names, calendar headings and date numbers follow the locale. |
| `disabled`, `readOnly` | Disable interaction or keep the selection fixed while allowing navigation and inspection. |
| `ref`, `className`, `style` | The outer `HTMLDivElement`. The calendar participates in page flow and owns no form values. |

`CalendarDate` is an ASCII `YYYY-MM-DD` string from `0001-01-01` through `9999-12-31`. `DateRange` is a readonly pair in chronological order. Choosing the endpoints in reverse order in the calendar still produces a chronological range. The first date starts a replacement without changing the accepted value. The second eligible date commits the complete pair.

## Keyboard and accessibility

One day is in the Tab order across the visible months. Days have local full-date labels. Today, accepted dates, range ends, indicators and unavailable reasons have separate accessible state or text. Read-only calendars keep their navigation and dates available for inspection.

| Key | Action |
| --- | --- |
| Left / Right | Move by one day, with the horizontal direction reversed in RTL. |
| Up / Down | Move by one week. |
| Home / End | Move to the start or end of the local week. |
| Page Up / Page Down | Move by one month while keeping the day when possible. Hold Shift to move by one year. |
| Enter / Space | Select the day or explain why it is unavailable. |
| Escape | Dismiss a reason, leave a month or year selector, or cancel a pending range in the day view. |

Month and year selectors use a three-column grid with arrow navigation and Home/End within a row. Choosing a period returns focus to the day grid. Navigation leaves the accepted value intact.

Set the same React `identifierPrefix` for server rendering and hydration when the page hosts multiple independent roots. Use a distinct prefix for each root.

See also [support and accessibility](../concepts/support-and-accessibility.md) and [DateRangePicker](date-range-picker.md).
