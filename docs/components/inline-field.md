# InlineField

InlineField is a short plain-text value with an explicit editing action. The compact PropertyRow treatment places several such values next to their property names. It also accommodates passive values and ordinary ghost fields such as Select.

## Layout and states

On touch screens, reserve at least 44 px of height for the value in both reading and editing modes. In two-column rows, center short labels against the control up to the height of a 44 px touch target plus its borders. Keep longer values aligned near the start of the label and let multiline labels grow.

Fit the read control to the text within the available column. Keep the text and hover layer as compact as the ghost editor. Show a trailing pencil on coarse pointers to identify the action without hover. Align the text with the small ghost field inset and grow the control for wrapped values. A blank value uses the supplied add prompt. Hover adds the inherited neutral ghost feedback. Keyboard focus adds the same neutral layer and an outer outline. When unavailable, use disabled ink and omit the pencil. Read-only text stays readable and selectable. A coarse pointer gets an activation target of at least 44 × 44 px.

Opening replaces the value with a small automatic-width ghost Input in the same slot. The read button and editor share the empty prompt and a four-character minimum plus padding and borders. Let the editor grow with the draft up to the column width. Use automatic width for adjacent ghost pickers so their actions follow the value. Place the caret at the end on activation. Values wrap in reading mode. The draft stays single-line.

The compact PropertyRow uses a 26% label column clamped between 5 and 8 em and the remaining space for values, with an 8 px column gap and 12 px panel gutters. All value slots share one logical starting line. Labels and long values can wrap inside their columns. Space rows 4 px apart. Descriptions span both columns below the pair. Below 220 px, stack the label, value and description. Labels and descriptions stay associated with the control in both modes. Keep the ordinary SettingsRow layout for settings.

## Interaction and focus

| Input                                     | Result                                                                                                      |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Tab to the value                          | Focus its read button and keep the value visible.                                                           |
| Click, Enter or Space on the read button  | Open and focus the editor.                                                                                  |
| Enter in the editor                       | Request the changed text once and return to the read button. Preserve the enclosing form.                   |
| Tab, Shift+Tab or pointer focus elsewhere | Request the changed text once and follow the new focus destination.                                         |
| Escape in the editor                      | Discard the draft and restore focus to the read button. Inside a Drawer this Escape belongs to the field.   |
| IME composition                           | Let the IME handle Enter and Escape while composing.                                                        |
| Owner declines                            | Render the most recent accepted value.                                                                      |
| Owner replaces the value during a draft   | Discard the obsolete draft and return to reading. If focus was in the editor, return it to the read button. |

Preserve the accepted string, including leading and trailing spaces and an empty string. Settings, validation policy and storage stay with the application. A named field submits one accepted value and keeps the draft separate. Disabled fields are excluded. Native form reset discards drafts without a change request. If a reset button's pointer activation blurs the editor before reset, successful reset takes precedence over that blur. Tab to reset is an ordinary focus exit. Direct successful reset restores read focus only if the editor still held focus.

## Usage

Use `value` with `onCommit(next)` to control the accepted value or initialize it with `defaultValue` (default `''`). Supply a localized `label` and optional `placeholder` (default `Add value`). The active button or editor carries `id`, `aria-labelledby` and `aria-describedby`. The ref addresses the wrapper. `name` and optional `form` bind the accepted value to a form. `readOnly` renders selectable text and `disabled` prevents editing.

```tsx
import { InlineField, PropertyRow } from '@docouno/unica';

<PropertyRow layout="compact" label="Title" description="Shown on the cover">
  {({ id, labelId, descriptionId }) => (
    <InlineField id={id} label="Title" aria-labelledby={labelId}
      aria-describedby={descriptionId} name="title" defaultValue="Field notes" />
  )}
</PropertyRow>
```

## Workbench examples

- [Neighboring properties](/?item=inline-field&tab=compositions&block=properties) offers 260 and 300 px widths, actual ghost Select and a control for owner refusal. Compare the long, short, empty and read-only values.
- [Cancel inside a drawer](/?item=inline-field&tab=states&block=drawer) lets you verify both Escape actions.
- [Document inspector](/?item=inline-field&tab=compositions&block=inspector) pairs the editors with splitter and assigned tags. [Tag actions and picker](/?item=tag&tab=compositions&block=tag-picker) demonstrates the linked and removable assignments together.
