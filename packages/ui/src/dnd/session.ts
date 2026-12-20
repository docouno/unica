import { isInsideDisabledFieldset } from '../core/forms/observeControlPath.js';
import { columnAt, insertion } from './columns.js';
import { createPan } from './pan.js';
import { createPreview } from './preview.js';
import type { BoardMove, Column } from './types.js';

interface Session {
  port: HTMLDivElement;
  columns: Column[];
  source: Column;
  card: HTMLElement;
  manual: boolean;
  origin: PointerEvent;
  finish: (lifted: boolean, move?: BoardMove) => void;
}

export function begin({
  port,
  columns,
  source,
  card,
  manual,
  origin,
  finish,
}: Session): () => void {
  const view = port.ownerDocument.defaultView!;
  const controller = new view.AbortController();
  const options = { signal: controller.signal, capture: true };
  const { pointerId } = origin;
  const pan = createPan(port);
  const next = source.cards[source.cards.indexOf(card) + 1] ?? null;
  let preview: ReturnType<typeof createPreview>;
  let target: Column | undefined;
  let before: HTMLElement | null = null;
  let x = origin.clientX;
  let y = origin.clientY;
  let frame = 0;
  const initialHeight = port.style.minBlockSize;

  function project(column?: Column, peer: HTMLElement | null = null): void {
    if (column === target && peer === before) {
      return;
    }
    target?.node.removeAttribute('data-unica-board-drop-target');
    target?.stack.removeAttribute('data-unica-board-slot');
    before?.removeAttribute('data-unica-board-insert-before');
    target = column;
    before = peer;
    if (!column) {
      return;
    }
    if (column !== source || (manual && peer !== next)) {
      column.node.dataset.unicaBoardDropTarget = '';
    }
    if (manual) {
      column.stack.dataset.unicaBoardSlot = peer ? 'before' : 'end';
      peer?.setAttribute('data-unica-board-insert-before', '');
    }
  }

  function end(move?: BoardMove): void {
    if (controller.signal.aborted) {
      return;
    }
    controller.abort();
    observer.disconnect();
    view.cancelAnimationFrame(frame);
    if (port.hasPointerCapture(pointerId)) {
      port.releasePointerCapture(pointerId);
    }
    if (preview) {
      project();
      preview.remove();
      card.removeAttribute('data-unica-board-dragging');
      port.removeAttribute('data-unica-board-moving');
      if (manual) {
        port.style.removeProperty('--_board-slot-height');
        port.style.minBlockSize = initialHeight;
      }
    }
    finish(!!preview, move);
  }
  const cancel = () => end();
  // Never reinterpret an old insertion index against a new collection.
  const observer = new view.MutationObserver(cancel);
  observer.observe(port, { childList: true });
  for (const column of columns) {
    observer.observe(column.node, {
      childList: true,
      attributes: true,
      attributeFilter: [
        'data-unica-board-column',
        'data-unica-board-drop-disabled',
        'hidden',
        'inert',
      ],
    });
    observer.observe(column.stack, { childList: true });
    for (const item of column.cards) {
      observer.observe(item, {
        attributes: true,
        attributeFilter: ['data-unica-board-card', 'hidden', 'inert'],
      });
    }
  }
  function valid(): boolean {
    return (
      port.isConnected &&
      !observer.takeRecords().length &&
      !isInsideDisabledFieldset(port) &&
      !port.closest('[hidden],[inert]') &&
      !!card.dataset.unicaBoardCard
    );
  }

  function locate(top = 0): void {
    if (!preview) {
      return;
    }
    const hit = columnAt(port, columns, x, y);
    const allowed =
      hit &&
      !hit.node.dataset.unicaBoardDropDisabled &&
      !hit.node.inert &&
      (manual || hit !== source)
        ? hit
        : undefined;
    const peer =
      manual && allowed
        ? insertion(allowed, card, allowed === target ? before : null, y, preview.boundsAt(y))
        : null;
    project(allowed, peer);
    preview.describe(hit, before, manual, top);
    preview.position(x, y);
  }
  function tick(time: number): void {
    if (!valid()) {
      return cancel();
    }
    locate(pan(time, x, y, manual && !!target));
    frame = view.requestAnimationFrame(tick);
  }
  function track(event: PointerEvent): void {
    if (event.pointerId !== pointerId) {
      return;
    }
    x = event.clientX;
    y = event.clientY;
    if (!(event.buttons & 1) || !valid()) {
      return cancel();
    }
    if (!preview) {
      if (Math.hypot(x - origin.clientX, y - origin.clientY) < 5) {
        return;
      }
      try {
        port.setPointerCapture(pointerId);
      } catch {
        return cancel();
      }
      preview = createPreview(card, port, origin);
      if (!preview) {
        return cancel();
      }
      port.dataset.unicaBoardMoving = '';
      if (manual) {
        port.style.minBlockSize = port.offsetHeight + 'px';
        port.style.setProperty('--_board-slot-height', view.getComputedStyle(card).height);
        project(source, next);
      }
      card.dataset.unicaBoardDragging = '';
      frame = view.requestAnimationFrame(tick);
    }
    event.preventDefault();
    locate();
  }
  function release(event: PointerEvent): void {
    if (event.pointerId !== pointerId) {
      return;
    }
    if (!preview || !valid()) {
      return cancel();
    }
    x = event.clientX;
    y = event.clientY;
    locate();
    if (!target || (target === source && before === next)) {
      return cancel();
    }
    const move = { cardId: card.dataset.unicaBoardCard!, columnId: target.id };
    end(manual ? { ...move, beforeId: before?.dataset.unicaBoardCard ?? null } : move);
  }
  view.addEventListener('pointermove', track, options);
  view.addEventListener('pointerup', release, options);
  view.addEventListener(
    'pointercancel',
    (event) => {
      if (event.pointerId === pointerId) {
        cancel();
      }
    },
    options,
  );
  port.addEventListener(
    'lostpointercapture',
    (event) => {
      if (event.target === port && event.pointerId === pointerId) {
        cancel();
      }
    },
    options,
  );
  // Space can synthesize a click on keyup when the title already has a pointer press.
  card.addEventListener(
    'click',
    (event) => {
      if (preview) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    options,
  );
  view.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab') {
        cancel();
      }
      if (event.key === 'Escape') {
        if (preview) {
          event.preventDefault();
          event.stopPropagation();
        }
        cancel();
      }
    },
    options,
  );
  view.addEventListener('blur', cancel, { signal: controller.signal });
  return cancel;
}
