# SplitPane

SplitPane divides a bounded space into two independently scrolling regions and a named separator. Side-by-side puts the first region at inline-start. Stacked puts it above the second. The first region owns its preferred size in CSS pixels and the second uses the rest.

## Seam and geometry

Use a subtle one-pixel divider on either axis. As on a resizable dock edge, only the line strengthens to two pixels on hover, keyboard focus or drag. Keep the dedicated hit area transparent and stable at 7 px for a fine pointer and 44 px for a coarse pointer. Pane scrollbars live wholly inside their own tracks. Keyboard focus adds an inset outline. The degenerate seam uses unavailable ink, remains explainable on focus and makes no resize requests. There is no size animation. Forced colors preserve the line and focus outline.

Measure the container and subtract the separator. Then apply the first region's minimum and maximum and the second region's minimum. If the remaining space cannot meet both minima, temporarily distribute it in proportion to them. Clamp the displayed boundary and accessible range immediately on container resize. Preserve the preferred size when the container squeezes it and restore it when space returns.

## Interaction

The focusable separator exposes its name, first panel ID, visible value, minimum and maximum. Its ARIA orientation describes the separator itself. The separator between columns is vertical. The separator between rows is horizontal. Move toward the corresponding arrow by 16 px or 48 px with Shift. In RTL the first column grows toward the left. Down grows the first row in both directions. Home and End take the seam to the reachable limits. Enter and double-click restore the same initial preference within current bounds.

Pointer drag starts from the displayed boundary. Movement is in CSS pixels, including in scaled artboards. Release, cancellation, capture loss or a change of axis or reachable range ends the drag. The completion goes once to the handler associated with the last accepted movement, with the size and range from that movement. This preserves independent width and height preferences across responsive layout changes. A click without movement makes no new observation.

An owner can accept, normalize or decline a proposed size. Persistence and learned magnetic feedback can be composed with `useAdaptivePanelSize`. Record only accepted user movement, with its source and actual bounds. Keyboard and reset can reach their intended size with the magnet active. Reset preserves the learned history. A local pane needs no storage key.

## Usage

Give the root a bounded height and width. Pass `first`, `second`, their accessible names `firstLabel` and `secondLabel`, the initial `defaultSize`, `firstMin`, `secondMin` and optional `firstMax` in pixels. The optional `separatorLabel` defaults to “Resize” followed by the first label. `axis` defaults to `horizontal`. The root accepts a div ref.

```tsx
import { SplitPane } from '@docouno/unica';

<SplitPane axis="vertical" style={{ blockSize: 480 }}
  firstLabel="Properties" first={properties} firstMin={120}
  secondLabel="History" second={history} secondMin={120} defaultSize={240} />
```

Omit `size` to let the pane store its preference. Supplying `size` alone locks the handle. An accepted snap to the current size still completes the gesture. For a controlled pane, pass `size` and update it from `onResize(next, detail)`. Return the accepted size or `null` to decline. The optional `onResizeEnd(accepted, detail)` gets one completion per accepted keyboard step, reset or drag. The detail carries `min`, `max` and `source` (`pointer`, `keyboard` or `reset`). Container measurement alone never requests or persists a change.

## Workbench examples

- [Compare two collections](/?item=split-pane&tab=compositions&block=collections) has a live local splitter and two overflowing lists. Scroll each independently and reach its final marker.
- [Change container width](/?item=split-pane&tab=states&block=narrowing) shrinks the first example in place so the clamped range and restored preference can be compared.
- [Document inspector](/?item=split-pane&tab=compositions&block=inspector) uses a real bounded `AppShellAside` with `bodyLayout="panes"` and the shipped adaptive hook. Properties and tags share the first region. Revision history has its own scroll position. Check 260 and 300 px, both surfaces and keyboard access to the bottom of each panel. Its size may persist between visits. Use Enter on the separator to restore the initial preference. Story Reset restores the fixture controls and content.
