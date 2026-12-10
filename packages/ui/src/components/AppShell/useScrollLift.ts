import { addListenerSafe, getLiveView, removeListenerSafe } from '../../core/dom.js';
import { createFrameJob } from '../../core/frame-scheduler.js';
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
    const scroller: EventTarget | null = windowScroll ? view : source;
    if (!view || !scroller) {
      target.style.setProperty('--_shell-scroll-lift', '0');
      target.removeAttribute('data-unica-app-shell-lifted');
      return () => {
        target.style.removeProperty('--_shell-scroll-lift');
        target.removeAttribute('data-unica-app-shell-lifted');
      };
    }

    const stage = windowScroll ? target.closest<HTMLElement>('.unica-app-shell-stage') : null;
    let lastFormatted = '';
    const measure = (): (() => void) | undefined => {
      // A stage can start below a banner or another positioned container.
      const scrollTop = stage ? -stage.getBoundingClientRect().top : (source?.scrollTop ?? 0);
      const formatted = formatLift(scrollTop);
      if (formatted === lastFormatted) {
        return;
      }
      return () => {
        lastFormatted = formatted;
        target.style.setProperty('--_shell-scroll-lift', formatted);
        target.toggleAttribute('data-unica-app-shell-lifted', scrollTop > 0);
      };
    };
    const job = createFrameJob(doc, { measure });
    measure()?.();
    addListenerSafe(scroller, 'scroll', job.schedule, { passive: true });
    if (windowScroll) {
      addListenerSafe(view, 'resize', job.schedule);
    }
    return () => {
      removeListenerSafe(scroller, 'scroll', job.schedule);
      if (windowScroll) {
        removeListenerSafe(view, 'resize', job.schedule);
      }
      job.dispose();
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
