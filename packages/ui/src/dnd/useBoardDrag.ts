import { useMemo, useRef } from 'react';
import type { RefCallback } from 'react';
import { isInsideDisabledFieldset } from '../core/forms/observeControlPath.js';
import { useIsoLayoutEffect } from '../core/useIsoLayoutEffect.js';
import { readColumns } from './columns.js';
import { begin } from './session.js';
import type { BoardDragOptions, BoardMove } from './types.js';

// The compatibility click may arrive after an order change has detached the ref.
// Scope the guard to this press, leaving keyboard activation and the next press alone.
function guardRelease(port: HTMLElement, pointerId: number): void {
  const events = new port.ownerDocument.defaultView!.AbortController();
  const options = { capture: true, signal: events.signal };
  port.addEventListener('pointerdown', () => events.abort(), options);
  port.addEventListener(
    'click',
    (event) => {
      if (
        !event.detail ||
        ('pointerId' in event && event.pointerId !== pointerId && event.pointerId !== -1)
      ) {
        return;
      }
      events.abort();
      event.preventDefault();
      event.stopPropagation();
    },
    options,
  );
}

function attach(
  port: HTMLDivElement,
  order: 'sorted' | 'manual',
  onMove: (move: BoardMove) => void,
): () => void {
  const manual = order === 'manual';
  let cancel: (() => void) | undefined;
  port.dataset.unicaBoardOrder = order;
  function start(event: PointerEvent): void {
    if (!event.isPrimary || cancel) {
      return;
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.pointerType === 'touch' ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.metaKey ||
      isInsideDisabledFieldset(port)
    ) {
      return;
    }
    const element = event.target as Element;
    const card = element.closest<HTMLElement>('.unica-board-card');
    if (
      !card?.dataset.unicaBoardCard ||
      element.closest('.unica-board-strip') !== port ||
      element.closest(
        '.unica-board-card-actions,a,button:not(.unica-board-card-title),input,select,textarea,[contenteditable=true],[draggable=true]',
      )
    ) {
      return;
    }
    const columns = readColumns(port, manual);
    const source = columns?.find((column) => column.cards.includes(card));
    if (!source || !columns) {
      return;
    }
    cancel = begin({
      port,
      columns,
      source,
      card,
      manual,
      origin: event,
      finish: (lifted, move) => {
        cancel = undefined;
        if (lifted) {
          guardRelease(port, event.pointerId);
        }
        if (move) {
          onMove(move);
        }
      },
    });
  }
  port.addEventListener('pointerdown', start);
  return () => {
    cancel?.();
    port.removeAttribute('data-unica-board-order');
    port.removeEventListener('pointerdown', start);
  };
}

/** Attach optional mouse and pen movement to a Board. Touch remains native. */
export function useBoardDrag({
  onMove,
  order = 'sorted',
  disabled = false,
}: BoardDragOptions): RefCallback<HTMLDivElement> {
  const latest = useRef(onMove);
  useIsoLayoutEffect(() => {
    latest.current = onMove;
  }, [onMove]);
  return useMemo(
    () => (node) => {
      if (node && !disabled) {
        return attach(node, order, (move) => latest.current(move));
      }
    },
    [order, disabled],
  );
}
