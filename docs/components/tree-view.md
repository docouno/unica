# TreeView

A `TreeView` requires an accessible name via a string `label`, `aria-label`, or `aria-labelledby` (passing an interactive `ReactNode` as `label` requires pairing it with `aria-label` or `aria-labelledby`). It accepts `children`, optional `actions`, `truncate` (`false` by default; set `true` to clamp row labels to a single line with ellipsis), `emptyContent`, and `messages` (`emptyTree`, `emptyBranch`). `value` and `expandedValues` are independent. `defaultExpandedValues` establishes the initial open branches and `onExpandedValuesChange` proposes the next array of keys. `TreeItem` takes `value`, `label`, optional `icon`, `count`, `disabled`, and nested items. `branch` marks a known empty folder. The tree ref points to its root `div` even when empty. An item ref points to its focusable `treeitem`.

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
| Enter, Space, or a label click | Selects and activates the row. The disclosure caret focuses and expands or collapses the row independently.                          |

The selected tree item has `aria-selected`. Arrow keys and typeahead can inspect a disabled row and the visible children of a disabled branch. Selection, activation and changes to expansion are unavailable throughout that branch. When the focused item is removed or hidden, focus goes to a surviving visible ancestor or neighbor. An emptied tree has a named, programmatically focusable root. The tree leaves focus on an unrelated control.

Use [NavList](nav-list.md) for destinations with native links and a regular Tab sequence.
