# SectionLayout

Use `SectionLayout` to place local navigation beside a section's content. The layout responds to its own width, so it can stack inside a narrow workspace even on a wide screen.

```tsx
import { NavItem, NavList, SectionLayout, SettingsSection } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function AccountPage() {
  return (
    <main>
      <h1>Account</h1>
      <SectionLayout
        navigation={
          <NavList label="Account pages" value="plan">
            <NavItem value="plan" label="Plan" href="/account/plan" />
            <NavItem value="billing" label="Billing" href="/account/billing" />
          </NavList>
        }
      >
        <SettingsSection title="Plan">
          <p>Your plan includes 20 seats.</p>
        </SettingsSection>
      </SectionLayout>
    </main>
  );
}
```

## Props and layout

`SectionLayoutProps` accepts native `div` attributes.

| Prop | Type | Behavior |
| --- | --- | --- |
| `navigation` | `ReactNode` | Optional local navigation. Also accepts `(close: () => void) => ReactNode` for explicit dismissal after a selection. Supply a named [NavList](nav-list.md) or your own labeled `nav`. |
| `children` | `ReactNode`, required | Content following the navigation. Uses the full width when navigation is omitted. |
| `ref` | `Ref<HTMLDivElement>` | The outer container that determines the layout. |

At 42rem and above, navigation occupies a 10–12rem column at the inline start. Below 42rem, it occupies a full row above the content. Both arrangements use a 24px gap.

In the default layout, navigation comes first in reading and Tab order, including in RTL. Resizing keeps the same links and controls mounted, preserving focus and input drafts. The page supplies the `main` landmark and current route. Each form retains its own controls, submission and reset behavior.

Both columns scroll together in normal flow. In [AppShell](app-shell.md#geometry-and-scrolling), the document or contained canvas scrolls all the way to the last link and field. The shell handles the global Navigation panel and its focus return independently.

## Compact page choice

When the heading names the active page, place one `SectionNavTrigger` inside it. In a narrow section the heading becomes a button with a chevron. On wider layouts it renders the title as plain content beside the usual rail. With no trigger, the navigation continues to stack. With no navigation, the title stays plain.

```tsx
import { useState } from 'react';
import { NavItem, NavList, PageHeader, SectionLayout, SectionNavTrigger } from '@docouno/unica';

export function AccountSettings() {
  const [page, setPage] = useState('Profile');
  return (
    <SectionLayout
      navigation={(close) => (
        <NavList
          aria-label="Account"
          value={page}
          onActivate={(value) => {
            setPage(value);
            close();
          }}
        >
          <NavItem value="Profile" label="Profile" />
          <NavItem value="Security" label="Security" />
        </NavList>
      )}
    >
      <PageHeader title={<SectionNavTrigger label="Account pages">{page}</SectionNavTrigger>} />
      <p>{page === 'Profile' ? 'Public information' : 'Signed-in devices'}</p>
    </SectionLayout>
  );
}
```

| `SectionNavTriggerProps` | Behavior |
| --- | --- |
| `children` | Required passive inline content naming the current choice. |
| `label` | Required string naming the navigation dialog. |
| `closeLabel` | Optional translation of the close button label. |
| `compactOnly` | Set to `true` for a standalone button that appears only in compact mode. Place it outside the heading when the choice is a scope such as a team or project. |
| `ref` | `Ref<HTMLButtonElement>` for the compact button. |

Below 42rem, Tab reaches the button and Enter or Space opens a named [Popover](popover.md). Escape or the close button returns focus. Following a native link in the same context dismisses the panel. Modified clicks, downloads and canceled events leave it open. For buttons and router-managed links, call `close()` on confirmed navigation.

The navigation mounts in one place at a time. Store the selected page and any expansion state that must survive dismissal above the panel. Resizing keeps fields and drafts mounted. Focus moves from a disappearing rail to the trigger, or from the trigger or open panel to the current or first available destination. When a route replaces the whole page, the application places focus on the new page. In a scrolling canvas with classic scrollbars, reserve space with `scrollbar-gutter: stable` on the scroll container to keep the threshold independent of content height.
