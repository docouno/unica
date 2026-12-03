# Autocomplete

`Autocomplete` edits a single line of free text and offers explicit suggestions. The visible native input owns the form value. Use [Combobox](combobox.md) when a field must submit a catalog ID.

```tsx
import { Autocomplete, Button, FormField } from '@docouno/unica';
import type { AutocompleteGroup } from '@docouno/unica';
import '@docouno/unica/styles.css';

const commands: readonly AutocompleteGroup[] = [
  {
    label: 'Text',
    options: [
      {
        value: 'callout',
        label: 'Callout',
        description: 'Highlight a note in the document',
        shortcut: '/callout',
        insertText: '/callout',
      },
    ],
  },
];

export function CommandForm() {
  return (
    <form>
      <FormField label="Command" required>
        <Autocomplete name="command" options={commands} browsable />
      </FormField>
      <Button type="submit">Run</Button>
    </form>
  );
}
```

## Props

| Prop | Contract |
| --- | --- |
| `options` | Readonly `AutocompleteOption` and `AutocompleteGroup` data. Options have a unique string `value`, a readable `label`, and optional `description`, `iconLeft`, `disabled`, `insertText`, and `shortcut`. Groups contain a `label` and readonly `options`. |
| `value`, `defaultValue`, `onValueChange` | One string, initially empty. `undefined` leaves the field uncontrolled. Both editing and suggestion acceptance use the same axis. |
| `onSelect` | Receives the original option on explicit acceptance, including when the resulting text is unchanged. If the text changes, `onValueChange` runs first. |
| `browsable` | Shows a disclosure button when true. Defaults to false. The arrow keys can browse in either mode. |
| `filter`, `minimumQueryLength`, `loading`, `searchError`, `onRetry`, `messages` | See [Search and remote results](#search-and-remote-results). |
| `variant`, `size`, `width`, `status` | Structural variant (`default` or `ghost`), size (`s`, `m`, or `l`), width (`auto` or `full`), and field status. Defaults are `default`, `m`, `full`, and `neutral`, with compatible axes inherited from [FormField](form-field.md). |
| `iconLeft`, `clearable` | Optional leading glyph. Clear is enabled by default and takes space only while the field contains text. |
| `name`, `form`, `required`, `pattern`, `minLength`, `maxLength`, `disabled`, `readOnly` | Native input attributes and constraints. |
| `id`, `ref`, `placeholder`, ARIA naming and description, native events | Apply to the visible input. Give it a FormField label, a native label, or an ARIA name. The component manages the combobox role and popup relationships. |
| `className`, `style`, `data-*` | Apply to the outer field. |

## Search and remote results

Both editable pickers accept `EditablePickerSearchProps<TOption>`.

- Local search matches substrings in the label, description, group name, and any `insertText`. Comparison trims the query, normalizes to NFC, and ignores case. Options retain their supplied order. Provide `filter(option, query)` to replace matching or `filter={false}` for server-ranked results.
- `minimumQueryLength` defaults to zero. It counts trimmed Unicode code points. A confirmed Combobox opens the full catalog.
- `loading` and `searchError` replace results with inline feedback. Supply `onRetry` to recover from a search error. Retry opens the same query and focuses the editor. Override default action labels, hints, and announcements with a partial `EditablePickerMessages` object such as `{ retry: 'Try again' }`.
- The application owns requests and their lifetime. Pass only results for the last accepted query and request generation. A previous response can become stale even when the query returns to the same string. Derive the request key from committed props in controlled usage. With uncontrolled fields, synchronize the query with the owning form after a completed native reset. Cancellation and debounce can be applied at the data source.

## Editing, focus, and forms

The suggestions use an anchored native `popover="manual"` in the same DOM tree as the editor, including inside a Drawer. Focus alone leaves it closed. Typing a nonempty query opens it without making a choice. Arrow Down and Arrow Up navigate enabled results in order, leaving the text and caret in the editor. Accept an active result with Enter or choose it by pointer. The component inserts `insertText ?? label` and moves the caret after the accepted text. The `shortcut` is a visible alias included in the option's accessible description.

The list uses the Listbox background for hover and the active suggestion. Arrow navigation adds the Listbox focus outline to the active suggestion. Forced colors use a system outline for the active suggestion.

Enter with no active result goes to the form. Escape, Tab, clicking away, and search failures preserve free text. The field supports native IME editing. The composed text drives suggestions after composition completes.

`FormData` includes the input text, including an empty string for a named enabled field. The component removes line breaks from programmatically inserted strings, as a text input does. HTML length constraints apply to user edits under the browser's native rules. Programmatic insertion can exceed a length limit. `required` and `pattern` still apply. Native reset restores the uncontrolled default or latest controlled string and closes the popup.
