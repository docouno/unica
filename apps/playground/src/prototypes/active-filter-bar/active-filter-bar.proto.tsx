import { Button, TagGroup } from '@docouno/unica';
import type { TagGroupItem } from '@docouno/unica';
import { useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithoutRef, RefObject } from 'react';
import './active-filter-bar.css';

interface ActiveFilterBarProps extends ComponentPropsWithoutRef<'div'> {
  items: readonly TagGroupItem[];
  onRemove: (id: string) => void;
  clearLabel?: string;
  groupLabel?: string;
  onClear: () => void;
  emptyFocusRef: RefObject<HTMLElement | null>;
}

export function ActiveFilterBarPreview({
  items,
  onRemove,
  onClear,
  clearLabel = 'Clear all',
  groupLabel = 'Active filters',
  emptyFocusRef,
  ...root
}: ActiveFilterBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLElement | null>(null);

  function request(change: () => void) {
    const node = bar.current?.ownerDocument.activeElement;
    action.current = node instanceof HTMLElement && bar.current?.contains(node) ? node : null;
    change();
  }

  useLayoutEffect(() => {
    const previous = action.current;
    if (items.length || !previous) {
      return;
    }
    if (
      !previous.isConnected &&
      previous.ownerDocument.activeElement === previous.ownerDocument.body
    ) {
      emptyFocusRef.current?.focus();
    }
    action.current = null;
  }, [items.length, emptyFocusRef]);

  if (!items.length) {
    return null;
  }

  return (
    <div {...root} className="active-filter-bar-preview" ref={bar}>
      <TagGroup
        aria-label={groupLabel}
        size="s"
        items={items}
        onRemove={(id) => request(() => onRemove(id))}
      />
      <Button size="s" variant="ghost" tone="neutral" onClick={() => request(onClear)}>
        {clearLabel}
      </Button>
    </div>
  );
}
