# SplitPane design handoff

SplitPane divides a bounded space into two independently scrolling regions and a named separator. Side-by-side puts the first region at inline-start. Stacked puts it above the second. The first region owns its preferred size in CSS pixels and the second uses the rest.

## Seam and geometry

Use a subtle one-pixel divider with a centered 3 × 24 px handle in subdued ink, rotated with the axis. Give the separator a dedicated 24 px track, growing to 44 px for a coarse pointer. Pane scrollbars live wholly inside their own tracks. Hover and active drag add accent ink and a quiet tint to the seam. Keyboard focus adds an inset outline. The degenerate seam uses unavailable ink, remains explainable on focus and makes no resize requests. There is no size animation. Forced colors preserve the line, handle and focus outline.

Measure the container and subtract the separator. Then apply the first region's minimum and maximum and the second region's minimum. If the remaining space cannot meet both minima, temporarily distribute it in proportion to them. Clamp the displayed boundary and accessible range immediately on container resize. Preserve the preferred size when the container squeezes it and restore it when space returns.

## Interaction

The focusable separator exposes its name, first panel ID, visible value, minimum and maximum. Its ARIA orientation describes the separator itself. The separator between columns is vertical. The separator between rows is horizontal. Move toward the corresponding arrow by 16 px or 48 px with Shift. In RTL the first column grows toward the left. Down grows the first row in both directions. Home and End take the seam to the reachable limits. Enter and double-click restore the same initial preference within current bounds.

Pointer drag starts from the displayed boundary. Movement is in CSS pixels, including in scaled artboards. The active pointer owns the drag until release, cancel or capture loss. Complete the gesture once with its last accepted size and the range from that movement. If the container collapses the range during a drag, end the gesture with the last accepted user movement and update geometry immediately. A click without movement makes no new observation.

An owner can accept, normalize or decline a proposed size. Persistence and learned magnetic feedback can be composed with `useAdaptivePanelSize`. Record only accepted user movement, with its source and actual bounds. Keyboard and reset can reach their intended size with the magnet active. Reset preserves the learned history. A local pane needs no storage key.

## Inspect the design

- [Compare two collections](/?item=split-pane&tab=compositions&block=collections) has a live local splitter and two overflowing lists. Scroll each independently and reach its final marker.
- [Change container width](/?item=split-pane&tab=states&block=narrowing) shrinks the first example in place so the clamped range and restored preference can be compared.
- [Document inspector](/?item=split-pane&tab=compositions&block=inspector) uses a real bounded `AppShellAside` with `bodyLayout="panes"` and the shipped adaptive hook. Properties and tags share the first region. Revision history has its own scroll position. Check 260 and 300 px, both surfaces and keyboard access to the bottom of each panel. Its size may persist between visits. Use Enter on the separator to restore the initial preference. Story Reset restores the fixture controls and content.

The live prototype demonstrates the two axes, resizing, bounds, focus, separate scrolling and an adaptive owner. Library implementation still needs the reusable controlled contract, full gesture and storage coverage, and integration tests in dock and Drawer compositions.
