import { autoUpdate } from '@floating-ui/dom';
import { useRef } from 'react';
import { getComposedParentElement, matchesSafe } from '../../core/dom.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

export interface EditorAnchor {
  readonly editor: HTMLElement | null;
  readonly getAnchor: () => DOMRectReadOnly | null;
  readonly bounds?: HTMLElement | null | undefined;
}

interface EditorPopoverOptions {
  readonly floating: HTMLElement | null;
  readonly anchor: HTMLElement | null;
  readonly getAnchor: () => DOMRectReadOnly | null;
  readonly open: boolean;
  readonly placement: 'above' | 'below';
  readonly align: 'start' | 'center';
  readonly onUnavailable: () => void;
  readonly bounds?: HTMLElement | null | undefined;
}

interface Edges {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

const clippingOverflow = /^(auto|scroll|hidden|clip)$/u;

function cssZoom(node: HTMLElement, box = node.getBoundingClientRect()): number {
  return node.currentCSSZoom || (node.offsetWidth > 0 ? box.width / node.offsetWidth : 1);
}

function intersect(area: Edges, clip: Edges, x = true, y = true): Edges {
  return {
    top: y ? Math.max(area.top, clip.top) : area.top,
    right: x ? Math.min(area.right, clip.right) : area.right,
    bottom: y ? Math.min(area.bottom, clip.bottom) : area.bottom,
    left: x ? Math.max(area.left, clip.left) : area.left,
  };
}

function visibleTarget(
  anchor: HTMLElement,
  target: DOMRectReadOnly,
  viewport: Edges,
  view: Window,
): Edges | null {
  let available = intersect(viewport, anchor.getBoundingClientRect());
  for (
    let node: HTMLElement | null = anchor;
    node;
    node = getComposedParentElement(node) as HTMLElement | null
  ) {
    const style = view.getComputedStyle(node);
    if (style.visibility !== 'visible' || node.hidden || node.inert) {
      return null;
    }
    // Root scrolling is already accounted for by the viewport in client coordinates.
    if (node === anchor.ownerDocument.documentElement) {
      break;
    }
    const x = clippingOverflow.test(style.overflowX);
    const y = clippingOverflow.test(style.overflowY);
    if (x || y) {
      const box = node.getBoundingClientRect();
      const zoom = cssZoom(node, box);
      const left = box.left + zoom * node.clientLeft;
      const top = box.top + zoom * node.clientTop;
      available = intersect(
        available,
        {
          left,
          top,
          right: left + zoom * node.clientWidth,
          bottom: top + zoom * node.clientHeight,
        },
        x,
        y,
      );
    }
    // Top-layer containers clip their contents but escape clipping by document ancestors.
    if (matchesSafe(node, 'dialog:modal, :popover-open')) {
      break;
    }
  }
  if (
    target.height <= 0 ||
    target.bottom <= available.top ||
    target.top >= available.bottom ||
    target.right < available.left ||
    target.left > available.right
  ) {
    return null;
  }
  return intersect(target, available);
}

function setPixels(node: HTMLElement, property: string, value: number): void {
  const next = `${value}px`;
  if (node.style.getPropertyValue(property) !== next) {
    node.style.setProperty(property, next);
  }
}

function hide(floating: HTMLElement): void {
  if (floating.isConnected && floating.matches(':popover-open')) {
    floating.hidePopover();
  }
}

function position({
  floating,
  anchor,
  getAnchor,
  placement,
  align,
  onUnavailable,
  bounds,
}: EditorPopoverOptions): void {
  if (!floating) {
    return;
  }
  const view = anchor?.ownerDocument.defaultView;
  const target = anchor?.isConnected ? getAnchor() : null;
  if (
    !view ||
    !anchor?.isConnected ||
    !floating.isConnected ||
    anchor.ownerDocument !== floating.ownerDocument ||
    !target
  ) {
    hide(floating);
    onUnavailable();
    return;
  }

  const visual = view.visualViewport;
  const top = visual?.offsetTop ?? 0;
  const left = visual?.offsetLeft ?? 0;
  const viewport = {
    top,
    right: left + (visual?.width ?? view.innerWidth),
    bottom: top + (visual?.height ?? view.innerHeight),
    left,
  };
  const frame = bounds ? intersect(viewport, bounds.getBoundingClientRect()) : viewport;
  const visible = visibleTarget(anchor, target, frame, view);
  if (!visible) {
    hide(floating);
    onUnavailable();
    return;
  }

  // The top layer can have a different effective zoom from the editor.
  if (!floating.matches(':popover-open')) {
    floating.showPopover();
  }
  const zoom = cssZoom(floating);
  const padding = 8 * zoom;
  const gap = 6 * zoom;
  const width = frame.right - frame.left - 2 * padding;
  if (width <= 0) {
    hide(floating);
    onUnavailable();
    return;
  }

  const above = visible.top - frame.top - gap - padding;
  const below = frame.bottom - visible.bottom - gap - padding;
  if (Math.max(above, below) <= 0) {
    hide(floating);
    onUnavailable();
    return;
  }

  setPixels(floating, '--_editor-popover-max-width', width / zoom);
  const borderHeight = floating.offsetHeight - floating.clientHeight;
  const naturalHeight = (floating.scrollHeight + borderHeight) * zoom;
  const showAbove =
    placement === 'above'
      ? above >= naturalHeight || above >= below
      : below < naturalHeight && above > below;
  setPixels(floating, '--_editor-popover-max-height', (showAbove ? above : below) / zoom);

  const box = floating.getBoundingClientRect();
  const rtl = view.getComputedStyle(anchor).direction === 'rtl';
  const x =
    align === 'center'
      ? (visible.left + visible.right - box.width) / 2
      : rtl
        ? visible.right - box.width
        : visible.left;
  const safeX = Math.max(frame.left + padding, Math.min(x, frame.right - padding - box.width));
  const y = showAbove ? visible.top - gap - box.height : visible.bottom + gap;
  setPixels(floating, 'left', safeX / zoom);
  setPixels(floating, 'top', y / zoom);
}

/** Position a manual popover at a live selection or caret in the editor viewport. */
function useEditorPopover(options: EditorPopoverOptions): void {
  const { floating, anchor, open, bounds } = options;
  const latest = useRef(options);

  useIsoLayoutEffect(() => {
    latest.current = options;
    if (!floating?.showPopover) {
      return;
    }
    if (options.open) {
      position(options);
    } else if (options.floating) {
      hide(options.floating);
    }
  });

  useIsoLayoutEffect(() => {
    const doc = anchor?.ownerDocument;
    const view = doc?.defaultView;
    if (!doc || !view?.ResizeObserver || !anchor || !floating?.showPopover || !open) {
      return;
    }

    let pending = 0;
    function schedule(): void {
      if (!view || pending) {
        return;
      }
      pending = view.requestAnimationFrame(() => {
        pending = 0;
        position(latest.current);
      });
    }

    // Track layout shifts even when the editor itself keeps the same size.
    const stop = autoUpdate(anchor, floating, schedule, { elementResize: false });
    const observer = new view.ResizeObserver(schedule);
    for (let node: Element | null = anchor; node; node = getComposedParentElement(node)) {
      observer.observe(node);
      if (matchesSafe(node, 'dialog:modal, :popover-open')) {
        break;
      }
    }
    observer.observe(floating);
    if (bounds) {
      observer.observe(bounds);
    }
    doc.addEventListener('selectionchange', schedule);
    anchor.addEventListener('scroll', schedule);
    doc.addEventListener('scroll', schedule, true);
    view.visualViewport?.addEventListener('resize', schedule);
    view.visualViewport?.addEventListener('scroll', schedule);

    return () => {
      stop();
      observer.disconnect();
      doc.removeEventListener('selectionchange', schedule);
      anchor.removeEventListener('scroll', schedule);
      doc.removeEventListener('scroll', schedule, true);
      view.visualViewport?.removeEventListener('resize', schedule);
      view.visualViewport?.removeEventListener('scroll', schedule);
      view.cancelAnimationFrame(pending);
    };
  }, [anchor, bounds, floating, open]);
}

export function useEditorAnchor(
  panel: HTMLElement | null,
  anchor: EditorAnchor | undefined,
  open: boolean,
  toolbar: boolean,
  onUnavailable: () => void,
): void {
  useEditorPopover({
    floating: panel,
    anchor: anchor?.editor ?? null,
    getAnchor: anchor?.getAnchor ?? (() => null),
    bounds: anchor?.bounds,
    open: !!anchor && open,
    placement: toolbar ? 'above' : 'below',
    align: toolbar ? 'center' : 'start',
    onUnavailable,
  });
}
