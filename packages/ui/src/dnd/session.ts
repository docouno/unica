import { isInsideDisabledFieldset } from '../core/forms/observeControlPath.js';
import { insertion, readColumns, columnAt } from './columns.js';
import { createPan } from './pan.js';
import { createPreview } from './preview.js';
import type { BoardMove, Column } from './types.js';

interface Session {
  port: HTMLDivElement;
  card: HTMLElement;
  manual: boolean;
  origin: PointerEvent;
  finish: (lifted: boolean, move?: BoardMove) => void;
}

export function begin({ port, card, manual, origin, finish }: Session): () => void {
  const view = port.ownerDocument.defaultView!;
  const controller = new view.AbortController();
  const options = { signal: controller.signal, capture: true };
  const { pointerId } = origin;
  // The page can scroll between pointerdown and crossing the drag threshold.
  const start = card.getBoundingClientRect();
  const grab = { x: origin.clientX - start.left, y: origin.clientY - start.top };
  let columns: Column[];
  let source: Column;
  let pan: ReturnType<typeof createPan>;
  let initial = 0;
  let preview: ReturnType<typeof createPreview>;
  let target: Column | undefined;
  let gap = 0;
  let x = origin.clientX;
  let y = origin.clientY;
  let frame = 0;
  let captured = false;

  function anchor(): HTMLElement | null {
    return target?.cards[gap] ?? null;
  }

  function project(column?: Column, index = 0): void {
    if (column === target && index === gap) {
      return;
    }
    if (manual && target && target !== column && !controller.signal.aborted) {
      // Preserve the grid's second track, including fractional pixels. The
      // application can still change the minimum height of the strip itself.
      const [, stackHeight] = view.getComputedStyle(port).gridTemplateRows.split(' ');
      if (stackHeight) {
        port.style.setProperty('--_unica-board-row-floor', stackHeight);
      }
    }
    target?.node.removeAttribute('data-unica-board-drop-target');
    target?.stack.removeAttribute('data-unica-board-slot');
    anchor()?.removeAttribute('data-unica-board-insert-before');
    target = column;
    gap = index;
    if (!column) {
      return;
    }
    if (column !== source || (manual && index !== initial)) {
      column.node.dataset.unicaBoardDropTarget = '';
    }
    if (manual) {
      const peer = anchor();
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
    if (captured && port.hasPointerCapture(pointerId)) {
      port.releasePointerCapture(pointerId);
    }
    if (preview) {
      project();
      preview.remove();
      card.removeAttribute('data-unica-board-dragging');
      port.removeAttribute('data-unica-board-moving');
      if (manual) {
        port.style.removeProperty('--_board-slot-height');
        port.style.removeProperty('--_board-slot-margin');
        port.style.removeProperty('--_unica-board-row-floor');
      }
    }
    finish(captured, move);
  }
  const cancel = () => end();
  // Never reinterpret an old insertion index against a new collection.
  function changed(record: MutationRecord): boolean {
    const node = record.target as Element;
    if (node.closest('.unica-board-strip') !== port) {
      return false;
    }
    if (record.type === 'attributes') {
      return node === port || node.matches('.unica-board-column,.unica-board-card');
    }
    if (node.matches('.unica-board-column')) {
      const added = record.addedNodes[0] as Element | undefined;
      return !added?.classList?.contains('unica-board-preview');
    }
    return node === port || node.matches('.unica-board-stack');
  }
  const observer = new view.MutationObserver((records) => {
    if (records.some(changed)) {
      cancel();
    }
  });
  observer.observe(port, {
    subtree: true,
    childList: true,
    attributeFilter: [
      'data-unica-board-column',
      'data-unica-board-drop-disabled',
      'data-unica-board-card',
      'hidden',
      'inert',
    ],
  });
  function valid(): boolean {
    return (
      port.isConnected &&
      (!captured || port.hasPointerCapture(pointerId)) &&
      (!preview || preview.isOpen()) &&
      !observer.takeRecords().some(changed) &&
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
    const index =
      manual && allowed
        ? insertion(
            allowed,
            allowed === target ? gap : allowed.cards.length,
            y,
            preview.boundsAt(y),
          )
        : 0;
    project(allowed, index);
    preview.describe(hit, anchor(), manual, top);
    preview.position(x, y);
  }
  function tick(time: number): void {
    if (!valid()) {
      return cancel();
    }
    locate(pan(time, x, y, manual ? target?.node : undefined));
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
      // Ordinary presses never scan the collection or measure scroll containers.
      if (origin.defaultPrevented) {
        return cancel();
      }
      const snapshot = readColumns(port, manual);
      const group = snapshot?.find((column) => column.cards.includes(card));
      if (!snapshot || !group) {
        return cancel();
      }
      columns = snapshot;
      source = group;
      initial = source.cards.indexOf(card);
      source.cards.splice(initial, 1);
      try {
        port.setPointerCapture(pointerId);
        captured = true;
      } catch {
        return cancel();
      }
      pan = createPan(port);
      const { height, marginBlock } = view.getComputedStyle(card);
      preview = createPreview(card, source, grab);
      // A synchronous beforetoggle handler can also cancel the session itself.
      if (controller.signal.aborted) {
        preview?.remove();
        return;
      }
      if (!preview) {
        return cancel();
      }
      port.dataset.unicaBoardMoving = '';
      if (manual) {
        port.style.setProperty('--_board-slot-height', height);
        port.style.setProperty('--_board-slot-margin', marginBlock);
        project(source, initial);
      }
      card.dataset.unicaBoardDragging = '';
      locate();
      frame = view.requestAnimationFrame(tick);
    }
    event.preventDefault();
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
    if (!target || (target === source && gap === initial)) {
      return cancel();
    }
    const move = { cardId: card.dataset.unicaBoardCard!, columnId: target.id };
    end(manual ? { ...move, beforeId: anchor()?.dataset.unicaBoardCard ?? null } : move);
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
