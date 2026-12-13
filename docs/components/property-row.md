# PropertyRow and SettingsRow

`SettingsRow` pairs a setting with its control. `PropertyRow` uses the same layout for an inspector value or compact editor. Both accept `label`, `children`, `description`, `descriptionId`, `controlId`, and a `status` slot next to the label. Their refs point to the row `div`. Provide a `controlId` to render a native label and give the actual editor that ID. A static value needs only a text label. For a composite editor, put an ID on the visible label and reference it with `aria-labelledby` on the focusable control or group. Set `aria-describedby` on the editor for help or validation messages.

```tsx
import { useId } from "react";
import { Input, PropertyRow } from "@docouno/unica";

export function RevisionTitle() {
  const field = useId();
  const help = useId();
  return (
    <PropertyRow
      label="Revision title"
      controlId={field}
      description="Shown in the revision history."
      descriptionId={help}
    >
      <Input
        id={field}
        name="revisionTitle"
        aria-describedby={help}
        variant="ghost"
      />
    </PropertyRow>
  );
}
```

Each row measures its own width. With two columns, the control gets 44% of the width and a 16px gap separates it from the label. Below 248px, or below 285px with a description, the control stacks below with an 8px gap and a 220px maximum width. Read-only, disabled, validation, submission and reset belong to the editor and its native form.

When an editor lives in an [AppShell inspector](app-shell.md#an-invalid-field-in-a-closed-inspector), associate it with the form in the canvas.

## Compact properties

Set `layout="compact"` on PropertyRow to pair short names and values across a narrow panel. The columns stack below 220 px. A child function receives `{ id, labelId, descriptionId }` of type `PropertyRowControl`. Pass these to the editor as `id`, `aria-labelledby` and `aria-describedby`. A provided `controlId` sets the ID and makes the label a native label. Omit it for passive text and controls that switch element types. See [InlineField](inline-field.md) for the complete pairing. The default layout and SettingsRow keep their ordinary settings geometry.
