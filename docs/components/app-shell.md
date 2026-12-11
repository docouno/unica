# AppShell and workspace navigation

`AppShell` frames a workspace around a single canvas. Give it one `AppShellStage`. Add rails for global destinations and actions, and pass an aside to the stage for local navigation or an inspector. `NavList`, `TreeView`, `DocumentTabs`, and the settings rows also work on their own.

## Build a workspace

This example has one `main` landmark. Choosing a local page commits the new content and tells an open Navigation panel to close. Activating the current page also completes navigation.

```tsx
import { useState } from 'react';
import {
  AppShell, AppShellAside, AppShellHeader, AppShellLeftRail, AppShellRailItem,
  AppShellStage, AppShellTopRail, NavItem, NavList,
} from '@docouno/unica';
import { HouseIcon } from '@phosphor-icons/react';
import '@docouno/unica/styles.css';

export function ProjectWorkspace() {
  const [page, setPage] = useState('overview');
  const [revision, setRevision] = useState(0);
  const title = page === 'overview' ? 'Overview' : 'Releases';

  return (
    <AppShell
      topRail={<AppShellTopRail brand="P">Project library</AppShellTopRail>}
      leftRail={
        <AppShellLeftRail aria-label="Workspaces">
          <AppShellRailItem icon={HouseIcon} label="All projects" active asChild>
            <a href="/projects" />
          </AppShellRailItem>
        </AppShellLeftRail>
      }
    >
      <AppShellStage
        navigationKey={revision}
        header={<AppShellHeader><h1>{title}</h1></AppShellHeader>}
        navigation={
          <AppShellAside title="Project">
            <NavList label="Pages" value={page} onActivate={(destination) => {
              setPage(destination);
              setRevision((n) => n + 1);
            }}>
              <NavItem value="overview" label="Overview" />
              <NavItem value="releases" label="Releases" />
            </NavList>
          </AppShellAside>
        }
      >
        <p>{page === 'overview' ? 'Project activity for this week.' : 'Release history.'}</p>
      </AppShellStage>
    </AppShell>
  );
}
```

A standalone frame needs only `<AppShell><AppShellStage>…</AppShellStage></AppShell>`. Omit the top rail for a classic side rail and navigation dock. Provide just a rail or an aside for a smaller workspace. A skip link targets the canvas in server-rendered HTML. When embedding a workspace inside an existing `main`, use `canvasAs="section"` and give the region a useful `canvasLabel`.

| Part and ref target | Props and slots |
| --- | --- |
| `AppShell` · `div` | `children` holds the stage. `topRail` and `leftRail` are optional. `scrollMode` defaults to `document`. `messages` overrides built-in labels. |
| `AppShellTopRail` · `header` | `brand`, `children`, `actions`. Place search or open documents in the middle and workspace commands in `actions`. An omitted brand frees its space. |
| `AppShellLeftRail` · `nav` | Name it with `aria-label` or `aria-labelledby`. `brand` is optional. `children` and `footer` accept content (including `AppShellRailItem`) or a function receiving `'rail'` or `'navigation'`. |
| `AppShellRailItem` · `button` / slotted element | `icon`, `label`, optional `shortcut`, `active`, `badge`, `disabled`, `asChild`, `mode`, and `tooltipSide` (`'start' \| 'end'`, default `'end'`). Automatically adapts from `AppShellLeftRail` context: renders a 36×36 icon trigger with a `Tooltip` in `'rail'` mode and a full-width labeled row with optional shortcut keycap and badge in `'navigation'` mode. Sets `aria-current="page"` when `active`. A disabled slotted destination renders a native anchor without a URL, including when its child is a router link. |
| `AppShellStage` · `div` | `navigation` and `inspector` each take an `AppShellAside` or a component that renders one. `header`, `subbar`, and `children` hold the workspace header, tools, and canvas content. `floatingHeader` enables scroll-progressive floating header chrome. `canvasAs` defaults to `main`. `canvasLabel` names the canvas and `canvasRef` points to it. `navigationKey` accepts a string or number. Resizing props (`navigationResizable`, `navigationWidth`, `defaultNavigationWidth`, `navigationMinWidth`, `navigationMaxWidth`, `onNavigationWidthChange`, `onNavigationResizeEnd`, and matching `inspector*` props) add accessible split-seam resizing. |
| `AppShellAside` · `aside` | `title` accepts text or content such as a tablist. `leading`, `actions`, and `footer` are optional. `bodyLayout` (`'scroll'` default or `'panes'`) lets the aside host either a single scrolling body or multi-pane split containers that manage their own scroll regions. In `panes` layout, the header stays in flow while individual panes scroll. With `floatingHeader`, it becomes sticky when the page or the entire compact sheet owns scrolling. `floatingHeader` floats the aside header over its scrolling body in contained/drawer mode or sticks it at the viewport edge in document mode with scroll-progressive surface lift. `onPresentationChange` reports when the panel and its contents are ready. |
| `AppShellHeader` · `div` | `children` and `actions`. The stage embeds both desktop dock toggles and compact sheet triggers directly inside `AppShellHeader` when present. If `header` is omitted, the stage falls back to a controls row on desktop or a compact trigger bar on narrow viewports. |
| `AppShellSubbar` · `div` | `children` and `actions`. Place page-level filters or formatting controls here to keep them above the canvas. |

Each part accepts a React 19 `ref` and exports a matching `*Props` type. `AppShellPanel`, `AppShellPresentation`, `AppShellRailPresentation`, `AppShellAsideBodyLayout`, and `PanelResizeDetail` name the panel, aside mode, rail mode, aside body layout, and resize gesture details in application state and callbacks. `messages` takes a partial `AppShellMessages` object. Localize `canvas`, `skipToContent`, `navigation`, `inspector`, `workspaceSections`, `resizeNavigation`, `resizeInspector`, and the show, hide and close labels for each side. The application supplies destination names, account controls, and branding.

## Docks and compact panels

Breakpoints use the **shell's own inline size**. A narrow workspace inside a wide page gets the same controls as one on a small screen. Navigation opens at inline start and Inspector at inline end in both reading directions.

| Shell width | Rail | Navigation | Inspector |
| --- | --- | --- | --- |
| 1100px and up | Visible | Dock | Dock |
| 800px to below 1100px | Visible | Dock | Modal panel |
| 540px to below 800px | Visible | Modal panel | Modal panel |
| Below 540px | Inside Navigation | Modal panel | Modal panel |

With only a rail, compact Navigation lists its destinations directly. With both a rail and a navigation aside, “Workspace sections” discloses the rail destinations. An omitted side has no control unless the compact rail needs Navigation. A component can hide its aside and keep a hidden form field mounted. The field still submits its value while the canvas uses the available space.

Both docks start expanded. `AppShellStage` accepts independent `navigationCollapsed`, `defaultNavigationCollapsed`, `onNavigationCollapsedChange` and `inspectorCollapsed`, `defaultInspectorCollapsed`, `onInspectorCollapsedChange`. Use a default for local initial state or pass a value and commit accepted requests in its callback. Desktop dock collapse toggles smoothly animate width and opacity (instantly in Pixel and under `prefers-reduced-motion: reduce`), mark the collapsed dock `inert` and `aria-hidden="true"`, and never animate on initial mount or route transitions when slots appear or disappear. The dock preference survives a round trip through compact mode. A collapsed Inspector releases its space and moves its toggle into the canvas header. Focus follows the toggle when a user collapses the dock.

Enable desktop dock resizing with `navigationResizable` or `inspectorResizable`, controlled or uncontrolled via `navigationWidth` / `defaultNavigationWidth` / `onNavigationWidthChange(width, detail)` / `onNavigationResizeEnd(width, detail)` (`243px` default, `200px`–`420px` default bounds) and `inspectorWidth` / `defaultInspectorWidth` / `onInspectorWidthChange(width, detail)` / `onInspectorResizeEnd(width, detail)` (`296px` default, `240px`–`480px` default bounds). Rendered dock widths clamp dynamically against the live stage inline size to preserve a `240px` minimum canvas budget without overwriting the user's preferred width when space returns. Each expanded resizable dock exposes a vertical `role="separator"` along its inner seam whose `aria-valuemax` reflects the current effective maximum, supporting pointer drag, RTL-aware `ArrowLeft` / `ArrowRight` (`16px` steps, `48px` with `Shift`), `Home` / `End` jumps to bounds, and double-click reset to the default width. For persistent viewport-aware panel sizing across reloads and window resizes, pair `AppShellStage` with `useAdaptivePanelSize` (which inherits from the nearest previously sized viewport bucket instead of resetting to `defaultSize` on unvisited viewports, and plugs directly into `navigationWidth={nav.size}` / `onNavigationWidthChange={nav.onResize}` / `onNavigationResizeEnd={nav.onResizeEnd}`).

When two preferred dock widths exceed the available space, a resize gesture begins at the rendered seam and holds the other dock at its fitted width. A wider stage can restore its preferred width. Keyboard steps and double-click reset report the proposed width synchronously to both callbacks. Each callback receives the gesture `source` (`'pointer' | 'keyboard' | 'reset'`) and the separator’s current `min` and `max` in pixels, including limits imposed by the canvas and the open peer. Pointer moves report proposals through `on*WidthChange`. On pointer release, `on*ResizeEnd` reports the latest width accepted by the owner after fitting it to the current layout.

The hook keeps a panel's preferences in memory while mounted and persists completed gestures in the selected storage backend. Each completed gesture updates its viewport bucket against the latest stored preferences, so successive saves from separate windows keep their respective sizes. Pass `storage: null` for memory-only preferences. A 300ms pointer pause at a learned snap point releases the grip. Dragging away continues from the displayed width and approaching the point again can snap within the same gesture. The separator’s limits also bound the magnetic grip. Reaching either limit releases it immediately. Custom splitters can supply their own limits in the gesture detail or use the hook’s configured bounds. Pass the accepted width to `onResizeEnd(width, detail)`, or call `onResizeEnd()` to commit the last applied size. Updating `min`, `max`, or `snap` preserves the learned widths. `axis` selects the viewport dimension used to look up a bucket. `reset()` uses the latest `defaultSize` for the current viewport.

When `AppShellHeader` is present in compact mode, the stage embeds compact Navigation and Inspector triggers directly inside the header's leading and trailing slots to avoid stacking an extra chrome bar. When `header` is omitted, the stage renders a fallback compact trigger bar.

Compact panels start closed by default. Pass `compactPanel` (`'navigation'`, `'inspector'`, or `null`) and `onCompactPanelChange` to control which one is open. A command that must reveal a field can use these props. After a panel docks, disappears, or completes navigation, accept the reported `null`. A new opening requires a fresh request. `AppShellAside.onPresentationChange` receives `'dock-open'`, `'dock-collapsed'`, `'drawer-open'`, or `'drawer-closed'` after layout and initial focus are settled.

An open compact panel is a native modal dialog in the workspace's document. A single visible outer `AppShellAside` in Inspector puts Close alongside its title, leading content, and actions. A static title, such as `<AppShellAside title="Filters">`, names the dialog and receives initial focus. You can pass a heading element to set its level, and give graphics in the title a text alternative. When the title is empty, has no accessible name, or contains interactive controls such as a tablist, `messages.inspector` names the dialog and focus starts on the sheet surface. Navigation and Inspector slots with custom content or multiple outer asides use the shell's own heading. The first Tab reaches Close, followed by any focusable leading content, title controls, and actions.

The dialog name follows title changes while the editor keeps focus. A graphic that uses `aria-labelledby` can reference a text label in the same aside. If a focused heading disappears, focus moves to the sheet surface.

Escape dismisses the innermost open surface first. Pressing and releasing on the backdrop closes Navigation. Inspector keeps edits open on backdrop interaction. Close and Escape return focus to the available opener. An accepted `navigationKey` change while Navigation is open closes it and focuses the new canvas. Use a committed route key, or a revision as in the example if activating the current route should also close the panel. Modified link clicks and canceled transitions leave that revision alone.

When a focused panel becomes a dock, focus moves to the canvas. When a focused dock becomes a closed panel, focus moves to its compact trigger. Focus already held outside the affected area stays there. A nested modal keeps its draft and focus through resize and the side changes presentation once that modal closes. The same mounted aside fields keep their input values, selection, form ownership, and applicable scroll position across presentations. Reduced motion removes the sheet entry animation.

## Geometry and scrolling

The default document mode lets the page scroll the canvas. For an editor with stationary rails, header and subbar, set `scrollMode="contained"` and give the shell a definite block size, for example `style={{ blockSize: '100dvh' }}`. The canvas and each aside body then scroll independently. Pass `floatingHeader` on `AppShellStage` or `AppShellAside` to float the header over its scroll owner: at rest (`scrollTop === 0`) it stays quiet with no border or shadow, and over `0..28px` of scroll it progressively reveals the active theme's elevated or frosted surface, hairline bottom edge, and shadow. A compact panel scrolls as a whole if less than 96px remains for its body. The shell uses the package's [scrollbar treatment](../concepts/scrollbars.md).

The top rail starts at 46px high. Its 56px brand cell aligns with the 56px side rail. Navigation starts at 243px wide and Inspector at 296px. When both rails meet, the stage has a 1px `--border-subtle` seam with a 14px outer and 13px inner corner in Soft and Frost. It mirrors in RTL and is square in Pixel. Stationary docked surfaces are opaque. The theme steps up in luminance from rail to aside to canvas to card.

| CSS property | Set on | Default | Use |
| --- | --- | --- | --- |
| `--app-shell-inspector-width` | Stage | `296px` | Set the inspector’s default dock width with a CSS length or percentage, for example `24rem`. A width prop takes precedence. The same default applies on double-click reset, subject to the panel bounds and available canvas space. |
| `--app-shell-aside-body-padding` | Aside | `12px 16px` | The default aligns direct `NavList` and `TreeView` labels with the 16px header rail. Set a CSS padding shorthand to specify the exact body insets for all children, including `0px` for sections that own their spacing. A floating header reserves its own height in addition to the top inset. |
| `--app-shell-aside-body-gap` | Aside | `10px` | Set spacing between body children. It follows the aside into compact mode. |

## Navigation lists and trees

`NavList` supplies a `nav` around an ordinary list. Give it a visible `label` or an ARIA name. Give each `NavItem` a unique nonempty `value` and a visible `label`. `icon`, `count`, and `disabled` are optional. Both collections read item declarations, arrays, and fragments on the server. Keep each `NavItem` or `TreeItem` directly in its declared hierarchy. Supply `href`, `target`, and `rel` for a native link or omit `href` for a local button. A group has nested items and a disclosure with `open`, `defaultOpen`, and `onOpenChange`. An initially current descendant expands its group by default. Tab follows the links, buttons, and disclosures in order. The current destination has `aria-current="page"`. A group's disclosure changes only that group's visibility. The refs point to the `nav` and each `li`.

```tsx
import { NavItem, NavList, TreeItem, TreeView } from '@docouno/unica';

export function ProjectNavigation() {
  return (
    <>
      <NavList label="Settings" value="access">
        <NavItem value="project" label="Project">
          <NavItem value="access" label="Access" href="/settings/access" />
          <NavItem value="billing" label="Billing" href="/settings/billing" />
        </NavItem>
      </NavList>
      <TreeView label="Documents" defaultExpandedValues={['manuals']}>
        <TreeItem value="manuals" label="Manuals">
          <TreeItem value="installation" label="Installation" />
        </TreeItem>
        <TreeItem value="archive" label="Archive" branch />
      </TreeView>
    </>
  );
}
```

Both roots accept `value`, `defaultValue`, `onValueChange(value)`, `onActivate(value)`, and `formatCount(count)`. On a different local destination the root proposes the new value, then reports activation. Activating the same destination reports activation again. Use `onActivate` to request application navigation and change the stage's `navigationKey` when it succeeds. Native links retain their URL, modifier keys and browsing target. The optional `formatCount` supplies the count's accessible wording, including exact counts above a displayed cap.

A `TreeView` requires an accessible name via a string `label`, `aria-label`, or `aria-labelledby` (passing an interactive `ReactNode` as `label` requires pairing it with `aria-label` or `aria-labelledby`). It accepts `children`, optional `actions`, `truncate` (`false` by default; set `true` to clamp row labels to a single line with ellipsis), `emptyContent`, and `messages` (`emptyTree`, `emptyBranch`). `value` and `expandedValues` are independent. `defaultExpandedValues` establishes the initial open branches and `onExpandedValuesChange` proposes the next array of keys. `TreeItem` takes `value`, `label`, optional `icon`, `count`, `disabled`, and nested items. `branch` marks a known empty folder. The tree ref points to its root `div` even when empty. An item ref points to its focusable `treeitem`.

| Input in the tree | Result |
| --- | --- |
| Tab | Enters at one visible row, initially the visible selection or the first row. The next Tab leaves the tree. |
| Up / Down, Home / End | Move focus through visible rows, stopping at the ends. |
| Right / Left in LTR | Right expands a branch or moves to its first visible child. Left collapses a branch or moves to its parent. RTL reverses these keys. |
| Type a label prefix | Moves focus to a matching visible row. |
| Enter, Space, or a label click | Selects and activates the row. The disclosure caret focuses and expands or collapses the row independently. |

The selected tree item has `aria-selected`. Arrow keys and typeahead can inspect a disabled row and the visible children of a disabled branch. Selection, activation and changes to expansion are unavailable throughout that branch. When the focused item is removed or hidden, focus goes to a surviving visible ancestor or neighbor. An emptied tree has a named, programmatically focusable root. A closed navigation list group similarly returns focus from a hidden descendant to a visible disclosure or the list. Neither collection takes focus away from an unrelated control.

## Open documents

`DocumentTabs` is a named `nav` for open workspace destinations. Use ordinary [Tabs](tabs.md) for a set of peer panels. Supply `items: readonly DocumentTabItem[]`. Each item needs a stable unique `value` and a nonempty `label`. Different documents may share a label. An item's optional `href`, `target`, and `rel` create a native link. Other items use local buttons. `pinned` puts a destination in the leading group and omits its close action. Both groups preserve their supplied order. `dirty` includes unsaved state in the accessible name. The current destination has `aria-current="page"`.

| Prop | Behavior |
| --- | --- |
| `value`, `defaultValue`, `onValueChange(value)` | Control the current document or supply its initial local value. Without a default, the first displayed document starts current. Explicit `null` starts with none. |
| `onAdd(): string \| null \| Promise<string \| null>` | Add the document to `items` and return its key, or return `null` to cancel. In controlled mode also commit the new key as `value`. Omit to hide Add. |
| `onCloseRequest(value): boolean \| Promise<boolean>` | Commit removal of that value and return `true`, or return `false` to keep it. Omit to hide Close. Delete requests close from a local document button. |
| `messages`, native nav props, `ref` | Override `label`, `add`, `all`, `pinned`, `dirty`, and `close(label)` with `messages`. The ref points to the navigation region. |

The following controlled example keeps list and current key together. It contains only clean, unpinned documents, so closing needs no confirmation.

```tsx
import { useRef, useState } from 'react';
import { DocumentTabs, type DocumentTabItem } from '@docouno/unica';

type Session = { items: DocumentTabItem[]; current: string | null };

export function OpenNotes() {
  const nextId = useRef(2);
  const [session, setSession] = useState<Session>({
    items: [{ value: '1', label: 'Meeting notes' }], current: '1',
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
          return { items, current: s.current === value ? neighbor?.value ?? null : s.current };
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

## Inspector rows and saving

`SettingsRow` pairs a setting with its control. `PropertyRow` uses the same layout for an inspector value or compact editor. Both accept `label`, `children`, `description`, `descriptionId`, `controlId`, and a `status` slot next to the label. Their refs point to the row `div`. Provide a `controlId` to render a native label and give the actual editor that ID. A static value needs only a text label. For a composite editor, put an ID on the visible label and reference it with `aria-labelledby` on the focusable control or group. Set `aria-describedby` on the editor for help or validation messages.

```tsx
import { useId } from 'react';
import { Input, PropertyRow } from '@docouno/unica';

export function RevisionTitle() {
  const field = useId();
  const help = useId();
  return (
    <PropertyRow label="Revision title" controlId={field}
      description="Shown in the revision history." descriptionId={help}>
      <Input id={field} name="revisionTitle" aria-describedby={help} variant="ghost" />
    </PropertyRow>
  );
}
```

Each row measures its own width. With two columns, the control gets 44% of the width and a 16px gap separates it from the label. Below 248px, or below 285px with a description, the control stacks below with an 8px gap and a 220px maximum width. Read-only, disabled, validation, submission and reset belong to the editor and its native form.

`StickyActionBar` renders a named region with the summary in `children` and the application's controls in `actions`. `ref` points to its `div`. Its default name is “Unsaved changes”. Localize it with `<UnicaProvider messages={{ stickyActionBar: { label: 'Modifications non enregistrées' } }}>`. An authored `aria-labelledby` or `aria-label` takes precedence under the native ARIA naming rules.

Use `state="clean"` (default), `dirty`, `saving`, or `error`. Put one live status in the summary for changes that need announcing. The bar sits 16px above the canvas edge. A bounded canvas reserves space for the actual bar height as text wraps. If the bar and focused editor cannot fit together, the bar returns to normal flow so the user can reach both.

Mount the bar near the end of the form's content. Save is a native `type="submit"` button, using `form={formId}` if it sits outside the form. The application owns the draft, last acknowledged data, pending request, and result. Guard against duplicate submissions while saving, preserve edits for a retry, and restore the last acknowledged values on discard. If completion removes the focused action, return focus to the last edited field or the canvas.

### An invalid field in a closed inspector

A mounted field in a collapsed dock or closed compact panel still participates in validation, reset, and `FormData`. Use the native `form` attribute to associate an inspector field with a form in the canvas. For a form spanning both areas, handle interactive submission in one place, including the Enter key.

1. On a form with `noValidate`, handle `onSubmit` and check its controls in `form.elements` order. If a field is invalid, keep the draft, show an accessible summary naming the field, and remember its ref. A passive validity check leaves focus and panels alone.
2. If the field is in Inspector, consult `onPresentationChange`. For `dock-collapsed`, set `inspectorCollapsed` to `false`. For `drawer-closed`, set `compactPanel` to `'inspector'`. Focus the field on `dock-open` or `drawer-open`, after the panel has placed its initial focus. If the panel is already open, focus the field immediately.
3. If the field is in the canvas and submission came from the compact Inspector, set `compactPanel` to `null`. Wait until `onPresentationChange` reports that the panel has closed before focusing the field. The canvas is inert while the modal is open.

Before moving focus, check that the same field is still mounted and invalid. Clear the pending request if the user moves to other work, the field disappears, or the requested transition is declined. Keep a correction action available in the summary. A successful resubmission reads the corrected field once.

The [inspector form example](../../apps/playground/src/specimens/app-shell/inspector-form.tsx) implements submission, reveal, focus recovery, and retry with public props.

## Try the interactions

Run `make dev app=playground` and open `/?item=app-shell`. In **States**, open Inspector in the responsive case at 768px. Edit **Reference** and widen the shell to 1280px to see its value in the dock. In the documents case, narrow the strip until “All open documents” appears, choose **Field notes**, then press Delete on its focused button. The [Folio scenes](../compositions/folio.md) use the same components in a reader, editor and preferences screen.

From the repository root, capture the six-preset frame or the narrow RTL document strip with these commands. Run `make visual-setup` followed by `make test-browser` for the browser contracts. [Workbench capture options](../workbench.md#address-and-capture-a-view) · [Browser tests](../browser-tests.md)

```sh
make visual item=app-shell tab=states block=responsive family=all scheme=both vp=1280
make visual item=app-shell tab=states block=documents family=pixel scheme=light vp=360 scale=120 dir=rtl
```
