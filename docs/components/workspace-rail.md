# Workspace Rail

Use `AppShellLeftRail` for top-level workspace destinations. Give it an accessible name with `aria-label` or `aria-labelledby`. Provide an optional `brand` and put utility destinations in `footer`. Both `children` and `footer` accept nodes or a function receiving the current presentation, `'rail'` or `'navigation'`.

```tsx
import { AppShellLeftRail, AppShellRailItem, Icon } from "@docouno/unica";
import { BookOpenIcon, GearSixIcon } from "@phosphor-icons/react/ssr";

export function WorkspaceDestinations() {
  return (
    <AppShellLeftRail aria-label="Workspace sections">
      <AppShellRailItem leading={<Icon icon={BookOpenIcon} usage="slot" size="m" />} label="Library" active asChild>
        <a href="/library" />
      </AppShellRailItem>
      <AppShellRailItem leading={<Icon icon={GearSixIcon} usage="slot" size="m" />} label="Preferences" asChild>
        <a href="/preferences" />
      </AppShellRailItem>
    </AppShellLeftRail>
  );
}
```

## Rail items

Give each `AppShellRailItem` a string `label` and one passive `leading` element (`ReactElement`). Use an [Icon](icon.md) with `usage="slot" size="m"` or an [Avatar](avatar.md) with `size="xs" alt=""`. The 24×24px frame is inert and hidden from assistive technology. The host supplies the accessible name and the only tab stop.

The default host is a native `button` with `type="button"`. Enter and Space activate it. For navigation, pass `asChild` and a single anchor or router component that forwards props, children and its ref to an anchor. The item supplies the link content. For a native anchor, set `href` on the item or its child. The child takes precedence. Its ref points to the actual button or anchor. `active` sets `aria-current="page"` by default. `disabled` disables the button or renders an unavailable link without a URL or tab stop, including for a router destination.

`AppShellLeftRail` supplies the presentation unless you override `mode`. In `rail` mode, the item has a 36×36px target (44×44px for coarse pointers) and a [Tooltip](tooltip.md) showing the label and optional `shortcut` string. `tooltipSide` accepts `start` or `end` (default). In `navigation` mode, the full-width row shows the label, shortcut and optional `badge` in order. A text or numeric badge also contributes to the default accessible name on the rail.

Pass `footer={<AccountItem />}` to `AppShellLeftRail` to open account details in a [Popover](popover.md). The same button works in both presentations. In compact Navigation, Escape returns focus to Account. Press Escape again to return to the Navigation opener.

```tsx
import {
  AppShellRailItem, Avatar, Popover, PopoverBody, PopoverClose,
  PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger,
} from '@docouno/unica';

export function AccountItem() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <AppShellRailItem
          label="Account"
          leading={<Avatar size="xs" alt="" name="Project editor" src="/account/photo" />}
        />
      </PopoverTrigger>
      <PopoverContent size="s" width="s" side="end">
        <PopoverHeader>
          <PopoverTitle>Account details</PopoverTitle>
          <PopoverClose />
        </PopoverHeader>
        <PopoverBody>Signed in as a project editor.</PopoverBody>
      </PopoverContent>
    </Popover>
  );
}
```

When the rail shares Navigation with an aside, open **Workspace sections** to reach its destinations. The chevron sits at the trailing edge of the native disclosure. When Navigation holds the rail alone, its destinations are immediately visible.

The frame chooses the presentation from its own width. Set `mode` on an isolated `AppShellRailItem` to inspect either presentation. See the [AppShell breakpoints](app-shell.md#docks-and-compact-panels) for the combined layout.
