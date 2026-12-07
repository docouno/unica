import { useEffect } from 'react';

const IDLE_MS = 1400;
const FADE_MS = 220;
const EDGE_BAND = 20;
const MOVE_GATE_MS = 50;

interface ScrollbarFadeState {
  op: number;
  lastActive: number;
}

interface DocumentController {
  count: number;
  readonly preExistingAttr: string | null;
  readonly dispose: () => void;
}

const controllers = new WeakMap<Document, DocumentController>();

function isManagedScroller(el: HTMLElement): boolean {
  return (
    el.classList.contains('unica-scrollbar') && el.getAttribute('data-unica-scrollbar') !== 'always'
  );
}

function isNearScrollEdge(el: HTMLElement, clientX: number, clientY: number): boolean {
  const canScrollY = el.scrollHeight > el.clientHeight + 1;
  const canScrollX = el.scrollWidth > el.clientWidth + 1;
  if (!canScrollY && !canScrollX) {
    return false;
  }

  const rect = el.getBoundingClientRect();
  if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
    return false;
  }

  if (canScrollY) {
    const view = el.ownerDocument.defaultView;
    const rtl = view ? view.getComputedStyle(el).direction === 'rtl' : false;
    if (rtl) {
      if (clientX - rect.left <= EDGE_BAND) {
        return true;
      }
    } else if (rect.right - clientX <= EDGE_BAND) {
      return true;
    }
  }

  if (canScrollX && rect.bottom - clientY <= EDGE_BAND) {
    return true;
  }

  return false;
}

function createDocumentController(doc: Document): () => void {
  const view = doc.defaultView;
  if (!view) {
    return () => {};
  }

  if (
    typeof view.matchMedia === 'function' &&
    (view.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      view.matchMedia('(prefers-contrast: more)').matches)
  ) {
    return () => {};
  }

  const state = new WeakMap<HTMLElement, ScrollbarFadeState>();
  const active = new Set<HTMLElement>();
  let pinned: HTMLElement | null = null;
  let raf = 0;
  let lastFrame = 0;

  const tick = (now: number): void => {
    const dt = lastFrame ? Math.max(0, now - lastFrame) : 16;
    lastFrame = now;

    for (const el of active) {
      if (!el.isConnected) {
        active.delete(el);
        continue;
      }
      const entry = state.get(el);
      if (!entry) {
        active.delete(el);
        continue;
      }

      if (el === pinned) {
        entry.op = 1;
        entry.lastActive = now;
      } else if (now - entry.lastActive < IDLE_MS) {
        entry.op = 1;
      } else {
        entry.op = Math.max(0, entry.op - dt / FADE_MS);
      }

      if (entry.op === 0) {
        el.style.removeProperty('--_scrollbar-visibility');
        active.delete(el);
      } else {
        el.style.setProperty('--_scrollbar-visibility', entry.op.toFixed(3));
      }
    }

    raf = active.size > 0 ? view.requestAnimationFrame(tick) : 0;
    if (!raf) {
      lastFrame = 0;
    }
  };

  const poke = (el: HTMLElement): void => {
    let entry = state.get(el);
    if (!entry) {
      entry = { op: 1, lastActive: 0 };
      state.set(el, entry);
    }
    entry.op = 1;
    entry.lastActive = view.performance.now();
    el.style.setProperty('--_scrollbar-visibility', '1');
    active.add(el);
    if (!raf) {
      lastFrame = 0;
      raf = view.requestAnimationFrame(tick);
    }
  };

  const onScroll = (event: Event): void => {
    const target = event.target;
    if (target instanceof view.HTMLElement && isManagedScroller(target)) {
      poke(target);
    }
  };

  const findEdgeScrollers = (target: EventTarget | null, x: number, y: number): HTMLElement[] => {
    const matched: HTMLElement[] = [];
    let node: HTMLElement | null = target instanceof view.HTMLElement ? target : null;
    while (node && node !== doc.documentElement) {
      if (isManagedScroller(node) && isNearScrollEdge(node, x, y)) {
        matched.push(node);
      }
      node = node.parentElement;
    }
    return matched;
  };

  let lastMove = 0;
  const onPointerMove = (event: PointerEvent): void => {
    const now = view.performance.now();
    if (now - lastMove < MOVE_GATE_MS) {
      return;
    }
    lastMove = now;
    for (const scroller of findEdgeScrollers(event.target, event.clientX, event.clientY)) {
      poke(scroller);
    }
  };

  const onPointerDown = (event: PointerEvent): void => {
    const matched = findEdgeScrollers(event.target, event.clientX, event.clientY);
    const first = matched[0];
    if (first) {
      pinned = first;
      poke(first);
    }
  };

  const releasePinned = (): void => {
    if (pinned) {
      poke(pinned);
      pinned = null;
    }
  };

  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  doc.addEventListener('pointermove', onPointerMove, { passive: true });
  doc.addEventListener('pointerdown', onPointerDown, { passive: true });
  view.addEventListener('pointerup', releasePinned, { passive: true });
  view.addEventListener('pointercancel', releasePinned, { passive: true });
  view.addEventListener('blur', releasePinned, { passive: true });

  return () => {
    doc.removeEventListener('scroll', onScroll, { capture: true });
    doc.removeEventListener('pointermove', onPointerMove);
    doc.removeEventListener('pointerdown', onPointerDown);
    view.removeEventListener('pointerup', releasePinned);
    view.removeEventListener('pointercancel', releasePinned);
    view.removeEventListener('blur', releasePinned);
    if (raf) {
      view.cancelAnimationFrame(raf);
      raf = 0;
    }
    for (const el of active) {
      el.style.removeProperty('--_scrollbar-visibility');
    }
    active.clear();
    pinned = null;
  };
}

/**
 * Coordinates macOS-style auto-hide scrollbars for `.unica-scrollbar` surfaces
 * when `<UnicaProvider scrollbars="auto-hide">` is active.
 */
export function useAutoHideScrollbars(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') {
      return;
    }

    const doc = document;
    let entry = controllers.get(doc);
    if (!entry) {
      const preExistingAttr = doc.documentElement.getAttribute('data-unica-scrollbars');
      if (preExistingAttr !== 'auto-hide') {
        doc.documentElement.setAttribute('data-unica-scrollbars', 'auto-hide');
      }
      entry = {
        count: 0,
        preExistingAttr,
        dispose: createDocumentController(doc),
      };
      controllers.set(doc, entry);
    }
    entry.count += 1;

    return () => {
      const current = controllers.get(doc);
      if (!current) {
        return;
      }
      current.count -= 1;
      if (current.count <= 0) {
        current.dispose();
        controllers.delete(doc);
        if (current.preExistingAttr === null) {
          doc.documentElement.removeAttribute('data-unica-scrollbars');
        } else {
          doc.documentElement.setAttribute('data-unica-scrollbars', current.preExistingAttr);
        }
      }
    };
  }, [enabled]);
}
