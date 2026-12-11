import { useState } from 'react';
import { getLiveView } from '../../core/dom.js';
import { createFrameJob } from '../../core/frame-scheduler.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

/** The sheet stays within the inline intersection of its own shell and visual viewport. */
export function useSheetGeometry(
  root: HTMLElement | null,
  dialog: HTMLDialogElement | null,
  surface: HTMLDivElement | null,
  open: boolean,
): boolean {
  const [wholeScroll, setWholeScroll] = useState(false);
  useIsoLayoutEffect(() => {
    if (!open || !root || !dialog || !surface) {
      return;
    }
    const view = getLiveView(root.ownerDocument);
    if (!view) {
      return;
    }
    const viewport = view.visualViewport;
    const measure = (): void => {
      const layoutWidth = root.ownerDocument.documentElement.clientWidth || view.innerWidth;
      const frame = root.getBoundingClientRect();
      const viewportLeft = Math.max(0, viewport?.offsetLeft ?? 0);
      const viewportRight = viewportLeft + (viewport?.width || layoutWidth);
      const left = Math.max(viewportLeft, frame.left);
      const right = Math.min(viewportRight, frame.right);
      const fits = right - left >= Math.min(240, viewportRight - viewportLeft);
      const start = fits ? left : viewportLeft;
      const end = fits ? right : viewportRight;
      dialog.style.setProperty('--_dialog-viewport-left', `${start}px`);
      dialog.style.setProperty('--_dialog-viewport-right', `${Math.max(0, layoutWidth - end)}px`);
      dialog.style.setProperty('--_dialog-viewport-width', `${end - start}px`);
      dialog.style.setProperty(
        '--_dialog-viewport-height',
        `${viewport?.height || view.innerHeight}px`,
      );
      dialog.style.setProperty(
        '--_dialog-viewport-top',
        `${Math.max(0, viewport?.offsetTop ?? 0)}px`,
      );
      const chrome = surface.querySelectorAll<HTMLElement>(
        '.unica-app-shell-sheet-header, .unica-app-shell-sheet-rail, .unica-app-shell-aside-header, .unica-app-shell-aside-footer',
      );
      const mergedHeader = surface.querySelector(
        '.unica-app-shell-aside-header[data-unica-app-shell-aside-sheet-header]',
      );
      const mergedAside = mergedHeader?.parentElement;
      const style = view.getComputedStyle(surface);
      const chromeHeight =
        [...chrome].reduce(
          (sum, node) =>
            !mergedAside || node === mergedHeader || node.parentElement === mergedAside
              ? sum + node.offsetHeight
              : sum,
          0,
        ) +
        (parseFloat(style.paddingBlockStart) || 0) +
        (parseFloat(style.paddingBlockEnd) || 0);
      setWholeScroll(surface.clientHeight - chromeHeight < 96);
    };
    const job = createFrameJob(root.ownerDocument, { measure });
    const observer =
      typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(job.schedule) : undefined;
    const observe = (): void => {
      if (observer) {
        observer.disconnect();
        for (const node of [
          root,
          surface,
          ...surface.querySelectorAll(
            '.unica-app-shell-sheet-header, .unica-app-shell-sheet-rail, .unica-app-shell-aside-header, .unica-app-shell-aside-footer',
          ),
        ]) {
          observer.observe(node);
        }
      }
      job.schedule();
    };
    const changes = new view.MutationObserver(observe);
    changes.observe(surface, { childList: true, subtree: true });
    observe();
    measure();
    view.addEventListener('scroll', job.schedule, true);
    view.addEventListener('resize', job.schedule);
    viewport?.addEventListener('scroll', job.schedule);
    viewport?.addEventListener('resize', job.schedule);
    return () => {
      observer?.disconnect();
      changes.disconnect();
      job.dispose();
      view.removeEventListener('scroll', job.schedule, true);
      view.removeEventListener('resize', job.schedule);
      viewport?.removeEventListener('scroll', job.schedule);
      viewport?.removeEventListener('resize', job.schedule);
    };
  }, [root, dialog, surface, open]);
  return open && wholeScroll;
}
