# Workspace Rail

Use `AppShellLeftRail` for top-level workspace destinations. Give it an accessible name with `aria-label` or `aria-labelledby`. Provide an optional `brand` and put utility destinations in `footer`. Both `children` and `footer` accept nodes or a function receiving the current presentation, `'rail'` or `'navigation'`.

```tsx
import { AppShellLeftRail, AppShellRailItem } from "@docouno/unica";
import { BookOpenIcon, GearSixIcon } from "@phosphor-icons/react/ssr";

export function WorkspaceDestinations() {
  return (
    <AppShellLeftRail aria-label="Workspace sections">
      <AppShellRailItem icon={BookOpenIcon} label="Library" active asChild>
        <a href="/library" />
      </AppShellRailItem>
      <AppShellRailItem icon={GearSixIcon} label="Preferences" asChild>
        <a href="/preferences" />
      </AppShellRailItem>
    </AppShellLeftRail>
  );
}
```

`AppShellRailItem` requires `icon` and `label`. It accepts `active`, `disabled`, `badge`, `shortcut`, `asChild`, `mode`, and `tooltipSide` (`'start' | 'end'`, default `'end'`). It renders a button by default and sets `aria-current="page"` when active. Use `asChild` for an application link. A disabled slotted destination renders an anchor without a URL.

The icon rail presents 36px targets and exposes labels in tooltips. On narrow screens the same items appear in Navigation as labelled rows. When the rail shares Navigation with an aside, open **Workspace sections** to reach its destinations. The chevron sits at the trailing edge of the native disclosure. When Navigation holds the rail alone, its destinations are immediately visible.

The frame chooses the presentation from its own width. Set `mode` on an isolated `AppShellRailItem` to inspect either presentation. See the [AppShell breakpoints](app-shell.md#docks-and-compact-panels) for the combined layout.
