import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { useVirtualWindow } from '../../core/collections/useVirtualizer.js';
import { List } from './List.js';
import { ListItem } from './ListItem.js';
import { DragHandle } from './DragHandle.js';
import type { VirtualListProps } from './types.js';
import './list.css';

/** Render only visible records and the native Tab path through a large list. */
export function VirtualList<T>({
  items,
  getKey,
  renderItem,
  isTabbable,
  drag,
  overscan,
  estimateSize = 48,
  fixed = false,
  ref,
  className,
  style,
  'aria-label': label,
  ...props
}: VirtualListProps<T>): ReactElement {
  const [focused, setFocused] = useState<string | null>(null);
  const keys = useMemo(() => items.map((item) => getKey(item)), [items, getKey]);
  // Programmatic or pointer focus may be on a non-Tab row. Its neighbours
  // are still the preceding and following stops in the full order.
  const neighbors = useMemo(() => {
    const index = focused === null ? -1 : keys.indexOf(focused);
    let first: string | undefined;
    let last: string | undefined;
    let previous: string | undefined;
    let next: string | undefined;
    keys.forEach((key, i) => {
      if (isTabbable && !isTabbable(items[i]!) && (!drag || drag.getHandleProps(key).disabled)) {
        return;
      }
      first ??= key;
      last = key;
      if (i < index) {
        previous = key;
      } else if (index >= 0 && i > index) {
        next ??= key;
      }
    });
    return [first, last, previous, next];
  }, [keys, items, isTabbable, drag, focused]);
  // A measurement can move a keyboard destination out of an unbuffered
  // window. Keep both endpoints mounted until placement or cancellation.
  const [destination, pin] = useState<string | null>(null);
  const active = drag?.activeId;
  const pinned = [...neighbors, focused, active, active && destination];
  const {
    viewportRef,
    measureRef,
    items: window,
    totalSize,
    scrollToKey,
  } = useVirtualWindow(
    {
      keys,
      estimateSize,
      fixed,
      overscan,
      pinnedKeys: pinned.filter((key): key is string => !!key),
    },
    active,
  );
  const viewport = useMemo(() => mergeRefs<HTMLDivElement>(ref, viewportRef), [ref, viewportRef]);
  const connect = drag?.connect;
  useIsoLayoutEffect(() => {
    if (!active) {
      pin(null);
    }
    connect?.({
      reveal(key) {
        if (active) {
          pin(key);
        }
        scrollToKey(key);
      },
    });
    return () => connect?.(null);
  }, [connect, scrollToKey, active]);
  return (
    <div
      ref={viewport}
      className={cx('unica-virtual-list unica-scrollbar', className)}
      style={style}
    >
      <List
        {...props}
        aria-label={label}
        ref={drag?.ref}
        markers={false}
        style={{ height: totalSize, position: 'relative' }}
        onFocus={(event) => {
          let row: HTMLElement | null = event.target;
          while (row && row.parentElement !== event.currentTarget) {
            row = row.parentElement;
          }
          if (row) {
            const key = row.dataset.unicaVirtualKey;
            if (key) {
              setFocused(key);
              // For an oversized row the focused descendant defines the
              // visible subrange. Let native focus scrolling keep it in view.
              const viewport = event.currentTarget.parentElement;
              if (viewport && row.offsetHeight <= viewport.clientHeight) {
                scrollToKey(key);
              }
            }
          }
        }}
      >
        {window.map(({ key, index, start, size }) => (
          <ListItem
            key={key}
            aria-posinset={index + 1}
            aria-setsize={items.length}
            data-unica-virtual-key={key}
            ref={fixed ? undefined : measureRef}
            style={{
              position: 'absolute',
              insetInline: 0,
              top: start,
              height: fixed ? size : undefined,
              margin: 0,
            }}
          >
            {renderItem(items[index]!, index)}
            {drag && <DragHandle {...drag.getHandleProps(key)} />}
          </ListItem>
        ))}
      </List>
    </div>
  );
}
