# Combobox

`Combobox` searches a catalog and submits one explicitly selected string ID. It displays the option's label and keeps an unfinished replacement available for editing or restoration. Use [Autocomplete](autocomplete.md) for fields that accept arbitrary text.

```tsx
import { Button, Combobox, FormField } from '@docouno/unica';
import type { ListboxItem, ListboxSection } from '@docouno/unica';
import '@docouno/unica/styles.css';

const teams: readonly (ListboxItem | ListboxSection)[] = [
  {
    label: 'Engineering',
    options: [
      { value: 'platform', label: 'Platform', description: 'Infrastructure and delivery' },
      { value: 'systems', label: 'Design Systems' },
    ],
  },
];

export function TeamForm() {
  return (
    <form>
      <FormField label="Team" required>
        <Combobox name="team" options={teams} defaultValue="platform" />
      </FormField>
      <Button type="submit">Save</Button>
      <Button type="reset" variant="ghost">Reset</Button>
    </form>
  );
}
```

## Props

| Prop | Contract |
| --- | --- |
| `options` | Readonly list of `ListboxItem` and `ListboxSection`. Each item has a unique string `value` and a readable `label`, with optional `description`, `iconLeft`, and `disabled`. Sections group options under a named `label`. |
| `value`, `defaultValue`, `onValueChange` | Confirmed string ID or `null`. The default is `null`. `undefined` leaves the axis uncontrolled. An empty string is a valid ID. |
| `inputValue`, `defaultInputValue`, `onInputValueChange` | Independent search draft, initially empty. A confirmed ID displays its label and opens the full catalog. Each callback reports a requested change. When an action changes both axes, the ID callback runs first. |
| `selectedLabels` | Optional record of ID-to-label pairs for selections outside the current result set. The current catalog supplies labels when available. The field retains the last known label for the mount default and the exact previously displayed label for Restore. |
| `filter`, `minimumQueryLength`, `loading`, `searchError`, `onRetry`, `messages` | Shared search controls. See [Search and remote results](autocomplete.md#search-and-remote-results). |
| `variant`, `size`, `width`, `status` | Structural variant (`default` or `ghost`), size (`s`, `m`, or `l`), width (`auto` or `full`), and field status. Defaults are `default`, `m`, `full`, and `neutral`, with compatible axes inherited from [FormField](form-field.md). |
| `iconLeft`, `clearable` | Leading search glyph by default. Pass `null` to remove it. Clear is enabled by default and takes space only while there is a selection or draft to clear. |
| `name`, `form`, `required`, `disabled`, `readOnly` | Native form association and field availability. Both controls share the same form owner. |
| `id`, `ref`, `placeholder`, ARIA naming and description, native events | Apply to the visible text input. Provide a FormField label, a native label, or an ARIA name. The component manages the combobox role and popup relationships. |
| `className`, `style`, `data-*` | Apply to the outer field. |

## Editing, focus, and forms

The first accepted edit removes the confirmed ID and keeps the previous ID and label available through Restore. Typed text remains a draft even when it exactly matches one result. Escape, Tab, and clicking away preserve the draft. Restore returns the previous pair and Clear removes both the draft and its snapshot. Clear and Restore remain available during loading.

Arrow Down and Arrow Up open the anchored native popover or navigate enabled options while the editor retains focus. Navigation starts at the visible, enabled selection when available. Otherwise it starts at the edge in the arrow direction. Enter accepts an active option and keeps focus in the editor. Enter without an active option lets the form validate or submit. Home, End, cursor movement, and text selection retain their native editing behavior. Escape closes the popup. Inside a Drawer, a subsequent Escape reaches the Drawer.

The list uses the Listbox background for hover and the active option. Arrow navigation adds the Listbox focus outline to the active option. A checkmark identifies the confirmed selection. Forced colors use a system outline for the active option.

An unfinished draft blocks native form submission even when the field is optional. An explicitly empty field omits the form entry and validates if optional. A confirmed ID submits exactly one entry with that ID. A native reset restores the initial uncontrolled axes and the latest controlled axes, closes the popup, and clears the replacement snapshot. Disabled fields are omitted. Read-only fields keep their accepted ID and permit copying the label.

Use `form.checkValidity()` or `form.requestSubmit()` to test selection validity. The permanent native select is the target of an invalid selection event. Interactive validation directs focus to the visible editor when this is the first invalid field. The public input ref supports ordinary input methods, including independent application errors via `setCustomValidity()`. Use FormField to associate the visible error message with the editor.
