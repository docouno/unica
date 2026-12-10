# Scrollbar

Unica styles the browser's scrollbar on any native scroll owner. Import the package CSS and apply `.unica-scrollbar` to the element with `overflow: auto` or `overflow: scroll`. For page scrolling, apply the class to `<html>`.

```tsx
import '@docouno/unica/styles.css';

export function ActivityLog({ entries }: { entries: string[] }) {
  return (
    <section
      aria-label="Activity log"
      className="unica-scrollbar"
      style={{ maxBlockSize: '16rem', overflow: 'auto' }}
      tabIndex={0}
    >
      <ul>{entries.map((entry) => <li key={entry}>{entry}</li>)}</ul>
    </section>
  );
}
```

## Native geometry

| Class on the scroll owner | Desktop Chromium and WebKit gutter / visible thumb | Standard width |
| --- | --- | --- |
| `unica-scrollbar` | 10 px / 4 px | `thin` |

A single compact recipe applies uniformly across pages, sidebars, bounded panels, lists, tables, and textareas on either axis. The class styles the native scrollbar while the application sets scroll bounds and overflow.

Desktop Chromium and WebKit use native parts with a transparent track and corner. A 3 px transparent border on either side of the thumb preserves its 10 px hit area. Soft and Frost use rounded ends. Pixel uses square ends. Firefox and touch-primary browsers use their standard native geometry and width (`thin`). Unsupported CSS properties fall back to system behavior.

## Keyboard and system preferences

Give a standalone scroll region an accessible name and `tabIndex={0}` so users can reach it and scroll with the keyboard. For an area with focusable content, use the tab order that best serves the content. Give focus rings room inside clipped edges.

Direct keyboard focus strengthens the indicator. On desktop native parts, thumb hover and drag strengthen it independently of pointer movement over the content. Increased contrast uses a stronger thumb. Forced colors restore system width and color. State changes are immediate. The browser handles wheel, touch, keyboard, scrollbar dragging, and page find.

## Auto-hide visibility

By default, styled scrollbars remain visible (`scrollbars="always"`). Pass `scrollbars="auto-hide"` on `UnicaProvider` (plus `getUnicaRootProps({ theme, scrollbars: 'auto-hide' })` during SSR) to enable macOS-style idle fade across `.unica-scrollbar` surfaces:

- Scrollbar thumbs rest transparent and snap to full visibility on scroll, keyboard focus, or fine-pointer entry into the edge gutter band, then fade out smoothly after 1.4 s of idle (staying pinned while dragging).
- Add `data-unica-scrollbar="always"` to any scroll container — or `data-unica-scrollbars="always"` to a subtree wrapper — to opt out of auto-hide.
- `prefers-reduced-motion: reduce`, `prefers-contrast: more`, and `forced-colors: active` pin thumbs visible automatically (reacting dynamically to live preference changes).

Open `/?item=scrollbar` in the playground to inspect axes, overlays, and fitting vs. overflowing containers. See the [scrollbar specimen](../../apps/playground/src/specimens/scrollbar/scrollbar.spec.tsx) and [native scrollbar concepts](../concepts/scrollbars.md).
