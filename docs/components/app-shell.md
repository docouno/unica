# AppShell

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
| `AppShellPane` · `section` | A secondary section beside the primary aside. Accepts `title`, `leading`, `actions`, `footer`, `floatingHeader`, and section attributes. Its ref points to the section. |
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

With only a rail, compact Navigation lists its destinations directly. With both a rail and a navigation aside, “Workspace sections” discloses the [rail destinations](workspace-rail.md). An omitted side has no control unless the compact rail needs Navigation. A component can hide its aside and keep a hidden form field mounted. The field still submits its value while the canvas uses the available space.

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

### Multiple sections in one panel

Place one `AppShellAside` first, followed by `AppShellPane` siblings inside the same stage slot. The primary aside owns the panel controls and supplies the compact inspector title. Each section owns a separate scrolling body in contained mode. With `floatingHeader`, each header responds to its own scroll position. With equal-height sections, the compact sheet or contained dock scrolls as a whole when the tallest header and footer leave less than 96px for a section body. In document mode, sections follow their natural heights. A reduced transparency preference makes lifted section headers opaque. Name a secondary region with `aria-label` or `aria-labelledby`.

```jsx
<AppShellStage
  inspector={
    <>
      <AppShellAside title="Publication" floatingHeader>{details}</AppShellAside>
      <AppShellPane title="Files" aria-label="Files" floatingHeader>{files}</AppShellPane>
    </>
  }
>
  {article}
</AppShellStage>
```

Keep wrapping tab roots flexible with `display: flex`, `flex: 1` and `min-block-size: 0`. Use `bodyLayout="panes"` when an application supplies the scroll containers under a single shared header. Split ratios and resizing between sections belong to the layout. See [Two scrolling sections](/?item=app-shell&tab=compositions&block=panes).

### Rail and panel dimensions

The top rail starts at 46px high. Its 56px brand cell aligns with the 56px side rail. Navigation starts at 243px wide and Inspector at 296px. When both rails meet, the stage has a 1px `--border-subtle` seam with a 14px outer and 13px inner corner in Soft and Frost. It mirrors in RTL and is square in Pixel. Stationary docked surfaces are opaque. The theme steps up in luminance from rail to aside to canvas to card.

| CSS property | Set on | Default | Use |
| --- | --- | --- | --- |
| `--app-shell-inspector-width` | Stage | `296px` | Set the inspector’s default dock width with a CSS length or percentage, for example `24rem`. A width prop takes precedence. The same default applies on double-click reset, subject to the panel bounds and available canvas space. |
| `--app-shell-aside-body-padding` | Aside | `12px 16px` | The default aligns direct `NavList` and `TreeView` labels with the 16px header rail. Set a CSS padding shorthand to specify the exact body insets for all children, including `0px` for sections that own their spacing. A floating header reserves its own height in addition to the top inset. |
| `--app-shell-aside-body-gap` | Aside | `10px` | Set spacing between body children. It follows the aside into compact mode. |

## Workspace components

The Workspace group in Workbench gives each component family its own page and Usage guide.

| Component                                      | Place in the workspace                                           |
| ---------------------------------------------- | ---------------------------------------------------------------- |
| [Workspace Rail](workspace-rail.md)            | Top-level destinations in the left rail and compact Navigation.  |
| [NavList](nav-list.md)                         | Linked destinations and expandable groups in a navigation panel. |
| [TreeView](tree-view.md)                       | A keyboard-navigable hierarchy of folders and files.             |
| [DocumentTabs](document-tabs.md)               | Open documents in the top rail.                                  |
| [PropertyRow and SettingsRow](property-row.md) | Values and editors in an inspector or settings page.             |
| [StickyActionBar](sticky-action-bar.md)        | Persistent form actions in the canvas.                           |

## An invalid field in a closed inspector

A mounted field in a collapsed dock or closed compact panel still participates in validation, reset, and `FormData`. Use the native `form` attribute to associate an inspector field with a form in the canvas. For a form spanning both areas, handle interactive submission in one place, including the Enter key.

1. On a form with `noValidate`, handle `onSubmit` and check its controls in `form.elements` order. If a field is invalid, keep the draft, show an accessible summary naming the field, and remember its ref. A passive validity check leaves focus and panels alone.
2. If the field is in Inspector, consult `onPresentationChange`. For `dock-collapsed`, set `inspectorCollapsed` to `false`. For `drawer-closed`, set `compactPanel` to `'inspector'`. Focus the field on `dock-open` or `drawer-open`, after the panel has placed its initial focus. If the panel is already open, focus the field immediately.
3. If the field is in the canvas and submission came from the compact Inspector, set `compactPanel` to `null`. Wait until `onPresentationChange` reports that the panel has closed before focusing the field. The canvas is inert while the modal is open.

Before moving focus, check that the same field is still mounted and invalid. Clear the pending request if the user moves to other work, the field disappears, or the requested transition is declined. Keep a correction action available in the summary. A successful resubmission reads the corrected field once.

The [inspector form example](../../apps/playground/src/specimens/app-shell/inspector-form.tsx) implements submission, reveal, focus recovery, and retry with public props.

## Try the interactions

Run `make dev app=playground` and open `/?item=app-shell`. **Playground** shows the frame with sample content in its slots. **States** isolates the inspector, navigation panel, and floating header. Open a panel at **360 px**, close it with Escape, and switch to **1280 px** to see it dock beside the canvas. Each sample has its own document so its modal stays inside the preview. Instructions sit outside the selected Width.

In **Compositions → Find an invalid field in a closed inspector**, submit the small form to open the inspector and focus the missing field. Open the Document Reader or User Preferences in [Folio](../compositions/folio.md) to see the workspace components assembled in a full scene.

```sh
make visual item=app-shell tab=states block=responsive family=soft scheme=light vp=360
make visual item=app-shell tab=playground family=soft scheme=light vp=1280
```
