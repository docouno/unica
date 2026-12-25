import {
  guardConfirmation,
  available,
  horizontal,
  trackPointer,
  watchAvailability,
} from './input.js';
import { insertion, readColumns, columnAt } from './columns.js';
import { createPan } from './pan.js';
import { createPreview } from './preview.js';
import type { BoardMove, Column } from './types.js';

interface Session {
  port: HTMLDivElement;
  card: HTMLElement;
  manual: boolean;
  origin: PointerEvent | KeyboardEvent;
  announce: (text: string) => void;
  finish: (move?: BoardMove) => void;
}

export function begin({ port, card, manual, origin, announce, finish }: Session): () => void {
  const view = port.ownerDocument.defaultView!;
  const controller = new view.AbortController();
  const options = { signal: controller.signal, capture: true };
  const pointer = 'pointerId' in origin ? origin : null;
  const keyboard = !pointer;
  const touch = pointer?.pointerType === 'touch';
  let x = pointer?.clientX ?? 0;
  let y = pointer?.clientY ?? 0;
  // The keyboard gap needs its own scroll target, even in an empty column.
  const slot = manual && keyboard ? port.ownerDocument.createElement('div') : null;
  if (slot) {
    slot.className = 'unica-board-keyboard-slot';
    slot.setAttribute('aria-hidden', 'true');
  }
  let moved = false;
  // The page can scroll between pointerdown and crossing the drag threshold.
  const start = card.getBoundingClientRect();
  const grab = {
    x: x - start.left,
    y:
      y -
      start.top +
      (touch
        ? Math.min((16 * start.height) / (card.offsetHeight || start.height || 1), start.height / 4)
        : 0),
  };
  let columns: Column[];
  let source: Column;
  let pan: ReturnType<typeof createPan>;
  let initial = 0;
  let preview: ReturnType<typeof createPreview>;
  let target: Column | undefined;
  let gap = 0;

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
    slot?.remove();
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
      if (slot) {
        column.stack.insertBefore(slot, peer);
      }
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
    if (captured) {
      project();
      preview?.remove();
      port.removeAttribute('data-unica-board-keyboard');
      if (keyboard) {
        announce(move ? '' : 'Move cancelled.');
      }
      card.removeAttribute('data-unica-board-dragging');
      port.removeAttribute('data-unica-board-moving');
      if (manual) {
        port.style.removeProperty('--_board-slot-height');
        port.style.removeProperty('--_board-slot-margin');
        port.style.removeProperty('--_unica-board-row-floor');
      }
    }
    if (keyboard && card.matches(':focus-within')) {
      card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
    finish(move);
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
    if (slot && [...record.addedNodes, ...record.removedNodes].every((item) => item === slot)) {
      return false;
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
      (!captured || !pointer || port.hasPointerCapture(pointer.pointerId)) &&
      (!preview || preview.isOpen()) &&
      !observer.takeRecords().some(changed) &&
      available(port) &&
      !!card.dataset.unicaBoardCard
    );
  }

  function canDrop(column: Column): boolean {
    return !column.node.dataset.unicaBoardDropDisabled && !column.node.inert && !column.node.hidden;
  }
  function locate(top = 0): void {
    if (!preview) {
      return;
    }
    const hit = columnAt(port, columns, x, y);
    const allowed = hit && canDrop(hit) && (manual || hit !== source) ? hit : undefined;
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
    if (moved) {
      locate(pan(time, x, y, manual ? target?.node : undefined));
    }
    frame = view.requestAnimationFrame(tick);
  }
  function lift() {
    if (!valid()) {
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
    captured = true;
    const { height, marginBlock } = view.getComputedStyle(card);
    if (pointer) {
      pan = createPan(port);
      preview = createPreview(card, source, grab);
      if (controller.signal.aborted) {
        preview?.remove();
        return;
      }
      if (!preview) {
        return cancel();
      }
      preview.position(x, y);
    } else {
      port.dataset.unicaBoardKeyboard = '';
    }
    port.dataset.unicaBoardMoving = '';
    if (manual) {
      port.style.setProperty('--_board-slot-height', height);
      port.style.setProperty('--_board-slot-margin', marginBlock);
      project(source, initial);
    }
    card.dataset.unicaBoardDragging = '';

    if (pointer) {
      frame = view.requestAnimationFrame(tick);
    } else {
      project(source, initial);
      announce(
        'Picked up ' +
          card.querySelector('.unica-board-card-title')?.textContent +
          '. Use arrows to move, Enter to place, Escape to cancel.',
      );
    }
  }
  function commit() {
    if (!target || !canDrop(target) || (target === source && (!manual || gap === initial))) {
      return cancel();
    }
    const move = { cardId: card.dataset.unicaBoardCard!, columnId: target.id };
    end(manual ? { ...move, beforeId: anchor()?.dataset.unicaBoardCard ?? null } : move);
  }
  function key(event: KeyboardEvent) {
    if (event.key === 'Tab' || !valid()) {
      return cancel();
    }
    if (event.altKey || event.metaKey || event.ctrlKey || event.isComposing) {
      return;
    }
    const dx = horizontal(event, port);
    const dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!dx && !dy && !['Escape', 'Enter', ' '].includes(event.key)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      return cancel();
    }
    if (!dx && !dy) {
      if (!event.repeat) {
        guardConfirmation(port, event.key);
        commit();
      }
      return;
    }
    let i = columns.indexOf(target ?? source);
    let next = columns[i + dx];
    while (next && !canDrop(next)) {
      announce(next.node.dataset.unicaBoardDropDisabled ?? 'Unavailable');
      if (!dx) {
        return;
      }
      i += dx;
      next = columns[i + dx];
    }
    if (!next) {
      return;
    }
    project(next, manual ? Math.max(0, Math.min(next.cards.length, gap + dy)) : 0);
    const label = next.heading.querySelector('.unica-board-column-name')?.textContent ?? next.id;
    const column = ', column ' + (columns.indexOf(next) + 1) + ' of ' + columns.length;
    announce(
      label + column + (manual ? ', position ' + (gap + 1) + ' of ' + (next.cards.length + 1) : ''),
    );
    (slot ?? next.heading).scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'instant',
    });
  }

  watchAvailability(port, controller.signal, cancel);
  if (pointer) {
    trackPointer({
      port,
      origin: pointer,
      signal: controller.signal,
      cancel,
      lift,
      move: (left, top) => {
        x = left;
        y = top;
        if (!valid()) {
          return cancel();
        }
        if (!moved) {
          moved = true;
          locate();
        }
      },
      release: (left, top) => {
        if (!preview || !valid()) {
          return cancel();
        }
        x = left;
        y = top;
        locate();
        commit();
      },
    });
  } else {
    view.addEventListener('keydown', key, options);
    view.addEventListener('pointerdown', cancel, options);
    view.addEventListener('blur', cancel, { signal: controller.signal });
    card.addEventListener('focusout', cancel, options);
    lift();
  }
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
  return cancel;
}
