import { useMemo, useRef } from 'react';
import type { RefCallback } from 'react';
import { available, primary, listenTouch, liveRegion, onNextInteraction } from './input.js';
import { useIsoLayoutEffect } from '../core/useIsoLayoutEffect.js';
import { begin } from './session.js';
import type { BoardDragOptions, BoardMove } from './types.js';

function attach(
  port: HTMLDivElement,
  order: 'sorted' | 'manual',
  onMove: (move: BoardMove) => void,
): () => void {
  const manual = order === 'manual';
  let cancel: (() => void) | undefined;
  port.dataset.unicaBoardOrder = order;

  const view = port.ownerDocument.defaultView!;
  const events = new view.AbortController();
  const { signal } = events;
  const announce = liveRegion(port, signal);
  let pending: (BoardMove & { source: Element }) | undefined;
  const tracked = new Set<HTMLElement>();
  function update() {
    const cards = Array.from(
      port.querySelectorAll<HTMLElement>(
        ':scope > .unica-board-column > .unica-board-stack > [data-unica-board-card]',
      ),
    );
    const sources = cards.map(
      (card) =>
        card.querySelector<HTMLElement>(
          ':scope > button.unica-board-card-title, :scope > .unica-board-card-title a[href]',
        ) ?? card,
    );
    const current = new Set(sources);
    for (const node of tracked) {
      if (!current.has(node)) {
        node.removeAttribute('aria-keyshortcuts');
        if (node.matches('article')) {
          node.removeAttribute('tabindex');
        }
        tracked.delete(node);
      }
    }
    for (const node of sources) {
      if (!tracked.has(node)) {
        if (node.matches('article')) {
          node.tabIndex = 0;
        }
        node.setAttribute('aria-keyshortcuts', 'Space');
        tracked.add(node);
      }
    }
    if (!pending) {
      return;
    }
    const index = cards.findIndex((card) => card.dataset.unicaBoardCard === pending?.cardId);
    const card = cards[index];
    if (!card) {
      pending = undefined;
      return;
    }
    if (
      card.closest<HTMLElement>('.unica-board-column')?.dataset.unicaBoardColumn !==
      pending.columnId
    ) {
      return;
    }
    if (
      manual &&
      (card.nextElementSibling?.getAttribute('data-unica-board-card') ?? null) !== pending.beforeId
    ) {
      return;
    }
    pending = undefined;
    sources[index]?.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
  function forget(event: Event) {
    // React can restore focus to the same button during a keyed reorder.
    if (event.type !== 'focusin' || event.target !== pending?.source) {
      pending = undefined;
    }
  }
  const observer = new view.MutationObserver(update);
  observer.observe(port, {
    subtree: true,
    childList: true,
    attributeFilter: ['data-unica-board-card', 'href'],
  });
  update();
  onNextInteraction(port, signal, forget);
  listenTouch(port, signal);
  function start(event: PointerEvent | KeyboardEvent): void {
    if (cancel || !available(port)) {
      return;
    }
    const element = event.target as Element;
    const keyboard = 'key' in event;
    if (keyboard) {
      if (
        event.key !== ' ' ||
        event.repeat ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.isComposing ||
        !tracked.has(element as HTMLElement)
      ) {
        return;
      }
    } else if (!primary(event)) {
      return;
    }
    const card = element.closest<HTMLElement>('.unica-board-card');
    if (
      !card?.dataset.unicaBoardCard ||
      element.closest('.unica-board-strip') !== port ||
      (!keyboard &&
        card.contains(
          element.closest(
            '.unica-board-card-actions,a[href],button:not(.unica-board-card-title),input,select,textarea,[contenteditable=true],[draggable=true]',
          ),
        ))
    ) {
      return;
    }
    if (keyboard) {
      event.preventDefault();
    }
    let finished = false;
    const stop = begin({
      port,
      card,
      manual,
      origin: event,
      announce,
      finish: (move) => {
        finished = true;
        cancel = undefined;
        if (move) {
          if (keyboard) {
            pending = { ...move, source: element };
          }
          onMove(move);
        }
      },
    });
    if (!finished) {
      cancel = stop;
    }
  }
  port.addEventListener('keydown', start, { signal });
  port.addEventListener('pointerdown', start, { signal });
  return () => {
    cancel?.();
    events.abort();
    observer.disconnect();
    for (const node of tracked) {
      if (node.matches('article')) {
        node.removeAttribute('tabindex');
      }
      node.removeAttribute('aria-keyshortcuts');
    }
    port.removeAttribute('data-unica-board-order');
  };
}

/** Attach optional pointer and keyboard movement to a Board. */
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
