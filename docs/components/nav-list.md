# NavList

`NavList` supplies a `nav` around an ordinary list. Give it a visible `label` or an ARIA name. Give each `NavItem` a unique nonempty `value` and a visible `label`. `icon`, `count`, and `disabled` are optional. The list reads item declarations, arrays, and fragments on the server. Keep each `NavItem` directly in its declared hierarchy. Supply `href`, `target`, and `rel` for a native link or omit `href` for a local button. A group has nested items and a disclosure with `open`, `defaultOpen`, and `onOpenChange`. An initially current descendant expands its group by default. Tab follows the links, buttons, and disclosures in order. The current destination has `aria-current="page"`. A group's disclosure changes only that group's visibility. The refs point to the `nav` and each `li`.

```tsx
import { NavItem, NavList } from "@docouno/unica";

export function ProjectNavigation() {
  return (
    <NavList label="Settings" value="access">
      <NavItem value="project" label="Project">
        <NavItem value="access" label="Access" href="/settings/access" />
        <NavItem value="billing" label="Billing" href="/settings/billing" />
      </NavItem>
    </NavList>
  );
}
```

`NavList` accepts `value`, `defaultValue`, `onValueChange(value)`, `onActivate(value)`, and `formatCount(count)`. On a different local destination the root proposes the new value, then reports activation. Activating the same destination reports activation again. Use `onActivate` to request application navigation and change [AppShellStage](app-shell.md)'s `navigationKey` when it succeeds. Native links retain their URL, modifier keys and browsing target. The optional `formatCount` supplies the count's accessible wording, including exact counts above a displayed cap.

When a group closes around its focused descendant, focus returns to a visible disclosure or the list. Use [TreeView](tree-view.md) for a hierarchy that has a single tab stop and arrow-key navigation.
