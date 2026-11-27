# TagsInput

TagsInput edits an ordered set of free-form strings such as topics, domains, or recipients. Each accepted value stays readable and selectable. A persistent textarea holds the draft until the user accepts it.

```tsx
import { Button, FormField, TagsInput } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function TopicForm() {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const topics = new FormData(event.currentTarget).getAll('topic');
        console.log(topics);
      }}
    >
      <FormField
        label="Topics"
        description="Enter one topic per line. Spaces and commas stay in the topic."
        required
      >
        <TagsInput
          name="topic"
          defaultValue={['Research', 'Paris, Texas']}
          placeholder="Add a topic"
          maxTags={5}
          validate={(tag) => (tag.length > 80 ? 'Use 80 or fewer characters.' : undefined)}
        />
      </FormField>
      <Button type="submit">Save topics</Button>
    </form>
  );
}
```

Use [Select](select.md) for a catalog, or [TagGroup](tag.md) for a removable set without entry. The application supplies domain-specific validation and any action to clear the entire set.

## Props

| Prop | Contract |
| --- | --- |
| `value` / `defaultValue` | Controlled or initial accepted `readonly string[]`. The local default is an empty list. |
| `onValueChange` | Receives the proposed ordered list after a user adds or removes values. |
| `inputValue` / `defaultInputValue` | Controlled or initial draft `string`. The local default is empty text. |
| `onInputValueChange` | Receives a proposed edit, a retained paste, or an empty string after a confirmed addition. |
| `normalizeTag`, `validate` | Synchronous per-candidate functions. Normalize receives the trimmed line. Validate can return a reason to reject the batch. Both run only during user acceptance. |
| `maxTags` | Optional, finite count rounded down to a minimum of zero. Lowering it preserves all accepted values. |
| `variant`, `size`, `status` | Use `default` or `ghost` for the variant, `s`, `m` or `l` for size, and `neutral`, `info`, `success`, `warning` or `danger` for status. Defaults are `default`, `m`, and `neutral`. |
| `required`, `readOnly`, `disabled`, `loading` | Native form and interaction states described below. |
| `name`, `form` | The repeated form entry name and optional ID of an external form. |
| `id`, `ref`, `placeholder` | Address the persistent `HTMLTextAreaElement`. Set `controlId` on a containing FormField to choose its ID. |
| `messages` | Partial overrides of the built-in English strings and formatters. |
| `className`, `style`, `hidden`, `inert`, `dir`, `lang`, `data-*` | Apply to the visible field wrapper. Use app-owned `data-*` names. |

Name the editor through [FormField](form-field.md), a native label, `aria-label`, or `aria-labelledby`. The editor accepts native textarea attributes such as `inputMode`, `autoComplete`, `autoFocus`, `spellCheck`, and author-supplied ARIA descriptions. Native keyboard, paste, composition, and focus handlers also belong to the editor. Calling `preventDefault()` in `onKeyDown` or `onPaste` skips the corresponding component action. The component owns the textarea's geometry, change handlers, and validation ARIA. Control draft length through validation to preserve the complete text of a rejected batch.

The list and draft can each be controlled independently. Provide either the controlled value or the initial default for each axis. A controlled list accepts a proposal by committing the same ordered values in the event's first React update. Confirmation clears an unchanged draft and announces success. An owner can keep or replace the draft in the same update. A refused proposal preserves the current draft, including a composed paste when the draft owner accepts it. Later updates are ordinary prop changes.

`value` and `defaultValue` accept prepared strings. Display and form data keep the first exact occurrence and skip blank or multiline entries. Case and internal whitespace are significant. Programmatic prop changes and form resets leave the change callbacks silent.

## Accepting and editing

Enter, Add, and an LF/CRLF paste attempt a batch. The paste replaces the current selection before the combined text is parsed. The field trims the edges of each line, skips blank lines, normalizes the remaining candidates, checks exact duplicates and application validation, then checks that the entire batch fits. A normalized value must contain text on one line. A rejection accepts zero values and keeps the entire draft, with the source line number or available capacity in the feedback. The user can undo a retained paste with the editor's usual shortcut. A single-line paste is ordinary text editing. Shift+Enter inserts a newline. Blur preserves the draft.

Tab reaches the editor and then Add when available. A backward arrow at the start of the editor, or Backspace in an empty editor, focuses the last remove action. Arrows move across the accepted order, mirrored in RTL. Home and End go to the first and last action. Escape returns to the editor. Forward after the last action also returns to the editor. Tab and Shift+Tab continue from the editor's position. Enter, Space, Delete, or Backspace on a remove action removes one tag. Held keys leave the other tags in place. After keyboard removal focus moves to the next surviving tag, then the previous one, then the editor. Pointer removal and Add return to the editor.

The editor uses a keyboard-only outer focus contour. Add and remove actions have their own inset focus indicators. Accepted values wrap around complete text. The draft expands to the width of the field on the first newline or soft wrap and stays expanded until cleared or accepted. After four visible lines the textarea scrolls, with Add beside its last visible line. Long translations of Add shorten visually when needed and retain the full accessible name. The field follows the active theme, including Overlay material, forced colors, and reduced motion.

The compact inner action and tags follow the field's corner radius. On fine pointers, the nominal single-row heights are 30, 40, and 48 px for S, M, and L. Touch targets grow to 44 px. The accepted collection wraps and grows with the number and length of values.

## Form behavior

- `new FormData(form).getAll(name)` returns the accepted strings in order. An empty list contributes zero entries. The draft stays in the editor.
- A draft with non-whitespace text blocks ordinary native submission. A required field also needs at least one accepted value. FormField keeps its label and descriptions while the field shows its current error. For aggregate validation call `form.checkValidity()` or `form.reportValidity()`. The latter focuses the first invalid field.
- A completed native form reset restores each local default independently. Controlled values stay with their owners. Cancelling the reset or dispatching a synthetic reset event preserves the draft, list, and feedback. During loading, accepted values and native validation remain active. The draft stays editable, while Add and removal pause until loading ends. The spinner shares the inline end and vertical midpoint of the Add label box. The action keeps its width and stays beside the bottom row of the editor viewport, just before a visible scrollbar.
- Read-only mode projects accepted values as selectable lines, with any saved draft separately labeled. It submits the accepted list and skips field validation. A disabled field or disabled fieldset excludes the field from submission and validation. The first legend follows the platform's normal fieldset exception.
- Server-rendered accepted values are available to FormData immediately. Editable fields allow early typing and hold ordinary form submission until connected. Submit again after hydration. Explicit native validation bypasses such as `noValidate` keep their browser behavior.

## Localized copy

Pass `messages` to override `add`, `addLabel`, `placeholder`, `emptyReadOnly`, `unaddedDraft`, `limitReached`, `pendingDraft`, `required`, and `invalidNormalized`. The formatters are `removeLabel(value)`, `added(count)`, `removed(value)`, `duplicate(value)`, `invalidLine(line, reason)`, `limitExceeded(max, remaining)`, and `atCapacity(count, max)`. The visible Add text stays part of its accessible name. Localize any validation reason returned by the application as well.
