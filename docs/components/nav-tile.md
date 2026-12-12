# NavTileGroup and NavTile

Use a `NavTileGroup` for related destinations on an overview page. Each `NavTile` is one full-size link. Use [Tabs](tabs.md) to switch panels within the same page.

```tsx
import type { ComponentPropsWithRef } from 'react';
import { Icon, NavTile, NavTileGroup } from '@docouno/unica';
import { BellIcon, UsersIcon } from '@phosphor-icons/react';
import '@docouno/unica/styles.css';

function Destination({ to, ...props }: { to: string } & ComponentPropsWithRef<'a'>) {
  return <a {...props} href={to} />;
}

export function WorkspaceLinks() {
  return (
    <NavTileGroup label="Workspace settings">
      <NavTile
        href="/settings/members"
        title="Members"
        leading={<Icon icon={UsersIcon} usage="slot" size="l" />}
        detail="0 pending invitations"
        aria-current="page"
      />
      <NavTile
        asChild
        title="Notifications"
        leading={<Icon icon={BellIcon} usage="slot" size="l" />}
        detail="Choose which updates to receive"
      >
        <Destination to="/settings/notifications" />
      </NavTile>
    </NavTileGroup>
  );
}
```

## Props and destinations

| Part | Prop | Behavior |
| --- | --- | --- |
| `NavTileGroup` | `label`, `aria-label`, `aria-labelledby` | Provide a name for the `nav`. The string `label` supplies an accessible name without displaying a heading. Use `aria-labelledby` for an existing visible heading. |
| | `compact` | Optional `"leading"` or `"detail"`. Keep a short set in one row and choose which supporting slot stays visible at narrow widths. |
| | `children` | Required `ReactNode`. Place tiles directly in the group's list. |
| | `ref` | `Ref<HTMLElement>` on the `nav`. |
| `NavTile` | `title` | Required string. The visible title names the link. |
| | `leading` | Required passive `ReactElement` in a 24px frame, hidden from assistive technology. |
| | `detail` | Optional `ReactNode` below the title. Describes the link alongside any `aria-describedby` references. Include units with counts, including zero. |
| | `href` | A string URL for the native anchor. Omit `children` in this mode. |
| | `asChild` | Set to `true` and supply one anchor or router component as `children`. Put the destination on that child and omit `href` on the tile. |
| | `aria-current` | Set `"page"` on the matching link. Omit it on every tile when no route matches. |
| | `ref` | `Ref<HTMLAnchorElement>` on the link inside the list item. |

`NavTileGroupProps` accepts native navigation attributes and reserves `role` and `tabIndex`. `NavTileProps` passes anchor attributes and events to the link. The tile owns the link role and accessible name. Each tile requires a working destination. For `target="_blank"`, the link includes `noopener noreferrer` in `rel`.

With `asChild`, forward all supplied props, children and the React 19 ref to one real anchor. The tile supplies its contents and combines classes and refs. The child's event handler runs first and can call `preventDefault()` to skip the tile's handler.

## Navigation and layout

Tab visits each link once. Enter follows it. Keep modifier clicks, the context menu and copying the address available in router integrations. Place other links, buttons and form controls outside the tile. Updating `aria-current` keeps focus in place.

By default, the group wraps into columns of at least 13rem where space permits, with 8px between tiles. Each tile grows from 60px to fit wrapped text. All titles use the primary foreground. The current page uses the hover background and stronger icon and detail colors. Hovering another link preserves that difference. In forced colors the current link has a 2px border on all sides. Keyboard focus adds a separate 2px outline.

## Short rows

Use `compact` for two or three peer pages with short titles. The row uses 12rem minimum columns. Below **38rem of group width** it centers the titles, reduces the gap to 4px and gives each link at least 64px of height.

- `compact="leading"` keeps the icon above the title. Supporting text remains available through `aria-describedby`. Use this for optional context.
- `compact="detail"` keeps the detail below the title. Choose this when a count, zero value or status must remain visible. A tile with no detail keeps its icon.

Extra-long labels can scroll within the row. The focused or current link is brought into view without scrolling the page. For directories, long titles or descriptions that must stay visible alongside icons, omit `compact`.

Pair a short row with [SectionNavTrigger](section-layout.md#compact-page-choice) when a second navigation level names the page below it.
