import { addListenerSafe, getLiveView, removeListenerSafe } from '../../core/dom.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

const SCROLL_LIFT_DISTANCE = 28;

export type FloatingHeaderHeightProperty =
  '--_shell-floating-header-height' | '--_shell-aside-header-height';

function formatLift(scrollTop: number): string {
  if (scrollTop <= 0) {
    return '0';
  }
  if (scrollTop >= SCROLL_LIFT_DISTANCE) {
    return '1';
  }
  return (scrollTop / SCROLL_LIFT_DISTANCE).toFixed(3);
}

/** Tracks an owning scroll container's scrollTop into a normalized `--_shell-scroll-lift` [0..1]. */
export function useScrollLift({
  enabled,
  source,
  target,
  windowScroll = false,
}: {
  readonly enabled: boolean;
  readonly source: HTMLElement | null;
  readonly target: HTMLElement | null;
  readonly windowScroll?: boolean | undefined;
}): void {
  useIsoLayoutEffect(() => {
    if (!enabled || !target) {
      return;
    }
    const doc = target.ownerDocument;
    const view = getLiveView(doc);
    const wholeScrollSheet = !windowScroll
      ? (source?.closest<HTMLElement>(
          '.unica-app-shell-sheet-surface[data-unica-dialog-whole-scroll]',
        ) ?? null)
      : null;
    const scrollerEl = wholeScrollSheet ?? source;
    const scroller: EventTarget | null = windowScroll ? view : scrollerEl;
    if (!view || !scroller) {
      target.style.setProperty('--_shell-scroll-lift', '0');
      target.removeAttribute('data-unica-app-shell-lifted');
      return () => {
        target.style.removeProperty('--_shell-scroll-lift');
        target.removeAttribute('data-unica-app-shell-lifted');
      };
    }

    let rafId: number | null = null;
    let lastFormatted = '';

    const readScrollTop = (): number => {
      if (windowScroll) {
        const raw = view.scrollY || doc.scrollingElement?.scrollTop || 0;
        const stage = target.closest<HTMLElement>('.unica-app-shell-stage');
        const offset = stage?.offsetTop ?? 0;
        return Math.max(0, raw - offset);
      }
      return scrollerEl?.scrollTop ?? 0;
    };

    const sync = (): void => {
      rafId = null;
      const scrollTop = readScrollTop();
      const formatted = formatLift(scrollTop);
      if (formatted !== lastFormatted) {
        lastFormatted = formatted;
        target.style.setProperty('--_shell-scroll-lift', formatted);
        if (scrollTop > 0) {
          target.setAttribute('data-unica-app-shell-lifted', '');
        } else {
          target.removeAttribute('data-unica-app-shell-lifted');
        }
      }
    };

    const schedule = (): void => {
      if (rafId === null) {
        rafId = view.requestAnimationFrame(sync);
      }
    };

    sync();
    addListenerSafe(scroller, 'scroll', schedule, { passive: true });
    return () => {
      if (rafId !== null) {
        view.cancelAnimationFrame(rafId);
      }
      removeListenerSafe(scroller, 'scroll', schedule);
      target.style.removeProperty('--_shell-scroll-lift');
      target.removeAttribute('data-unica-app-shell-lifted');
    };
  }, [enabled, source, target, windowScroll]);
}

/** Keeps a floating header's measured block size synced into its scroll container offset variable. */
export function useFloatingHeaderHeight({
  enabled,
  header,
  target,
  property,
}: {
  readonly enabled: boolean;
  readonly header: HTMLElement | null;
  readonly target: HTMLElement | null;
  readonly property: FloatingHeaderHeightProperty;
}): void {
  useIsoLayoutEffect(() => {
    if (!enabled || !header || !target) {
      return;
    }
    const view = getLiveView(header.ownerDocument);
    if (!view) {
      return;
    }
    let lastHeight = 0;
    const measure = (): void => {
      const height = Math.round(header.offsetHeight || header.getBoundingClientRect().height);
      if (height > 0 && height !== lastHeight) {
        lastHeight = height;
        target.style.setProperty(property, `${height}px`);
      }
    };
    measure();
    const observer =
      typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(measure) : undefined;
    observer?.observe(header);
    return () => {
      observer?.disconnect();
      target.style.removeProperty(property);
    };
  }, [enabled, header, target, property]);
}
