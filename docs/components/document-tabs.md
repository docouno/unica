# DocumentTabs

`DocumentTabs` is a named `nav` for open workspace destinations. Use ordinary [Tabs](tabs.md) for a set of peer panels. Supply `items: readonly DocumentTabItem[]`. Each item needs a stable unique `value` and a nonempty `label`. Different documents may share a label. An item's optional `href`, `target`, and `rel` create a native link. Other items use local buttons. `pinned` puts a destination in the leading group and omits its close action. Both groups preserve their supplied order. `dirty` includes unsaved state in the accessible name. The current destination has `aria-current="page"`.

| Prop                                                 | Behavior                                                                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`, `defaultValue`, `onValueChange(value)`      | Control the current document or supply its initial local value. Without a default, the first displayed document starts current. Explicit `null` starts with none. |
| `onAdd(): string \| null \| Promise<string \| null>` | Add the document to `items` and return its key, or return `null` to cancel. In controlled mode also commit the new key as `value`. Omit to hide Add.              |
| `onCloseRequest(value): boolean \| Promise<boolean>` | Commit removal of that value and return `true`, or return `false` to keep it. Omit to hide Close. Delete requests close from a local document button.             |
| `messages`, native nav props, `ref`                  | Override `label`, `add`, `all`, `pinned`, `dirty`, and `close(label)` with `messages`. The ref points to the navigation region.                                   |

The following controlled example keeps list and current key together. It contains only clean, unpinned documents, so closing needs no confirmation.

```tsx
import { useRef, useState } from "react";
import { DocumentTabs, type DocumentTabItem } from "@docouno/unica";

type Session = { items: DocumentTabItem[]; current: string | null };

export function OpenNotes() {
  const nextId = useRef(2);
  const [session, setSession] = useState<Session>({
    items: [{ value: "1", label: "Meeting notes" }],
    current: "1",
  });

  return (
    <DocumentTabs
      aria-label="Open notes"
      items={session.items}
      value={session.current}
      onValueChange={(current) => setSession((s) => ({ ...s, current }))}
      onAdd={() => {
        const value = String(nextId.current++);
        const item = { value, label: `Note ${value}` };
        setSession((s) => ({ items: [...s.items, item], current: value }));
        return value;
      }}
      onCloseRequest={(value) => {
        setSession((s) => {
          const index = s.items.findIndex((item) => item.value === value);
          const items = s.items.filter((item) => item.value !== value);
          const neighbor = s.items[index + 1] ?? s.items[index - 1];
          return {
            items,
            current:
              s.current === value ? (neighbor?.value ?? null) : s.current,
          };
        });
        return true;
      }}
    />
  );
}
```

For dirty documents, the owner can await confirmation in `onCloseRequest`. Give a confirmation [Modal](modal.md) `role="alertdialog"` and focus the safe action on entry. With an accepted close, commit the removal and, if the current document closed, its replacement together. Use the latest displayed order, including pinned items, to choose the next survivor, then a previous one. On cancellation, return focus to the retained initiator. On acceptance, point the modal's `returnFocus` at the stable nav element. This hands focus back to the strip when the confirmation closes, including when removal has already committed.

The command result and the committed list can arrive in either order. The strip reveals and focuses a successfully added document or a surviving neighbor after an accepted close. Closing a background item preserves the current document. Closing the last item focuses Add or, if unavailable, the nav. A command moves focus when its initiator kept focus continuously or its owner handed focus to the nav. After another dialog restores its opener, a late result preserves that focus. If focus leaves the document while a command is pending, the command can still update the selection and leaves focus with the user.

Long and pinned titles are available in tooltips. When the strip overflows, “All open documents” opens a labeled list containing every destination. Opening focuses the current item or the first entry. Selecting a local item reveals and focuses it in the strip. Escape returns to the list button. If that button disappears as the strip widens, focus returns to the current document, then Add, then the nav. Touch and trackpad users can scroll the strip directly.

Place the strip in [AppShellTopRail](app-shell.md) to switch documents across the workspace. The DocumentTabs Workbench page shows inline markers, the overflow list, and a close confirmation.
