import { useEffect } from 'react';

const IDLE_MS = 1400;
const FADE_MS = 220;
const EDGE_BAND = 20;
const MOVE_GATE_MS = 50;

interface ScrollbarFadeState {
  op: number;
  fadeStart: number;
  idleTimer: ReturnType<typeof setTimeout> | null;
}

interface DocumentController {
  count: number;
  readonly preExistingAttr: string | null;
  readonly dispose: () => void;
}

const controllers = new WeakMap<Document, DocumentController>();

function isManagedScroller(el: HTMLElement): boolean {
  if (!el.classList.contains('unica-scrollbar')) {
    return false;
  }
  const own = el.getAttribute('data-unica-scrollbar');
  if (own === 'always') {
    return false;
  }
  if (own === 'auto-hide') {
    return true;
  }
  const scope = el.closest('[data-unica-scrollbars]');
  return scope?.getAttribute('data-unica-scrollbars') === 'auto-hide';
}

function isElementRTL(el: HTMLElement): boolean {
  try {
    if (el.matches(':dir(rtl)')) {
      return true;
    }
    if (el.matches(':dir(ltr)')) {
      return false;
    }
  } catch {
    // Fallback for engines without :dir() selector support.
  }
  const explicit = el.closest('[dir]')?.getAttribute('dir')?.toLowerCase();
  if (explicit === 'rtl') {
    return true;
  }
  if (explicit === 'ltr') {
    return false;
  }
  return false;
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
    if (isElementRTL(el)) {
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

  const state = new WeakMap<HTMLElement, ScrollbarFadeState>();
  const tracked = new Set<HTMLElement>();
  const fading = new Set<HTMLElement>();
  let pinned: HTMLElement | null = null;
  let raf = 0;

  const reducedMotionQuery =
    typeof view.matchMedia === 'function'
      ? view.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  const highContrastQuery =
    typeof view.matchMedia === 'function' ? view.matchMedia('(prefers-contrast: more)') : null;

  const isPinnedByPreference = (): boolean =>
    Boolean(reducedMotionQuery?.matches || highContrastQuery?.matches);

  const clearElement = (el: HTMLElement): void => {
    const entry = state.get(el);
    if (entry?.idleTimer !== null && entry?.idleTimer !== undefined) {
      clearTimeout(entry.idleTimer);
      entry.idleTimer = null;
    }
    fading.delete(el);
    tracked.delete(el);
    el.style.removeProperty('--_scrollbar-visibility');
  };

  const clearAll = (): void => {
    if (raf) {
      view.cancelAnimationFrame(raf);
      raf = 0;
    }
    for (const el of Array.from(tracked)) {
      clearElement(el);
    }
    fading.clear();
    tracked.clear();
    pinned = null;
  };

  const tick = (now: number): void => {
    raf = 0;
    if (isPinnedByPreference()) {
      clearAll();
      return;
    }

    for (const el of fading) {
      if (!el.isConnected || el === pinned || !isManagedScroller(el)) {
        fading.delete(el);
        if (!el.isConnected || !isManagedScroller(el)) {
          clearElement(el);
        }
        continue;
      }
      const entry = state.get(el);
      if (!entry) {
        fading.delete(el);
        continue;
      }

      const elapsed = Math.max(0, now - entry.fadeStart);
      const nextOp = Math.max(0, 1 - elapsed / FADE_MS);
      entry.op = nextOp;

      if (nextOp === 0) {
        clearElement(el);
      } else {
        el.style.setProperty('--_scrollbar-visibility', nextOp.toFixed(3));
      }
    }

    if (fading.size > 0) {
      raf = view.requestAnimationFrame(tick);
    }
  };

  const scheduleFade = (el: HTMLElement, entry: ScrollbarFadeState): void => {
    if (entry.idleTimer !== null) {
      clearTimeout(entry.idleTimer);
      entry.idleTimer = null;
    }
    if (el === pinned) {
      return;
    }
    entry.idleTimer = setTimeout(() => {
      entry.idleTimer = null;
      if (!el.isConnected || el === pinned || isPinnedByPreference() || !isManagedScroller(el)) {
        if (!el.isConnected || !isManagedScroller(el)) {
          clearElement(el);
        }
        return;
      }
      entry.fadeStart = view.performance.now();
      fading.add(el);
      if (!raf) {
        raf = view.requestAnimationFrame(tick);
      }
    }, IDLE_MS);
  };

  const poke = (el: HTMLElement): void => {
    if (isPinnedByPreference()) {
      return;
    }
    let entry = state.get(el);
    if (!entry) {
      entry = { op: 0, fadeStart: 0, idleTimer: null };
      state.set(el, entry);
    }
    fading.delete(el);
    tracked.add(el);
    if (entry.op !== 1) {
      entry.op = 1;
      el.style.setProperty('--_scrollbar-visibility', '1');
    }
    scheduleFade(el, entry);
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
    while (node) {
      if (isManagedScroller(node) && isNearScrollEdge(node, x, y)) {
        matched.push(node);
      }
      node = node.parentElement;
    }
    return matched;
  };

  let lastMove = 0;
  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || isPinnedByPreference()) {
      return;
    }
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
    if (event.pointerType === 'touch' || isPinnedByPreference()) {
      return;
    }
    const matched = findEdgeScrollers(event.target, event.clientX, event.clientY);
    const first = matched[0];
    if (first) {
      pinned = first;
      poke(first);
    }
  };

  const releasePinned = (): void => {
    if (pinned) {
      const target = pinned;
      pinned = null;
      if (target.isConnected && isManagedScroller(target)) {
        poke(target);
      } else {
        clearElement(target);
      }
    }
  };

  const onPreferenceChange = (): void => {
    if (isPinnedByPreference()) {
      clearAll();
    }
  };

  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  doc.addEventListener('pointermove', onPointerMove, { passive: true });
  doc.addEventListener('pointerdown', onPointerDown, { passive: true });
  view.addEventListener('pointerup', releasePinned, { passive: true });
  view.addEventListener('pointercancel', releasePinned, { passive: true });
  view.addEventListener('blur', releasePinned, { passive: true });
  reducedMotionQuery?.addEventListener?.('change', onPreferenceChange);
  highContrastQuery?.addEventListener?.('change', onPreferenceChange);

  return () => {
    doc.removeEventListener('scroll', onScroll, { capture: true });
    doc.removeEventListener('pointermove', onPointerMove);
    doc.removeEventListener('pointerdown', onPointerDown);
    view.removeEventListener('pointerup', releasePinned);
    view.removeEventListener('pointercancel', releasePinned);
    view.removeEventListener('blur', releasePinned);
    reducedMotionQuery?.removeEventListener?.('change', onPreferenceChange);
    highContrastQuery?.removeEventListener?.('change', onPreferenceChange);
    clearAll();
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
