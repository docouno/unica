import { autoUpdate } from '@floating-ui/dom';
import { useRef } from 'react';
import { clipToAncestors, clippingAncestors, type Bounds } from '../../core/clipping.js';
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

function cssZoom(node: HTMLElement, box = node.getBoundingClientRect()): number {
  return node.currentCSSZoom || (node.offsetWidth > 0 ? box.width / node.offsetWidth : 1);
}

function intersect(area: Bounds, clip: Bounds): Bounds {
  return {
    top: Math.max(area.top, clip.top),
    right: Math.min(area.right, clip.right),
    bottom: Math.min(area.bottom, clip.bottom),
    left: Math.max(area.left, clip.left),
  };
}

function visibleTarget(
  anchor: HTMLElement,
  target: DOMRectReadOnly,
  viewport: Bounds,
): Bounds | null {
  const doc = anchor.ownerDocument;
  const clips = clippingAncestors(anchor, doc.documentElement, doc, 'content');
  if (!clips) {
    return null;
  }
  const available = clipToAncestors(intersect(viewport, anchor.getBoundingClientRect()), clips);
  const visible = intersect(target, available);
  // A caret can have zero width. The scrollport containing it cannot.
  if (
    available.right <= available.left ||
    visible.bottom <= visible.top ||
    visible.right < visible.left ||
    (target.width > 0 && visible.right === visible.left)
  ) {
    return null;
  }
  return visible;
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
    matchesSafe(anchor, ':disabled') ||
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
  const visible = visibleTarget(anchor, target, frame);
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
  const space = Math.max(above, below);
  if (space <= 0) {
    hide(floating);
    onUnavailable();
    return;
  }

  setPixels(floating, '--_editor-popover-max-width', width / zoom);
  // The preferred side wins only if it fits. Measure the inner scrollport
  // with the larger side's limit so a previous, smaller cap cannot bias it.
  setPixels(floating, '--_editor-popover-max-height', space / zoom);
  const borderHeight = floating.offsetHeight - floating.clientHeight;
  const naturalHeight = (floating.scrollHeight + borderHeight) * zoom;
  const showAbove =
    placement === 'above'
      ? above >= naturalHeight || above >= below
      : below < naturalHeight && above > below;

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
    // A hidden or inert editor can keep the same bounds. Observe its path,
    // never the editable subtree or the position writes on the floating panel.
    const visibility = new view.MutationObserver(schedule);
    const attributeFilter = [
      'class',
      'style',
      'hidden',
      'inert',
      'disabled',
      'dir',
      'open',
      'popover',
    ];
    const events = new view.AbortController();
    function finishEffect(event: Event): void {
      if (event.target === event.currentTarget) {
        schedule();
      }
    }

    for (let node: Element | null = anchor; node; node = getComposedParentElement(node)) {
      observer.observe(node);
      visibility.observe(node, { attributeFilter });
      node.addEventListener('transitionend', finishEffect, { signal: events.signal });
      node.addEventListener('animationend', finishEffect, { signal: events.signal });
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
      visibility.disconnect();
      events.abort();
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
