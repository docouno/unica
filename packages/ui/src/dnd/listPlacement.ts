import { insertionIndex, type VerticalBounds } from './insertion.js';

// Keep the DOM, Tab order and virtual measurements stationary until the owner
// accepts the move. Only the mounted neighbours between the two positions move.
export function listPlacement(
  port: HTMLElement,
  source: HTMLElement,
  signal: AbortSignal,
): {
  slot: HTMLElement;
  start: (onResize: () => void) => void;
  project: (target?: HTMLElement, after?: boolean) => void;
  hit: (surface: VerticalBounds | number) => { row: HTMLElement; after: boolean } | undefined;
} {
  const view = port.ownerDocument.defaultView!;
  const virtual = source.hasAttribute('data-unica-virtual-key');
  const slot = port.ownerDocument.createElement('span');
  slot.className = 'unica-list-slot';
  slot.setAttribute('aria-hidden', 'true');
  const offsets = new Map<HTMLElement, { y: number; previous: string }>();
  let peers: HTMLElement[] = [];
  let original = 0;
  let gap = 0;
  let resize: ResizeObserver | undefined;
  let positions: MutationObserver | undefined;
  // The virtual step can be taller than the visible record. Keep the step
  // for layout and use the actual surface for crossing a neighbour.
  function surfaceBox(row: HTMLElement) {
    const box = row.firstElementChild?.getBoundingClientRect();
    return box?.height ? box : row.getBoundingClientRect();
  }

  function bounds(row: HTMLElement, visible = false) {
    const rect = visible && virtual ? surfaceBox(row) : row.getBoundingClientRect();
    rect.y -= (offsets.get(row)?.y ?? 0) * (row.currentCSSZoom || 1);
    return rect;
  }

  function hit(surface: VerticalBounds | number) {
    if (original < 0) {
      return;
    }
    // With two clicks the pointer names a spot in the original order.
    // Only a continuous drag has a surface to compare with live neighbours.
    const index =
      typeof surface === 'number'
        ? insertionIndex(peers, original, { top: surface, bottom: surface }, (row) =>
            bounds(row, true),
          )
        : insertionIndex(peers, gap, surface, virtual ? surfaceBox : undefined);
    if (index === original) {
      return;
    }
    const after = index > original;
    return { row: peers[after ? index - 1 : index]!, after };
  }

  function project(target?: HTMLElement, after = false) {
    const rows = Array.from(port.querySelectorAll<HTMLElement>(':scope > li:not([hidden])'));
    const next = new Map<HTMLElement, { y: number; index: number }>();
    const start = rows.indexOf(source);
    const end = target ? rows.indexOf(target) : -1;
    // Hit testing uses the live, displaced peers. Projection itself always
    // starts from the original layout so translations never accumulate.
    peers = rows.filter((row) => row !== source);
    original = start;
    gap = start;
    if (target && start >= 0 && end >= 0 && start !== end) {
      gap = end;
      const from = bounds(source);
      const to = bounds(target);
      const zoom = source.currentCSSZoom || 1;
      const gutter = Math.max(
        parseFloat(view.getComputedStyle(source).marginBlockStart) || 0,
        parseFloat(view.getComputedStyle(target).marginBlockStart) || 0,
      );
      const step = from.height / zoom + gutter;
      next.set(source, {
        y: (after ? to.bottom - from.bottom : to.top - from.top) / zoom,
        index: end,
      });
      for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
        const row = rows[i]!;
        if (row !== source) {
          next.set(row, { y: after ? -step : step, index: after ? i - 1 : i + 1 });
        }
      }
    }
    // Observe only the two virtual endpoints, outside our own translate writes.
    positions?.disconnect();
    for (const [row, { previous }] of offsets) {
      if (!next.has(row)) {
        row.style.translate = previous;
        row.removeAttribute('data-unica-list-position');
        offsets.delete(row);
        resize?.unobserve(row);
      }
    }
    for (const [row, { y, index }] of next) {
      // Separators and branch guides follow the visual first and last child.
      if (row.classList.contains('unica-record-frame-row')) {
        row.dataset.unicaListPosition =
          index === 0 ? 'first' : index === rows.length - 1 ? 'last' : 'middle';
      }
      const old = offsets.get(row);
      if (!old) {
        resize?.observe(row, { box: 'border-box' });
      }
      if (old?.y !== y) {
        offsets.set(row, { y, previous: old?.previous ?? row.style.translate });
        row.style.translate = '0 ' + y + 'px';
      }
    }
    if (positions && target && next.size) {
      const styles = { attributeFilter: ['style'] };
      positions.observe(source, styles);
      positions.observe(target, styles);
    }
  }

  function sizeSlot() {
    if (virtual) {
      slot.style.blockSize = surfaceBox(source).height / (source.currentCSSZoom || 1) + 'px';
    }
  }

  function start(onResize: () => void) {
    // The virtualizer commits new row offsets after measurement. Opposite
    // height changes can leave every observed box the same size at commit.
    if (virtual) {
      positions = new view.MutationObserver(onResize);
    }
    // Measured rows can change height without any child list mutation.
    if (view.ResizeObserver) {
      resize = new view.ResizeObserver(() => {
        sizeSlot();
        onResize();
      });
      resize.observe(port);
      if (virtual && source.firstElementChild) {
        resize.observe(source.firstElementChild, { box: 'border-box' });
      }
    }
    sizeSlot();
    source.append(slot);
    project();
    signal.addEventListener(
      'abort',
      () => {
        positions?.disconnect();
        resize?.disconnect();
        slot.remove();
        for (const [row, { previous }] of offsets) {
          row.style.translate = previous;
          row.removeAttribute('data-unica-list-position');
        }
      },
      { once: true },
    );
  }
  return { slot, start, project, hit };
}

// The layout is owned by ListItem. Lift that same element into the top layer
// without cloning IDs, inputs, open panels or their actions.
export function liftListRow(row: HTMLElement, box: DOMRect, signal: AbortSignal): HTMLElement {
  const view = row.ownerDocument.defaultView!;
  const layout = row.querySelector<HTMLElement>(':scope > .unica-list-item-layout')!;
  const style = view.getComputedStyle(row);
  const height = row.style.height;
  const contents = view.getComputedStyle(layout).display === 'contents';
  if (!contents) {
    const rect = layout.getBoundingClientRect();
    const parent = row.getBoundingClientRect();
    box.x += rect.left - parent.left;
    box.y += rect.top - parent.top;
    box.width = rect.width;
    box.height = rect.height;
  }
  row.style.height = style.height;
  row.dataset.unicaListLifted = '';
  layout.classList.add('unica-drag-preview', 'unica-list-preview');
  if (contents) {
    layout.style.display = 'flow-root';
  }
  const zoom = row.currentCSSZoom || 1;
  layout.style.inlineSize = box.width / zoom + 'px';
  layout.style.blockSize = box.height / zoom + 'px';
  signal.addEventListener(
    'abort',
    () => {
      if (layout.matches(':popover-open')) {
        layout.hidePopover();
      }
      layout.removeAttribute('popover');
      layout.removeAttribute('data-unica-drag-blocked');
      layout.classList.remove('unica-drag-preview', 'unica-list-preview');
      layout.removeAttribute('style');
      row.removeAttribute('data-unica-list-lifted');
      row.style.height = height;
    },
    { once: true },
  );
  return layout;
}
