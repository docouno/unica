import {
  composedAncestors,
  composedContains,
  getDeepActiveElement,
  matchesSafe,
} from '../../core/dom.js';
import { focusElement } from '../../core/overlay/dom.js';

export const stickyFlag = 'data-unica-table-sticky';

interface TableViewport {
  readonly port: HTMLDivElement;
  readonly table: HTMLTableElement;
}

function viewportFor(target: Element): TableViewport | undefined {
  for (const element of composedAncestors(target)) {
    if (matchesSafe(element, ':popover-open, dialog:modal')) {
      break;
    }
    if (element.localName === 'table') {
      const port = element.parentElement;
      if (port?.matches('div.unica-table-container')) {
        return { port: port as HTMLDivElement, table: element as HTMLTableElement };
      }
    }
  }
  return undefined;
}

function layoutScale(visual: number, layout: number): number {
  return (layout && visual / layout) || 1;
}

function visibleArea({ port, table }: TableViewport, target: Element) {
  const box = port.getBoundingClientRect();
  const scaleX = layoutScale(box.width, port.offsetWidth);
  const scaleY = layoutScale(box.height, port.offsetHeight);
  const left = box.left + port.clientLeft * scaleX;
  const top = box.top + port.clientTop * scaleY;
  const header = port.hasAttribute(stickyFlag) ? table.tHead : null;
  const belowHeader =
    header &&
    !composedContains(header, target) &&
    !(table.caption && composedContains(table.caption, target));
  return {
    left,
    top: belowHeader ? Math.max(top, header.getBoundingClientRect().bottom) : top,
    right: left + port.clientWidth * scaleX,
    bottom: top + port.clientHeight * scaleY,
    scaleX,
    scaleY,
  };
}

function revealDelta(start: number, end: number, low: number, high: number): number {
  // When the target spans the viewport, both edges cannot be revealed at once.
  if (low >= high || (start <= low && end >= high)) {
    return 0;
  }
  if (end - start > high - low) {
    return start > low ? start - low : end - high;
  }
  return Math.min(0, start - low) || Math.max(0, end - high);
}

interface TableFocusTracker {
  readonly measure: (newFocus?: boolean) => void;
  readonly clear: () => void;
}

/** Track layout independently of native scrolling so a data refresh cannot undo a reader's scroll. */
export function trackTableFocus(port: HTMLDivElement): TableFocusTracker {
  let previousTarget: Element | null = null;
  let previousLayout: readonly number[] = [];
  let movement: IntersectionObserver | undefined;
  let watchedFrame: Element | null = null;
  function clear(): void {
    previousTarget = null;
    movement?.disconnect();
    movement = undefined;
    watchedFrame = null;
  }
  function measure(newFocus = false): void {
    const target = getDeepActiveElement(port.ownerDocument);
    if (!target || target === port || !composedContains(port, target)) {
      clear();
      return;
    }
    const viewport = viewportFor(target);
    if (!viewport || viewport.port !== port) {
      clear();
      return;
    }
    const area = visibleArea(viewport, target);
    // The text editor paints its focus ring on the field shell.
    const frame =
      (target.matches('.unica-input-native') && target.closest('.unica-input')) || target;
    const box = frame.getBoundingClientRect();
    const table = viewport.table.getBoundingClientRect();
    const header = port.hasAttribute(stickyFlag) ? viewport.table.tHead : null;
    const head = header?.getBoundingClientRect();
    const inHeader = header && composedContains(header, target);
    // Watch only this frame, in table coordinates. Narrow the observation rectangle to its
    // current bounds so an inherited column resize is observable even when no box resizes.
    const root = header && inHeader ? header : viewport.table;
    const bounds = inHeader && head ? head : table;
    const x = layoutScale(bounds.width, root.offsetWidth);
    const y = layoutScale(bounds.height, root.offsetHeight);
    const margin = [
      (bounds.top - box.top) / y,
      (box.right - bounds.right) / x,
      (box.bottom - bounds.bottom) / y,
      (bounds.left - box.left) / x,
    ]
      .map((edge) => `${Math.ceil(edge)}px`)
      .join(' ');
    const Observer = port.ownerDocument.defaultView?.IntersectionObserver;
    if (
      Observer &&
      (watchedFrame !== frame || movement?.root !== root || movement.rootMargin !== margin)
    ) {
      movement?.disconnect();
      movement = new Observer(
        (_entries, observer) => {
          if (observer === movement) {
            measure();
          }
        },
        { root, rootMargin: margin, threshold: [0, 1] },
      );
      watchedFrame = frame;
      movement.observe(frame);
    }
    const layout = [
      box.left - table.left,
      box.top - (inHeader && head ? head.top : table.top),
      box.width,
      box.height,
      port.clientWidth,
      port.clientHeight,
      head?.height ?? 0,
    ];
    if (
      !newFocus &&
      target === previousTarget &&
      layout.every((value, i) => value === previousLayout[i])
    ) {
      return;
    }
    previousTarget = target;
    previousLayout = layout;
    const insetX = 4 * area.scaleX;
    const insetY = 4 * area.scaleY;
    const left = revealDelta(box.left, box.right, area.left + insetX, area.right - insetX);
    const top = revealDelta(box.top, box.bottom, area.top + insetY, area.bottom - insetY);
    if (left || top) {
      port.scrollBy({ left: left / area.scaleX, top: top / area.scaleY, behavior: 'instant' });
    }
  }
  return { measure, clear };
}

/** An opaque sticky header clips body anchors even when their layout boxes still intersect. */
export function clippingTableContainer(anchor: Element): HTMLDivElement | undefined {
  const viewport = viewportFor(anchor);
  if (!viewport || !viewport.port.hasAttribute('tabindex')) {
    return undefined;
  }
  const area = visibleArea(viewport, anchor);
  const box = anchor.getBoundingClientRect();
  if (
    box.bottom <= area.top ||
    box.top >= area.bottom ||
    box.right <= area.left ||
    box.left >= area.right
  ) {
    return viewport.port;
  }
  return undefined;
}

/** Move owned focus before a native close can restore the clipped trigger and scroll it back. */
export function restoreClippedAnchorFocus(anchor: Element, panel: HTMLElement): void {
  const port = clippingTableContainer(anchor);
  if (port && composedContains(panel, getDeepActiveElement(panel.ownerDocument))) {
    focusElement(port, panel.ownerDocument);
  }
}
