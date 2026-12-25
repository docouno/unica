# Virtualization

Choose [VirtualList](../components/list.md#large-sets-of-records) for records and [TreeView](../components/tree-view.md#large-trees) for a hierarchy. Both own scrolling, measurement and focus. A continuous document relies on browser search, selections and named anchors across its contents. Keep that content mounted unless it has independent sections with a separate navigation model.

## Custom vertical collections

`useVirtualizer` is available from the main entry. Use it when your surface owns the semantics and keyboard behavior. Keep the array of unique, nonempty string keys stable until membership or order changes.

```tsx
import { useVirtualizer } from '@docouno/unica';

export function Log({ keys }: { keys: readonly string[] }) {
  const { viewportRef, items, totalSize, measureRef } = useVirtualizer({ keys, estimateSize: 36 });
  return (
    <div ref={viewportRef} style={{ height: 320, overflow: 'auto', overflowAnchor: 'none' }}>
      <div style={{ position: 'relative', height: totalSize }}>
        {items.map(row => (
          <div
            key={row.key}
            ref={measureRef}
            data-unica-virtual-key={row.key}
            style={{ position: 'absolute', top: row.start, insetInline: 0 }}
          >
            {row.key}
          </div>
        ))}
      </div>
    </div>
  );
}
```

- The viewport is a bounded vertical scroll owner. Keep its origin aligned with the top of the full-height element. Include padding and spacing inside each measured border box. Avoid external row margins.
- `estimateSize` is a positive number of CSS pixels. For a fixed stride, set `fixed: true`, omit the row ref and set the row height to `row.size`. For variable heights the shared ResizeObserver batches sizes by key. Corrections above the visible anchor adjust the scroll position. Unvisited rows use the estimate.
- `items` contains `key`, zero-based `index`, `start` and `size`. `overscan` defaults to four rows per edge. Use `pinnedKeys` for additional records such as a focused control or drag source. The result can contain gaps. Preserve the logical order for assistive technology.
- Call `scrollToKey(key, align)` after mounting. Alignment is `nearest` by default, or `start` or `end`. A jump to an unmeasured row accounts for its first measurement unless the user scrolls. The hook leaves focus and selection with the caller. Server rendering uses a deterministic initial viewport and adjusts to the actual scroll owner on mount.

The hook virtualizes DOM work. It does not page data or preserve state in unmounted descendants. Keep drafts and persistent state in the data model.
