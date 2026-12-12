import { useState } from 'react';
import { getLiveView } from '../../core/dom.js';
import { createFrameJob } from '../../core/frame-scheduler.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

/** Share the available-height rule between bounded docks and modal sheets. */
export function usePanelGeometry(
  root: HTMLElement | null,
  dialog: HTMLDialogElement | null,
  surface: HTMLDivElement | null,
): boolean {
  const [wholeScroll, setWholeScroll] = useState(false);
  useIsoLayoutEffect(() => {
    if (!root || !surface) {
      return;
    }
    const view = getLiveView(root.ownerDocument);
    if (!view) {
      return;
    }
    const viewport = dialog ? view.visualViewport : null;
    const sectionChrome =
      ':scope > .unica-app-shell-aside-header, :scope > .unica-app-shell-aside-footer';
    let sheetChrome: HTMLElement[] = [];
    let sections: { root: HTMLElement; chrome: HTMLElement[] }[] = [];
    const measure = (): void => {
      if (dialog) {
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
      }
      const style = view.getComputedStyle(surface);
      const available =
        surface.clientHeight -
        (parseFloat(style.paddingBlockStart) || 0) -
        (parseFloat(style.paddingBlockEnd) || 0) -
        sheetChrome.reduce((sum, node) => sum + node.offsetHeight, 0);
      // A section needs room for its own header and footer. Body height changes
      // when the panel takes over scrolling, so keep it out of the threshold.
      let count = 0;
      let tallest = 0;
      for (const section of sections) {
        if (section.root.getClientRects().length) {
          count++;
          tallest = Math.max(
            tallest,
            section.chrome.reduce((sum, node) => sum + node.offsetHeight, 0),
          );
        }
      }
      setWholeScroll(Boolean(dialog || count > 1) && available / Math.max(1, count) - tallest < 96);
    };
    const job = createFrameJob(root.ownerDocument, { measure });
    const observer =
      typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(job.schedule) : undefined;
    const observe = (): void => {
      sheetChrome = Array.from(
        surface.querySelectorAll<HTMLElement>(
          ':scope > .unica-app-shell-sheet-header, :scope > .unica-app-shell-sheet-rail',
        ),
      );
      sections = Array.from(surface.querySelectorAll<HTMLElement>('.unica-app-shell-aside'))
        .filter(
          (node) =>
            !surface.contains(node.parentElement?.closest('.unica-app-shell-aside') ?? null),
        )
        .map((node) => ({
          root: node,
          chrome: Array.from(node.querySelectorAll<HTMLElement>(sectionChrome)),
        }));
      observer?.disconnect();
      if (!dialog && sections.length < 2) {
        setWholeScroll(false);
        return;
      }
      for (const node of [root, surface, ...sheetChrome]) {
        observer?.observe(node);
      }
      for (const section of sections) {
        observer?.observe(section.root);
        for (const node of section.chrome) {
          observer?.observe(node);
        }
      }
      job.schedule();
    };
    // Edits inside a section do not change the set of measured boxes.
    const changes = new view.MutationObserver((records) => {
      if (
        records.some(
          ({ target }) =>
            !(target instanceof view.Element) ||
            !surface.contains(
              target.closest(
                '.unica-app-shell-aside-body, .unica-app-shell-aside-header, .unica-app-shell-aside-footer',
              ),
            ),
        )
      ) {
        observe();
      }
    });
    changes.observe(surface, { childList: true, subtree: true });
    observe();
    if (dialog || sections.length >= 2) {
      measure();
    }
    if (dialog) {
      view.addEventListener('scroll', job.schedule, true);
      view.addEventListener('resize', job.schedule);
    }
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
  }, [root, dialog, surface]);
  return surface !== null && wholeScroll;
}
