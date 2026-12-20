import { getParentElementSafe } from '../core/dom.js';

function scrollOwner(port: HTMLElement): Element {
  const doc = port.ownerDocument;
  const view = doc.defaultView!;
  for (let node = getParentElementSafe(port); node; node = getParentElementSafe(node)) {
    if (
      node.scrollHeight > node.clientHeight &&
      /^(auto|scroll)$/.test(view.getComputedStyle(node).overflowY)
    ) {
      return node;
    }
  }
  return doc.scrollingElement ?? doc.documentElement;
}

export function createPan(port: HTMLElement) {
  let page = scrollOwner(port);
  let height = port.offsetHeight;
  const view = port.ownerDocument.defaultView!;
  let last = view.performance.now();
  let since = 0;
  let direction = 0;

  return (time: number, x: number, y: number, target?: HTMLElement): number => {
    const rect = port.getBoundingClientRect();
    // A gap can make an initially fitting panel scrollable.
    if (height !== port.offsetHeight) {
      height = port.offsetHeight;
      page = scrollOwner(port);
    }
    const viewport = page.getBoundingClientRect();
    const top =
      Math.max(0, viewport.top) + (parseFloat(view.getComputedStyle(page).scrollPaddingTop) || 0);
    const bottom =
      page === port.ownerDocument.scrollingElement
        ? view.innerHeight
        : Math.min(view.innerHeight, viewport.bottom);
    const elapsed = Math.min(32, time - last);
    last = time;
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      const edge = Math.min(52, rect.width / 6);
      const speed =
        Math.max(0, 1 - (rect.right - x) / edge) - Math.max(0, 1 - (x - rect.left) / edge);
      if (speed) {
        port.scrollBy({ left: speed * elapsed * 0.7, behavior: 'instant' });
      }
    }
    const dy = target ? Math.max(0, y - bottom + 36) - Math.max(0, top + 36 - y) : 0;
    if (Math.sign(dy) !== direction) {
      direction = Math.sign(dy);
      since = time;
    }
    if (target && dy && time - since > 240) {
      // A long document must not pull the last drop target away from the pointer.
      const column = target.getBoundingClientRect();
      const room = dy > 0 ? column.bottom - y : y - column.top;
      const step = Math.min(Math.abs((dy * elapsed) / 85), Math.max(0, room - 2));
      // Geometry is in viewport pixels, scrollBy uses the panel's local units.
      const scale =
        page instanceof view.HTMLElement && page.offsetHeight
          ? viewport.height / page.offsetHeight
          : 1;
      page.scrollBy({ top: (direction * step) / scale, behavior: 'instant' });
    }
    return top;
  };
}
