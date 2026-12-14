# FloatingToolbar

Use a compact formatting toolbar when an editor has an active text selection. The editor owns the document, the selection and the actions available in that context. It supplies the current bounds of the intended text range in viewport coordinates.

## API

Pass `label`, a stable array of actions (`id`, `icon`, `label` and optional `disabled`, `pressed`, `separatorBefore`), and `onAction(id)`. The ref points to the toolbar div. Inline rendering is available without an anchor. For a floating selection, supply `open` and an `anchor` with the real `editor` element and `getAnchor()` returning a current viewport rectangle or null. An optional `bounds` element restricts placement. Rerender after a model selection change.

The host captures the target, enters the toolbar from its keyboard shortcut by focusing the button with `tabindex="0"`, and restores a valid range on application or `onEscape`. Close on `onExit` without stealing focus. The host should also end a session when focus leaves both editor and toolbar, or when document ownership changes.

```tsx
import { FloatingToolbar } from '@docouno/unica';

<FloatingToolbar label="Formatting" actions={actions} open={hasSelection}
  anchor={{ editor, getAnchor: readSelectionRect }}
  onAction={applyFormatting} onEscape={restoreSelection} onExit={dismiss} />
```

The toolbar occupies one horizontal row. A short vertical divider can separate related sets of commands. Small ghost icon buttons with accessible names sit on the shared floating surface. Each toggle exposes its pressed state. A command such as Clear formatting runs once and has no pressed state. Disabled commands stay visible in their original positions. Use the same materials, inset, radius and focus treatment as the surrounding control system. The toolbar opens on the preferred side of the selection with a small gap, chooses the opposite side when that leaves more room, and stays within the visible edges. The example uses the first line of a multiline selection as its anchor. Another editor can choose the nearest line to the focus end. The panel follows changes to the chosen rectangle and closes when the target disappears or leaves the visible editor. Its response is immediate.

Selecting text leaves focus in the editor. The first available command is the toolbar's single Tab entry. Left and Right move to the next available command in visual order, including in RTL, and stop at either end. Dividers and disabled controls are skipped. When the toolbar is wider than the available space, scroll the focused command into view within the row. The editor example binds F8 locally to enter the toolbar. A pointer click and a keyboard activation apply the same command once to the saved range. Focus returns to the editor with the resulting text selected.

Escape cancels the session and restores focus and the previous selection. Restoring that selection keeps the toolbar closed until the editor reports a new selection or the user requests toolbar entry again. An outside click or Tab away keeps the focus destination. When editing inside a dialog, Escape closes the toolbar first. If the editor changes documents, discard the previous selection before running another command.

Playground and the live examples use a browser editable element and native formatting commands owned by the demo editor. The States matrix pins selection and command appearance for side-by-side inspection. The scrolling and dialog examples exercise real anchoring, focus and dismissal.
