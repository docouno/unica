# TreeView

A `TreeView` requires an accessible name via a string `label`, `aria-label`, or `aria-labelledby` (passing an interactive `ReactNode` as `label` requires pairing it with `aria-label` or `aria-labelledby`). It accepts `children`, optional `actions`, `truncate` (`false` by default; set `true` to clamp row labels to a single line with ellipsis), `emptyContent`, and `messages` (`emptyTree`, `emptyBranch`). `value` and `expandedValues` are independent. `defaultExpandedValues` establishes the initial open branches and `onExpandedValuesChange` proposes the next array of keys. `TreeItem` takes `value`, `label`, optional `icon`, `expandedIcon`, `count`, `disabled`, and nested items. `branch` marks a known empty folder. The tree ref points to its root `div` even when empty. An item ref points to its focusable `treeitem`.

```tsx
import { TreeItem, TreeView } from "@docouno/unica";

export function ProjectFiles() {
  return (
    <TreeView label="Documents" defaultExpandedValues={["manuals"]}>
      <TreeItem value="manuals" label="Manuals">
        <TreeItem value="installation" label="Installation" />
      </TreeItem>
      <TreeItem value="archive" label="Archive" branch />
    </TreeView>
  );
}
```

`TreeView` accepts `onValueChange(value)`, `onActivate(value)`, and `formatCount(count)`. A new local selection proposes the value before activation. Activating the same item reports activation again. Use `onActivate` to navigate and update [AppShellStage](app-shell.md) `navigationKey` after the transition. The tree reads item declarations, arrays, and fragments on the server. Keep each `TreeItem` directly in its declared hierarchy.

| Input in the tree              | Result                                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Tab                            | Enters at one visible row, initially the visible selection or the first row. The next Tab leaves the tree.                           |
| Up / Down, Home / End          | Move focus through visible rows, stopping at the ends.                                                                               |
| Right / Left in LTR            | Right expands a branch or moves to its first visible child. Left collapses a branch or moves to its parent. RTL reverses these keys. |
| Type a label prefix            | Moves focus to a matching visible row.                                                                                               |
| Enter, Space, or a label click | Selects and activates the row. The folder icon focuses and toggles the branch independently.                          |

The selected tree item has `aria-selected`. Arrow keys and typeahead can inspect a disabled row and the visible children of a disabled branch. Selection, activation and changes to expansion are unavailable throughout that branch. When the focused item is removed or hidden, focus goes to a surviving visible ancestor or neighbor. An emptied tree has a named, programmatically focusable root. The tree leaves focus on an unrelated control.

Use [NavList](nav-list.md) for destinations with native links and a regular Tab sequence.

Each open folder has its own guide below the folder icon. Short branches end before the child highlight. The final branch curves into the last row. Files and folders share one leading slot. Each level adds 26px with a fine pointer or 30px on a coarse pointer. The folder icon shows the open or closed state. A custom `icon` stays in place in both states unless you supply an `expandedIcon`. Hovering an enabled branch reveals the chevron in the same slot. Hovering the icon highlights its own target. Touch users tap the folder icon directly. The same geometry applies to multiline labels and virtualized rows, including in RTL. Deep branches keep their indentation and can scroll horizontally inside a narrow tree. During a drag, hold near either side of the tree to scroll toward a hidden branch.

## Large trees

Set `virtualized` on TreeView to keep a bounded, scrollable tree below its heading. Set the height on the tree with `style` or `className`. It defaults to 384px capped at 60vh. Virtualized rows use a measured single-line step with truncation. Keep the standard row geometry. The default tree retains its multiline labels and full expanded DOM.

Use stable values across reparenting. Keep large declarations stable between updates. The tree computes navigation from all expanded nodes, mounts the visible window, its ancestors and focus target, and exposes the logical level, sibling position and sibling count. Home, End and prefix search reach unmounted rows. Setting a new `value` reveals it without moving focus out of the editor. If ancestors are closed, the tree proposes their expansion. A controlled owner must apply that proposal to make the value visible. The same [windowing mechanism](../concepts/virtualization.md) is available to custom collections.

## Moving a subtree

```tsx
import { TreeItem, TreeView } from '@docouno/unica';
import { useTreeDrag, type TreeMove } from '@docouno/unica/dnd';

export function Files({ move }: { move: (request: TreeMove) => void }) {
  const drag = useTreeDrag({ order: 'manual', onMove: move });
  return (
    <TreeView label="Files" virtualized drag={drag}>
      <TreeItem value="draft" label="Draft" />
      <TreeItem value="folder" label="Research" branch />
    </TreeView>
  );
}
```

In the default sorted order a pointer over a folder targets that folder. Over a document it targets its parent. Only the destination folder is highlighted. Dropping into the empty area below the last row moves an item to the top level and highlights the tree. The proposal is `{ id, parentId }` with a null parent ID for the top level. Manual order uses folder centers and the top and bottom edges and provides `beforeId`, the next sibling after removing the source, or null for the end. Dropping after an expanded folder places the item after the whole subtree. An After marker on the folder keeps this boundary visible even when the last descendant is offscreen. Use `canDrag(id)` for source permissions, `canMove(move)` for destination rules, and `disabled` to turn movement off. A node cannot move into itself, its descendants or a disabled branch.

Drag a row, or hold it on a touch screen and slide it to its destination. A click or tap activates the row. A click on a folder icon toggles expansion. Dragging can start anywhere on the row, including the icon. Tree rows suppress text selection. A translucent copy follows the original contact point and retains the icon, title and optional count across destinations. A filled folder marks an inside drop with a pointer. Keyboard moves and forced colors retain the placement outline. Pausing inside a closed folder temporarily expands it. Control + Space starts a keyboard move on the focused row without adding a Tab stop. Up and Down visit visible rows, with the root above the first row. Left and Right cycle through placement zones in reading direction. Enter or Space requests the move. Escape and Tab cancel temporary expansion. During a keyboard move you can also click a destination. For a single-pointer alternative without dragging, an application can expose the parent or position in its record editor.

The application owns the accepted hierarchy, persistence and result announcement. Validate the latest permissions and order before applying a request. Handle a filtered-out source with an appropriate focus fallback.
