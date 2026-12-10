import { useEffect } from 'react';
import type { ScrollbarBehavior } from './themes.js';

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

  const rect =
    el === el.ownerDocument.scrollingElement
      ? { left: 0, top: 0, right: el.clientWidth, bottom: el.clientHeight }
      : el.getBoundingClientRect();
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

  const state = new Map<HTMLElement, ScrollbarFadeState>();
  const fading = new Set<HTMLElement>();
  let pinned: HTMLElement | null = null;
  let raf = 0;
  let nextMoveAt = 0;
  let pendingMove: PointerEvent | null = null;
  let moveTimer = 0;

  const visiblePreference = view.matchMedia?.(
    '(prefers-reduced-motion: reduce), (prefers-contrast: more), (forced-colors: active)',
  );

  const clearElement = (el: HTMLElement): void => {
    const entry = state.get(el);
    if (entry?.idleTimer !== null && entry?.idleTimer !== undefined) {
      clearTimeout(entry.idleTimer);
      entry.idleTimer = null;
    }
    fading.delete(el);
    state.delete(el);
    el.style.removeProperty('--_scrollbar-activity');
  };

  const cancelMove = (): void => {
    if (moveTimer) {
      view.clearTimeout(moveTimer);
      moveTimer = 0;
    }
    pendingMove = null;
  };

  const clearAll = (): void => {
    cancelMove();
    if (raf) {
      view.cancelAnimationFrame(raf);
      raf = 0;
    }
    for (const el of state.keys()) {
      clearElement(el);
    }
    fading.clear();
    pinned = null;
  };

  const tick = (now: number): void => {
    raf = 0;
    if (visiblePreference?.matches) {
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
        el.style.setProperty('--_scrollbar-activity', nextOp.toFixed(3));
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
      if (
        !el.isConnected ||
        el === pinned ||
        visiblePreference?.matches ||
        !isManagedScroller(el)
      ) {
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
    if (visiblePreference?.matches) {
      return;
    }
    let entry = state.get(el);
    if (!entry) {
      entry = { op: 0, fadeStart: 0, idleTimer: null };
      state.set(el, entry);
    }
    fading.delete(el);
    if (entry.op !== 1) {
      entry.op = 1;
      el.style.setProperty('--_scrollbar-activity', '1');
    }
    scheduleFade(el, entry);
  };

  const onScroll = (event: Event): void => {
    const target = event.target === doc ? doc.scrollingElement : event.target;
    if (target instanceof view.HTMLElement && isManagedScroller(target)) {
      poke(target);
    }
  };

  const findEdgeScrollers = (target: EventTarget | null, x: number, y: number): HTMLElement[] => {
    const matched: HTMLElement[] = [];
    let node: Element | null = target instanceof view.Element ? target : null;
    while (node) {
      if (
        node instanceof view.HTMLElement &&
        isManagedScroller(node) &&
        isNearScrollEdge(node, x, y)
      ) {
        matched.push(node);
      }
      node = node.parentElement;
    }
    return matched;
  };

  const checkMove = (): void => {
    moveTimer = 0;
    const event = pendingMove;
    pendingMove = null;
    if (
      visiblePreference?.matches ||
      !(event?.target instanceof view.Element) ||
      event.target.ownerDocument !== doc ||
      !event.target.isConnected
    ) {
      return;
    }
    nextMoveAt = view.performance.now() + MOVE_GATE_MS;
    for (const scroller of findEdgeScrollers(event.target, event.clientX, event.clientY)) {
      poke(scroller);
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || pinned || visiblePreference?.matches) {
      return;
    }
    pendingMove = event;
    if (moveTimer) {
      return;
    }
    const delay = nextMoveAt - view.performance.now();
    if (delay > 0) {
      moveTimer = view.setTimeout(checkMove, delay);
    } else {
      checkMove();
    }
  };

  const onPointerDown = (event: PointerEvent): void => {
    cancelMove();
    if (event.pointerType === 'touch' || visiblePreference?.matches) {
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
    cancelMove();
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
    if (visiblePreference?.matches) {
      clearAll();
    }
  };

  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  doc.addEventListener('pointermove', onPointerMove, { passive: true });
  doc.addEventListener('pointerdown', onPointerDown, { passive: true });
  view.addEventListener('pointerup', releasePinned, { passive: true });
  view.addEventListener('pointercancel', releasePinned, { passive: true });
  view.addEventListener('blur', releasePinned, { passive: true });
  visiblePreference?.addEventListener('change', onPreferenceChange);

  return () => {
    doc.removeEventListener('scroll', onScroll, { capture: true });
    doc.removeEventListener('pointermove', onPointerMove);
    doc.removeEventListener('pointerdown', onPointerDown);
    view.removeEventListener('pointerup', releasePinned);
    view.removeEventListener('pointercancel', releasePinned);
    view.removeEventListener('blur', releasePinned);
    visiblePreference?.removeEventListener('change', onPreferenceChange);
    clearAll();
  };
}

interface DocumentScope {
  readonly previous: string | null;
  'auto-hide': number;
  always: number;
}

const documentScopes = new WeakMap<Document, DocumentScope>();

/** Multiple React roots can share a page. An opt-in stays active until its last root leaves. */
function registerRootMode(doc: Document, behavior: ScrollbarBehavior): () => void {
  const root = doc.documentElement;
  const attribute = 'data-unica-scrollbars';
  const scope = documentScopes.get(doc) ?? {
    previous: root.getAttribute(attribute),
    'auto-hide': 0,
    always: 0,
  };
  documentScopes.set(doc, scope);
  scope[behavior] += 1;
  root.setAttribute(attribute, scope['auto-hide'] ? 'auto-hide' : 'always');

  return () => {
    scope[behavior] -= 1;
    if (scope['auto-hide'] || scope.always) {
      root.setAttribute(attribute, scope['auto-hide'] ? 'auto-hide' : 'always');
    } else {
      documentScopes.delete(doc);
      if (scope.previous === null) {
        root.removeAttribute(attribute);
      } else {
        root.setAttribute(attribute, scope.previous);
      }
    }
  };
}

/** A nested provider enables the shared controller while its DOM boundary owns the mode. */
export function useAutoHideScrollbars(
  behavior: ScrollbarBehavior | undefined,
  documentRoot: boolean,
): void {
  useEffect(() => {
    if (documentRoot && behavior !== undefined && typeof document !== 'undefined') {
      return registerRootMode(document, behavior);
    }
  }, [behavior, documentRoot]);

  useEffect(() => {
    if (behavior !== 'auto-hide' || typeof document === 'undefined') {
      return;
    }
    const doc = document;
    const controller = controllers.get(doc) ?? { count: 0, dispose: createDocumentController(doc) };
    controllers.set(doc, controller);
    controller.count += 1;

    return () => {
      controller.count -= 1;
      if (controller.count === 0) {
        controller.dispose();
        controllers.delete(doc);
      }
    };
  }, [behavior]);
}
