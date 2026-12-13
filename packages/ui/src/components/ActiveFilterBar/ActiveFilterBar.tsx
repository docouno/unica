import { useCallback, useMemo, useRef } from 'react';
import type { ComponentPropsWithRef, ReactElement, RefObject } from 'react';
import { getRootActiveElement } from '../../core/dom.js';
import { cx } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { Button } from '../Button/index.js';
import { TagGroup } from '../Tag/index.js';
import type { TagGroupItem } from '../Tag/index.js';
import './active-filter-bar.css';

export interface ActiveFilterBarProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  readonly items: readonly TagGroupItem[];
  readonly onRemove: (id: string) => void;
  readonly onClear: () => void;
  readonly clearLabel?: string | undefined;
  readonly groupLabel?: string | undefined;
  readonly emptyFocusRef: RefObject<HTMLElement | null>;
}

/** Keep this component mounted with an empty array for the last removal. */
export function ActiveFilterBar({
  items,
  onRemove,
  onClear,
  clearLabel = 'Clear all',
  groupLabel = 'Active filters',
  emptyFocusRef,
  onClickCapture,
  onPointerDownCapture,
  className,
  ref,
  ...root
}: ActiveFilterBarProps): ReactElement | null {
  const keyboard = useRef(false);
  const leaving = useRef<Element | null>(null);
  // A deferred owner may remove the bar after the user has already left it.
  const observe = useCallback((bar: HTMLDivElement | null) => {
    if (!bar) {
      return;
    }
    return () => {
      const active = getRootActiveElement(bar.getRootNode(), bar.ownerDocument);
      leaving.current = bar.contains(active) ? active : null;
    };
  }, []);
  const merged = useMemo(() => mergeRefs(observe, ref), [observe, ref]);
  useIsoLayoutEffect(() => {
    const last = leaving.current;
    leaving.current = null;
    if (
      !items.length &&
      keyboard.current &&
      last &&
      !last.isConnected &&
      last.ownerDocument.activeElement === last.ownerDocument.body
    ) {
      emptyFocusRef.current?.focus();
    }
    keyboard.current = false;
  }, [items.length]);
  if (!items.length) {
    return null;
  }
  return (
    <div
      {...root}
      ref={merged}
      className={cx('unica-active-filter-bar', className)}
      onPointerDownCapture={(e) => {
        keyboard.current = false;
        onPointerDownCapture?.(e);
      }}
      onClickCapture={(e) => {
        keyboard.current = e.detail === 0;
        onClickCapture?.(e);
      }}
    >
      <TagGroup aria-label={groupLabel} items={items} onRemove={onRemove} size="s" />
      <Button
        size="s"
        type="button"
        variant="ghost"
        tone="neutral"
        onKeyDown={(e) => {
          if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
          }
        }}
        onClick={onClear}
      >
        {clearLabel}
      </Button>
    </div>
  );
}
