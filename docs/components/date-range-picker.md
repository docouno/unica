# DateRangePicker

DateRangePicker edits the two endpoints of one inclusive date range. It uses one native text input and a one-month calendar panel. Its accepted value is a readonly `DateRange` pair or `null`.

```tsx
import { DateRangePicker, FormField } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function ReportFilter() {
  return (
    <form>
      <FormField label="Reporting period" description="Choose up to 14 days.">
        <DateRangePicker
          fromName="from"
          toName="through"
          defaultValue={['2026-09-14', '2026-09-23']}
          maxRangeDays={14}
          clearable
        />
      </FormField>
      <button type="submit">Apply</button>
    </form>
  );
}
```

## Props

| Prop | Contract |
| --- | --- |
| `value`, `defaultValue`, `onValueChange` | A complete chronological `readonly [CalendarDate, CalendarDate]` or `null`. A supplied `value` controls the accepted pair. |
| `fromName`, `toName` | Supply both names for native forms. FormData receives the start entry before the end entry, including when the names are equal. Omit both when no form transport is needed. |
| `min`, `max`, `unavailable` | Eligible endpoints and unavailable dates. The limits include both specified dates. |
| `minRangeDays`, `maxRangeDays` | Inclusive integer counts. Defaults to a minimum of one day with no maximum. |
| `allowUnavailableInRange` | Allow unavailable dates inside the range. Both endpoints must stay available. Default `false`. |
| `locale`, `weekStartsOn`, `today`, `messages` | Local date patterns and calendar presentation. The English interface copy can be overridden per message. |
| `variant`, `size`, `width`, `status`, `clearable`, `required`, `disabled`, `readOnly`, `loading`, `form` | Same field behavior as [DatePicker](date-picker.md#props). `width="auto"` fits both dates, or the two-part placeholder, along with visible controls. A clear affects both dates. |
| `open`, `defaultOpen`, `onOpenChange` | Control, initialize or observe the calendar panel. |
| `ref` and native editor attributes | The single `HTMLInputElement`. Use [FormField](form-field.md) or give the editor a native or ARIA label. |

## Editing and native forms

Type or paste two local or ISO dates. Separate them with an en dash, em dash, a spaced hyphen or two dots. The accepted pair displays with an en dash. Typed endpoints must be chronological. The calendar accepts either click order and sorts the resulting pair.

A partial, reversed, too short, too long, or unavailable range remains visible for correction. It omits both entries from FormData and blocks ordinary validation. A valid replacement takes effect as one change. Blur, Enter, a change of restrictions and reset follow the [DatePicker rules](date-picker.md#validation-and-submission). A native reset restores the original pair or current controlled pair. Equal endpoints represent one inclusive day.

## Calendar and accessibility

Alt+Down opens the calendar and focuses the active day. The first eligible choice starts a draft. The old pair remains accepted and any form entries are unchanged. Move the pointer or focus to inspect the proposed interval. The second eligible choice accepts both dates and closes the panel. An ineligible choice keeps the first date available for correction. Escape, Tab out and outside click discard the unfinished calendar gesture while preserving the text editor. See [Calendar keyboard controls](calendar.md#keyboard-and-accessibility).

Use [Calendar](calendar.md) directly for an inline calendar or year overview.
