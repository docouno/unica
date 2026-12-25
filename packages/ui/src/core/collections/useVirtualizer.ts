import { useCallback, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { RefCallback } from 'react';
import { useIsoLayoutEffect } from '../useIsoLayoutEffect.js';

export interface VirtualizerOptions {
  readonly keys: readonly string[];
  readonly estimateSize: number;
  readonly fixed?: boolean | undefined;
  readonly overscan?: number | undefined;
  readonly pinnedKeys?: readonly string[] | undefined;
}

export interface VirtualItem {
  readonly key: string;
  readonly index: number;
  readonly start: number;
  readonly size: number;
}

export interface Virtualizer {
  readonly items: readonly VirtualItem[];
  readonly totalSize: number;
  readonly viewportRef: RefCallback<HTMLElement>;
  readonly measureRef: RefCallback<HTMLElement>;
  readonly scrollToKey: (key: string, align?: 'nearest' | 'start' | 'end') => void;
}

function layout(keys: readonly string[], estimate: number, sizes: ReadonlyMap<string, number>) {
  if (!Number.isFinite(estimate) || estimate <= 0) {
    throw new RangeError('estimateSize must be positive.');
  }
  const index = new Map<string, number>();
  const starts = [0];
  for (const [i, key] of keys.entries()) {
    if (index.has(key) || !key.trim()) {
      throw new Error('Virtual rows require unique non-empty keys.');
    }
    index.set(key, i);
    starts.push(starts[i]! + (sizes.get(key) ?? estimate));
  }
  function at(offset: number) {
    let low = 0;
    let high = keys.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (starts[mid + 1]! <= offset) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return Math.min(low, keys.length - 1);
  }
  return { keys, index, starts, at, total: starts[keys.length]! };
}

// Shrinking the plane can clamp scrollTop before layout effects run.
// That adjustment belongs to the jump, just like a fresh measurement.
function atRequestedOffset(port: HTMLElement, top: number | null): boolean {
  const max = Math.max(0, port.scrollHeight - port.clientHeight);
  return top === null || Math.abs(port.scrollTop - Math.min(top, max)) < 1;
}

const emptySizes: ReadonlyMap<string, number> = new Map();
const none: readonly string[] = [];
/** Window a vertical collection by key. Attach measureRef to rows with data-unica-virtual-key for dynamic sizes. */
export function useVirtualizer(options: VirtualizerOptions): Virtualizer {
  return useVirtualWindow(options);
}

export function useVirtualWindow(
  { keys, estimateSize, fixed = false, overscan = 4, pinnedKeys = none }: VirtualizerOptions,
  movingKey?: string | null,
): Virtualizer {
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const [range, setRange] = useState({ top: 0, height: 384 });
  const [measured, setSizes] = useState(emptySizes);
  const sizes = fixed ? emptySizes : measured;
  const request = useRef<{
    key: string;
    align: 'nearest' | 'start' | 'end';
    top: number | null;
  } | null>(null);
  // The cache survives unmount. Confirm each mounted box independently
  // before releasing a jump, including when its old size was already known.
  const [mounted] = useState(() => new Map<HTMLElement, number>());
  const observer = useRef<ResizeObserver | null>(null);
  const viewportRef = useCallback<RefCallback<HTMLElement>>((node) => {
    setViewport(node);
    return () => setViewport(null);
  }, []);
  const measureRef = useCallback<RefCallback<HTMLElement>>(
    (node) => {
      if (!node || fixed) {
        return;
      }
      mounted.set(node, 0);
      observer.current?.observe(node, { box: 'border-box' });
      return () => {
        mounted.delete(node);
        observer.current?.unobserve(node);
      };
    },
    [mounted, fixed],
  );

  const model = useMemo(() => layout(keys, estimateSize, sizes), [keys, estimateSize, sizes]);
  const previous = useRef(model);
  const alignKey = useCallback(
    (key: string, align: 'nearest' | 'start' | 'end') => {
      const index = model.index.get(key);
      if (!viewport || index === undefined) {
        return;
      }
      const start = model.starts[index]!;
      const end = model.starts[index + 1]! - viewport.clientHeight;
      const oversized = end > start;
      if (
        align === 'nearest' &&
        oversized &&
        start < viewport.scrollTop + viewport.clientHeight &&
        end + viewport.clientHeight > viewport.scrollTop
      ) {
        return;
      }
      if (align === 'start' || (align === 'nearest' && (start < viewport.scrollTop || oversized))) {
        viewport.scrollTo({ top: start, behavior: 'instant' });
      } else if (align === 'end' || end > viewport.scrollTop) {
        viewport.scrollTo({ top: end, behavior: 'instant' });
      }
    },
    [model, viewport],
  );
  const read = useCallback(() => {
    if (!viewport) {
      return;
    }
    const top = Math.max(0, viewport.scrollTop);
    if (request.current && !atRequestedOffset(viewport, request.current.top)) {
      request.current = null;
    }
    const height = viewport.clientHeight;
    setRange((old) => (old.top === top && old.height === height ? old : { top, height }));
  }, [viewport]);

  const renderedTop = useRef(0);
  useIsoLayoutEffect(() => {
    renderedTop.current = range.top;
  }, [range.top]);
  useIsoLayoutEffect(() => {
    if (!viewport) {
      return;
    }
    const view = viewport.ownerDocument.defaultView!;
    const scroll = () => {
      // A scrollbar jump can skip the entire mounted window. Commit that
      // replacement before paint without forcing ordinary wheel frames.
      if (Math.abs(viewport.scrollTop - renderedTop.current) >= viewport.clientHeight) {
        flushSync(read);
      } else {
        read();
      }
    };
    if (!view.ResizeObserver) {
      viewport.addEventListener('scroll', scroll, { passive: true });
      read();
      return () => viewport.removeEventListener('scroll', scroll);
    }
    let width = viewport.clientWidth;
    const resize = new view.ResizeObserver((entries) => {
      const changed = width !== viewport.clientWidth;
      width = viewport.clientWidth;
      const batch = new Map<string, number>();
      for (const entry of entries) {
        const node = entry.target as HTMLElement;
        const key = node.dataset.unicaVirtualKey;
        const height = entry.borderBoxSize[0]?.blockSize ?? node.offsetHeight;
        if (key && mounted.has(node) && height > 0) {
          mounted.set(node, height);
          batch.set(key, height);
        }
      }
      if (changed) {
        // Unobserved rows need a fresh estimate at a new width. The observer
        // retains the exact border box for unchanged mounted rows.
        for (const [node, height] of mounted) {
          if (node.dataset.unicaVirtualKey && height) {
            batch.set(node.dataset.unicaVirtualKey, height);
          }
        }
      }
      if (changed || batch.size) {
        const confirming = !!request.current;
        setSizes((old) => {
          if (
            !confirming &&
            !changed &&
            Array.from(batch).every(([key, size]) => size === old.get(key))
          ) {
            return old;
          }
          const next = new Map(changed ? undefined : old);
          for (const [key, height] of batch) {
            next.set(key, height);
          }
          return next;
        });
      }
      read();
    });
    observer.current = resize;
    resize.observe(viewport);
    for (const node of mounted.keys()) {
      resize.observe(node, { box: 'border-box' });
    }
    viewport.addEventListener('scroll', scroll, { passive: true });
    read();
    return () => {
      resize.disconnect();
      observer.current = null;
      viewport.removeEventListener('scroll', scroll);
    };
  }, [mounted, read, viewport]);

  useIsoLayoutEffect(() => {
    if (fixed && measured.size) {
      setSizes(emptySizes);
    }
    const old = previous.current;
    previous.current = model;
    if (old.keys !== model.keys && sizes.size) {
      const stale = Array.from(sizes.keys()).filter((key) => !model.index.has(key));
      if (stale.length) {
        setSizes((last) => {
          const next = new Map(last);
          for (const key of stale) {
            next.delete(key);
          }
          return next;
        });
      }
    }
    if (!viewport) {
      return;
    }
    // A pinned destination can already have a size while its neighbours
    // are still estimates. Follow the requested edge until the window settles.
    const pending = request.current;
    if (pending) {
      request.current = null;
      if (atRequestedOffset(viewport, pending.top) && model.index.has(pending.key)) {
        alignKey(pending.key, pending.align);
        const waiting = Array.from(mounted.values()).includes(0);
        if (!fixed && mounted.size && (waiting || viewport.scrollTop !== range.top)) {
          request.current = { ...pending, top: viewport.scrollTop };
        }
        read();
        return;
      }
    }
    if (old === model) {
      return;
    }
    const i = old.at(range.top);
    const key = old.keys[i];
    const next = key === undefined ? undefined : model.index.get(key);
    if (next !== undefined && range.top > 0) {
      const delta = model.starts[next]! - old.starts[i]!;
      if (delta) {
        viewport.scrollTo({ top: range.top + delta, behavior: 'instant' });
      }
    }
    read();
  }, [model, viewport, range.top, read, sizes, fixed, measured, alignKey, mounted]);

  const scrollToKey = useCallback<Virtualizer['scrollToKey']>(
    (key, align = 'nearest') => {
      if (!viewport) {
        // A consumer layout effect can run before the ref's state update.
        request.current = model.index.has(key) ? { key, align, top: null } : null;
        return;
      }
      alignKey(key, align);
      request.current =
        mounted.size &&
        model.index.has(key) &&
        (renderedTop.current !== viewport.scrollTop || !sizes.has(key))
          ? { key, align, top: viewport.scrollTop }
          : null;
      read();
    },
    [viewport, model, read, alignKey, mounted, sizes],
  );

  const buffer = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 4;
  // During a move the leading edge may extend a full row beyond the pointer.
  // Mount that range and its neighbours so the gap at either viewport edge
  // cannot resolve against a distant pinned item, even with zero overscan.
  const moving = movingKey ? model.index.get(movingKey) : undefined;
  const reach = moving === undefined ? 0 : model.starts[moving + 1]! - model.starts[moving]!;
  const margin = moving === undefined ? buffer : Math.max(1, buffer);
  const first = Math.max(0, model.at(range.top - reach) - margin);
  const last = Math.min(keys.length - 1, model.at(range.top + range.height + reach) + margin);
  const indices = new Set<number>();
  for (let i = first; i <= last; i++) {
    indices.add(i);
  }
  for (const key of pinnedKeys) {
    const index = model.index.get(key);
    if (index !== undefined) {
      indices.add(index);
    }
  }
  const items = [...indices]
    .sort((a, b) => a - b)
    .map((index) => ({
      key: keys[index]!,
      index,
      start: model.starts[index]!,
      size: model.starts[index + 1]! - model.starts[index]!,
    }));
  return { items, totalSize: model.total, viewportRef, measureRef, scrollToKey };
}
