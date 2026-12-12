import { Button, TagGroup } from '@docouno/unica';
import type { TagGroupItem } from '@docouno/unica';
import { useCallback, useLayoutEffect, useRef } from 'react';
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
  onClickCapture,
  ...root
}: ActiveFilterBarProps) {
  const keyboardAction = useRef(false);
  const leavingFocus = useRef<Element | null>(null);

  // The user can move in or out while the owner is deciding. Sample focus
  // immediately before React removes the bar, while it still owns its DOM.
  const observeBar = useCallback((bar: HTMLDivElement) => {
    return () => {
      const focused = bar.ownerDocument.activeElement;
      leavingFocus.current = bar.contains(focused) ? focused : null;
    };
  }, []);

  useLayoutEffect(() => {
    const focused = leavingFocus.current;
    leavingFocus.current = null;
    if (
      !items.length &&
      keyboardAction.current &&
      focused &&
      !focused.isConnected &&
      focused.ownerDocument.activeElement === focused.ownerDocument.body
    ) {
      emptyFocusRef.current?.focus();
    }
    keyboardAction.current = false;
  }, [items.length, emptyFocusRef]);

  if (!items.length) {
    return null;
  }

  return (
    <div
      {...root}
      className="active-filter-bar-preview"
      ref={observeBar}
      onClickCapture={(event) => {
        keyboardAction.current = event.detail === 0;
        onClickCapture?.(event);
      }}
    >
      <TagGroup aria-label={groupLabel} size="s" items={items} onRemove={onRemove} />
      <Button size="s" variant="ghost" tone="neutral" onClick={onClear}>
        {clearLabel}
      </Button>
    </div>
  );
}
