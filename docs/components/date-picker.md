# DatePicker

DatePicker edits one civil date in a native text input. Users can type a local date, paste ISO or choose a date in the calendar. Compose the field with [FormField](form-field.md) or supply a native label or ARIA name.

```tsx
import { DatePicker, FormField } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function ReviewForm() {
  return (
    <form>
      <FormField label="Review date" description="Enter a date or use the calendar.">
        <DatePicker
          name="review"
          defaultValue="2026-09-16"
          min="2026-09-01"
          max="2026-10-31"
          clearable
        />
      </FormField>
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
    </form>
  );
}
```

## Props

| Prop | Contract |
| --- | --- |
| `value`, `defaultValue`, `onValueChange` | Accepted ISO `CalendarDate` or `null`. A supplied `value` controls the field. A valid edit proposes a value as soon as it is complete. |
| `name`, `form`, `required` | Submit one ISO entry under `name`. Use `form` to name an external form owner. The visible editor owns validation. |
| `min`, `max`, `unavailable` | Inclusive date bounds and unavailable days. Both text and calendar use the same rules. See [Calendar](calendar.md#props). |
| `locale`, `weekStartsOn`, `today`, `messages` | Same presentation as [Calendar](calendar.md#props). `locale` also sets the input format. `messages` can override labels and validation copy. |
| `variant`, `size`, `status` | Form (`'default'`) or borderless inline (`'ghost'`, transparent at rest with subtle status border when `status !== 'neutral'`, neutral hover layer, framed on focus/open) role, density (`'s'`, `'m'`, `'l'`) and authored feedback status. |
| `width` | `'full'` (default) fills the available slot. `'auto'` fits the displayed text or local placeholder and the visible actions and indicators. |
| `clearable`, `disabled`, `readOnly`, `loading` | Clear to `null`, disable the field, allow inspection without editing, or show pending work while editing remains available. |
| `open`, `defaultOpen`, `onOpenChange` | Control, initialize or observe the native non-modal calendar. Native dismissal reports closure. |
| `ref`, `id`, ARIA labels, focus and input events | Belong to the `HTMLInputElement`. Within FormField, set a custom ID with `controlId` on the FormField. |
| `className`, `style`, `dir`, `lang`, `hidden`, `inert`, `data-*` | Belong to the field root. |

The editor keeps the entered spelling until blur or Enter. Its placeholder shows the decimal date pattern for the current locale. The date order follows the locale. When a hyphenated local year-day-month pattern could also be read as ISO, the local form uses slashes to keep the two spellings unambiguous.

When Clear and Calendar appear together, the gap sits between the text and the action pair. The two native buttons meet edge to edge, with inset hover feedback. The [range picker](date-range-picker.md) shares this layout.

Use `width="auto"` for a compact property editor. The field contracts within its slot and gives up text space before button space. A row that runs out of room for the visible actions, indicators, and editable text can place its field beneath the label. Calendar panel width is independent of field width.

## Validation and submission

An incomplete or unavailable date stays in the editor. It blocks ordinary form validation and omits the date from FormData, including when the form uses `noValidate`. A previously accepted date still belongs to the application while its replacement is invalid. When an unavailable draft becomes eligible after a prop change, confirm it with Enter or by leaving the editor for another control outside the picker. The calendar can also replace it directly.

FormField displays the editor's validation reason in the feedback slot and retains the field description and counter. The authored feedback returns after correction. A native form reset restores the initial answer, or the current controlled value, and clears the draft without calling `onValueChange`. Disabled fields are omitted. Read-only fields submit a valid accepted value.

## Calendar and focus

Open the calendar using its button or press Alt+Down in the editor. Keyboard opening moves focus to the active day. The panel shows one month, with a Today action when today is available. See [Calendar keyboard controls](calendar.md#keyboard-and-accessibility). Selecting or dismissing with Escape returns focus to the calendar button. Tab and outside clicks allow focus to move normally. Enter in the editor confirms its text and retains the form's implicit submit behavior.

Use [DateRangePicker](date-range-picker.md) for a pair of dates.
