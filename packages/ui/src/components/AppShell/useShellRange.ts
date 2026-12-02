import { useState } from 'react';
import { getLiveView, matchesSafe, overlayOriginPath } from '../../core/dom.js';
import { resolveOverlayRuntime } from '../../core/overlay-protocol.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import type { ShellRange } from './context.js';
import type { AppShellPanel } from './types.js';

function rangeFor(width: number): ShellRange {
  if (width >= 1100) {
    return 'wide';
  }
  if (width >= 800) {
    return 'intermediate';
  }
  return width >= 540 ? 'compact' : 'small';
}

/** A panel may contain a native dialog or render one through an application's portal. */
function activePanelDialog(
  root: HTMLElement,
  owners: WeakMap<Element, AppShellPanel>,
): HTMLDialogElement | undefined {
  const doc = root.ownerDocument;
  const runtime = resolveOverlayRuntime(doc);
  const tree = root.getRootNode() as Document | ShadowRoot;
  const modals = Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog:modal'));
  if (tree !== doc) {
    modals.push(...tree.querySelectorAll<HTMLDialogElement>('dialog:modal'));
  }
  // Include a registered dialog inside a shadow root outside the shell's own tree.
  const top = runtime?.resolveModal(true);
  if (top && !modals.includes(top)) {
    modals.push(top);
  }
  return modals.find((modal) => {
    if (
      modal.contains(root) ||
      (modal.hasAttribute('data-unica-app-shell-sheet') &&
        modal.closest('.unica-app-shell') === root)
    ) {
      return false;
    }
    if (owners.has(modal)) {
      return true;
    }
    const side =
      modal.parentElement?.closest('[data-unica-app-shell-side]') ??
      overlayOriginPath(modal).find((el) =>
        matchesSafe(el, '[data-unica-app-shell-side], [data-unica-app-shell-sheet]'),
      );
    return side?.closest('.unica-app-shell') === root;
  });
}

/** Observe only the blocking dialog and the edges that keep it attached to this document. */
function afterDismissal(modal: HTMLDialogElement, apply: () => void): () => void {
  const view = getLiveView(modal.ownerDocument)!;
  function check(): void {
    if (!modal.isConnected || !modal.matches(':modal')) {
      apply();
    }
  }
  const observer = new view.MutationObserver(check);
  observer.observe(modal, { attributes: true, attributeFilter: ['open'] });
  for (
    let node: Node | null = modal.parentNode;
    node;
    node = node.parentNode ?? (node instanceof view.ShadowRoot ? node.host : null)
  ) {
    observer.observe(node, { childList: true });
  }
  modal.addEventListener('close', check);
  return () => {
    observer.disconnect();
    modal.removeEventListener('close', check);
  };
}

export function useShellRange(
  root: HTMLDivElement | null,
  owners: WeakMap<Element, AppShellPanel>,
): ShellRange | null {
  const [range, setRange] = useState<ShellRange | null>(null);
  useIsoLayoutEffect(() => {
    if (!root) {
      return;
    }
    const view = getLiveView(root.ownerDocument);
    if (!view) {
      return;
    }
    let desired: ShellRange | null = null;
    let applied: ShellRange | null = null;
    let pending: HTMLDialogElement | undefined;
    let stop: (() => void) | undefined;
    function apply(): void {
      if (!root || !desired) {
        return;
      }
      const blocker = desired !== applied ? activePanelDialog(root, owners) : undefined;
      if (pending !== blocker) {
        stop?.();
        pending = blocker;
        stop = blocker ? afterDismissal(blocker, apply) : undefined;
      }
      if (!blocker && desired !== applied) {
        applied = desired;
        setRange(desired);
      }
    }
    const measure = (width: number): void => {
      if (width > 0 && desired !== rangeFor(width)) {
        desired = rangeFor(width);
        apply();
      }
    };
    let resize: ResizeObserver | undefined;
    if (typeof view.ResizeObserver === 'function') {
      // clientWidth rounds 1099.75 to the docking breakpoint; a transformed rect can be scaled.
      // The first observation supplies the same fractional content box as CSS container queries.
      resize = new view.ResizeObserver(([entry]) => {
        if (entry) {
          measure(entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width);
        }
      });
      resize.observe(root);
    } else {
      const style = view.getComputedStyle(root);
      measure(
        root.clientWidth -
          (parseFloat(style.paddingInlineStart) || 0) -
          (parseFloat(style.paddingInlineEnd) || 0),
      );
    }
    return () => {
      resize?.disconnect();
      stop?.();
    };
  }, [root, owners]);
  return range;
}
