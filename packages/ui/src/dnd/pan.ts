function scrollOwner(port: HTMLElement): Element {
  const doc = port.ownerDocument;
  const view = doc.defaultView!;
  for (let node = port.parentElement; node; node = node.parentElement) {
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
  const page = scrollOwner(port);
  const view = port.ownerDocument.defaultView!;
  let last = view.performance.now();
  let since = 0;
  let direction = 0;

  return (time: number, x: number, y: number, vertical: boolean): number => {
    const rect = port.getBoundingClientRect();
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
    const dy = vertical ? Math.max(0, y - bottom + 36) - Math.max(0, top + 36 - y) : 0;
    if (Math.sign(dy) !== direction) {
      direction = Math.sign(dy);
      since = time;
    }
    if (dy && time - since > 240) {
      // A long document must not pull the last drop target away from the pointer.
      const room = dy > 0 ? rect.bottom - y : y - rect.top;
      const step = Math.min(Math.abs((dy * elapsed) / 85), Math.max(0, room - 2));
      page.scrollBy({ top: direction * step, behavior: 'instant' });
    }
    return top;
  };
}
