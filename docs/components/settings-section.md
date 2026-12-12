# SettingsSection and SettingsGroup

Use `SettingsSection` for a named section of a page and `SettingsGroup` for the layout of related rows or fields. Either component works alone. A table with its own frame can go directly inside the section.

```tsx
import { useId } from 'react';
import { Button, Input, SettingsGroup, SettingsRow, SettingsSection } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function WorkspaceSettings() {
  const nameId = useId();

  return (
    <form method="post" action="/workspace">
      <SettingsSection
        title="Workspace"
        description="Members see this name in the directory."
        action={<Button type="submit">Save</Button>}
      >
        <SettingsGroup>
          <SettingsRow label="Name" controlId={nameId}>
            <Input id={nameId} name="workspace" defaultValue="Design" required />
          </SettingsRow>
          <SettingsRow label="Plan">Team</SettingsRow>
        </SettingsGroup>
      </SettingsSection>
    </form>
  );
}
```

## Props and structure

| Part | Prop | Behavior |
| --- | --- | --- |
| `SettingsSection` | `title` | Required `ReactNode`. The visible heading names the `section` through `aria-labelledby`. |
| | `level` | `HeadingTag` from `h1` through `h6`, default `h2`. The heading keeps the `heading-s` size. |
| | `description`, `action` | Optional `ReactNode` slots for supporting text and a trailing action. The action wraps below the text when space runs out. |
| | `children` | Optional `ReactNode` below the header, separated by 16px. |
| `SettingsGroup` | `children` | Required `ReactNode`. Each direct child element forms a row or grid item. |
| | `layout` | `SettingsGroupLayout` accepts `rows` (default) or `fields`. |

`SettingsSectionProps` accepts native `section` attributes and a `Ref<HTMLElement>`. The section owns its accessible name. `SettingsGroupProps` accepts native `div` attributes and a `Ref<HTMLDivElement>`.

In `rows`, one frame surrounds the group. Each row has 12px of block padding and 16px of inline padding. Dividers appear only between visible rows. Omit a row, return `null`, or set `hidden` on its root to remove it from the spacing and divider sequence. [SettingsRow](property-row.md) aligns the control and links the label to its matching ID.

## Independent fields

Use `layout="fields"` inside a page form or a [Modal](modal.md) body. The grid has no frame. Each column takes at least 14rem where possible, with 16px between columns. A narrower group fits a single field to the available width.

```tsx
import { FormField, Input, SettingsGroup } from '@docouno/unica';

export function ContactFields() {
  return (
    <SettingsGroup layout="fields">
      <FormField label="Email" required>
        <Input type="email" name="email" />
      </FormField>
      <FormField label="Phone">
        <Input type="tel" name="phone" />
      </FormField>
    </SettingsGroup>
  );
}
```

[FormField](form-field.md) associates each label, description and validation message with its editor. The section and group add no tab stops. Native controls keep their IDs, names, refs and form association through reflow. The application supplies the form and handles submission, validation and reset. In a dialog, Escape closes an open [Select](select.md) first, then the modal on the next press.
