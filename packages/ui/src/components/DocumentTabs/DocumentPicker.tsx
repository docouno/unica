import { useId, useRef, useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import { getDeepActiveElement, matchesSafe } from '../../core/dom.js';
import { defineGlyph } from '../../core/glyph.js';
import { positionOverlay } from '../../core/overlay/positioning.js';
import { registerOverlay } from '../../core/overlay/runtime.js';
import type { OverlayHandle } from '../../core/overlay/runtime.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CaretGlyph } from '../../internal/glyphs/index.js';
import { IconButton } from '../Button/IconButton.js';
import { DocumentDestination } from './DocumentDestination.js';
import type { DocumentTabItem, DocumentTabsMessages } from './types.js';

const pickerIcon = /* @__PURE__ */ defineGlyph(
  (props) => <CaretGlyph {...props} direction="down" />,
  'native',
);

export function DocumentPicker({
  items,
  current,
  messages,
  onSelect,
  triggerRef,
  panelRef,
}: {
  items: readonly DocumentTabItem[];
  current: string | null;
  messages: DocumentTabsMessages;
  onSelect: (value: string) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
}): ReactElement {
  const id = useId();
  const overlay = useRef<OverlayHandle | null>(null);
  const [open, setOpen] = useState(false);
  useIsoLayoutEffect(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) {
      return;
    }
    const handle = registerOverlay({
      kind: 'auto',
      element: panel,
      trigger,
      onOpenChange: (next) => {
        handle.setOpen(next);
        setOpen(handle.isOpen());
      },
    });
    overlay.current = handle;
    return () => {
      overlay.current = null;
      handle.setOpen(false, { returnFocus: false });
      handle.dispose();
    };
  }, [panelRef, triggerRef]);

  useIsoLayoutEffect(() => {
    const anchor = triggerRef.current;
    const floating = panelRef.current;
    if (!open || !anchor || !floating) {
      return;
    }
    const choice =
      floating.querySelector<HTMLElement>('[aria-current="page"]') ??
      floating.querySelector<HTMLElement>('a,button');
    choice?.focus({ preventScroll: true });
    const list = floating.querySelector('ul');
    let first = true;
    return positionOverlay({
      anchor,
      floating,
      side: 'bottom',
      align: 'end',
      gap: 5,
      padding: 8,
      popover: {
        measureBlockSize: () => (list?.scrollHeight ?? 0) + 10,
        isAnchorAvailable: (node) => !matchesSafe(node, ':disabled'),
        onUnavailable: () => {
          overlay.current?.setOpen(false, { returnFocus: false });
          setOpen(false);
        },
        onPositioned: () => {
          if (first && list && choice && getDeepActiveElement(floating.ownerDocument) === choice) {
            // Scroll only the popup's list, leaving the document and its anchor still.
            const rect = choice.getBoundingClientRect();
            const bounds = list.getBoundingClientRect();
            if (rect.bottom > bounds.bottom) {
              list.scrollTop += rect.bottom - bounds.bottom;
            } else if (rect.top < bounds.top) {
              list.scrollTop += rect.top - bounds.top;
            }
          }
          first = false;
        },
      },
    });
  }, [open, panelRef, triggerRef]);

  function choose(key: string): void {
    overlay.current?.setOpen(false, { returnFocus: false });
    setOpen(false);
    onSelect(key);
  }

  return (
    <>
      <IconButton
        size="s"
        variant="ghost"
        icon={pickerIcon}
        className="unica-document-tabs-action"
        ref={triggerRef}
        aria-expanded={open}
        aria-controls={id}
        aria-label={messages.all}
      />
      <div
        id={id}
        ref={panelRef}
        popover="auto"
        role="region"
        aria-label={messages.all}
        className="unica-overlay-surface unica-document-tabs-popup"
        data-surface="overlay"
      >
        {open && (
          <ul
            data-unica-scrollbar="always"
            className="unica-document-tabs-choices unica-scrollbar"
            role="list"
          >
            {items.map((item) => (
              <li key={item.value}>
                <DocumentDestination
                  choices
                  item={item}
                  current={item.value === current}
                  messages={messages}
                  onSelect={choose}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
