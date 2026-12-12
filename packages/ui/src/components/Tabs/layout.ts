import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
  getComputedStyleSafe,
  getDefaultView,
  getDocumentFonts,
  matchesSafe,
} from '../../core/dom.js';
import { createFrameJob } from '../../core/frame-scheduler.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { breakpointValue, breakpoints } from '../Layout/responsive.js';
import type { LayoutStyle, Responsive } from '../Layout/responsive.js';
import type { TabItem } from './collection.js';
import type { TabsDistribution, TabsOrientation } from './types.js';

const distributions = {
  content: {
    columns: 'max-content',
    width: 'max-content',
    padding: 'var(--_tabs-padding)',
    triggerMax: 'var(--_tabs-content-max)',
  },
  equal: {
    columns: 'minmax(var(--_tabs-equal-min), 1fr)',
    width: 'min-content',
    padding: 'var(--_tabs-equal-padding)',
    triggerMax: 'none',
  },
} as const;

export function distributionStyle(
  distribution: Responsive<TabsDistribution> | undefined,
): LayoutStyle {
  let current: TabsDistribution = 'content';
  let hasContent = false;
  const style: LayoutStyle = {};
  for (const breakpoint of breakpoints) {
    current = breakpointValue(distribution, breakpoint) ?? current;
    hasContent ||= current === 'content';
    const { columns, width, padding, triggerMax } = distributions[current];
    style[`--_tabs-${breakpoint}-columns` as const] = columns;
    style[`--_tabs-${breakpoint}-width` as const] = width;
    style[`--_tabs-${breakpoint}-padding` as const] = padding;
    style[`--_tabs-${breakpoint}-trigger-max` as const] = triggerMax;
  }
  const intrinsic = distributions[hasContent ? 'content' : 'equal'];
  style['--_tabs-measure-columns'] = intrinsic.columns;
  style['--_tabs-measure-width'] = intrinsic.width;
  return style;
}

const scrollTolerance = 1;
const revealClearance = 5;
const browseContext = 24;
const intrinsicWidthProperty = '--_tabs-intrinsic-width';
const measuredAttribute = 'data-unica-tabs-measured';
const measuringAttribute = 'data-unica-tabs-measuring';
const overflowAttribute = 'data-unica-tabs-overflow';
const countClippedAttribute = 'data-unica-tabs-count-clipped';
const countSelector = '.unica-tabs-count';
const labelSelector = '.unica-tabs-label';
const emptyItems: readonly TabItem[] = [];
const initialLayout: Layout = { start: false, end: false, rtl: false, hints: new Set() };

interface Layout {
  readonly start: boolean;
  readonly end: boolean;
  readonly rtl: boolean;
  readonly hints: ReadonlySet<string>;
}

interface Viewport {
  readonly left: number;
  readonly right: number;
  readonly scale: number;
  readonly start: boolean;
  readonly end: boolean;
  readonly rtl: boolean;
  readonly inset: number;
}

function viewportGeometry(list: HTMLDivElement, horizontal: boolean, keyboardWidth = 0): Viewport {
  const bounds = list.getBoundingClientRect();
  // Client rects include CSS zoom. Native scroll offsets and scroll padding use local CSS pixels.
  const scale = bounds.width > 0 && list.offsetWidth > 0 ? bounds.width / list.offsetWidth : 1;
  const css = getComputedStyleSafe(list);
  const rtl = css?.direction === 'rtl';
  const range = horizontal ? list.scrollWidth - list.clientWidth : 0;
  const offset = rtl ? -list.scrollLeft : list.scrollLeft;
  // A fractional final step can round to the closest physical pixel.
  const tolerance = Math.max(scrollTolerance, 1 / scale);
  const canScrollBack = range > tolerance && offset > tolerance;
  const canScrollForward = range > tolerance && range - offset > tolerance;
  const inset = Number.parseFloat(css?.scrollPaddingInlineStart ?? '') || revealClearance;
  const mask = (inset - revealClearance) * scale;
  const width = list.clientWidth * scale;
  const maskedWidth = width - (Number(canScrollBack) + Number(canScrollForward)) * mask;
  // Equal cells retain their minimum width. The focus ring gets the full
  // scroll viewport when the keyboard target cannot fit between the chevrons.
  const needsFullViewport =
    keyboardWidth > 0 && keyboardWidth + 2 * revealClearance * scale > maskedWidth;
  const start = canScrollBack && !needsFullViewport;
  const end = canScrollForward && !needsFullViewport;
  const left = bounds.left + list.clientLeft * scale;
  return {
    scale,
    start,
    end,
    rtl,
    inset,
    left: left + ((rtl ? end : start) ? mask : 0),
    right: left + width - ((rtl ? start : end) ? mask : 0),
  };
}

function canScroll(list: HTMLDivElement): boolean {
  const width = list.clientWidth;
  return width > 0 && list.scrollWidth - width > scrollTolerance;
}

function revealTab(list: HTMLDivElement, tab: HTMLButtonElement): void {
  if (!canScroll(list)) {
    return;
  }
  const target = tab.getBoundingClientRect();
  const keyboardWidth = matchesSafe(tab, ':focus-visible') ? target.width : 0;
  const { left, right, scale, rtl } = viewportGeometry(list, true, keyboardWidth);
  const clearance = revealClearance * scale;
  const start = left + clearance;
  const end = right - clearance;
  const delta =
    target.width > end - start
      ? rtl
        ? target.right - end
        : target.left - start
      : target.left < start
        ? target.left - start
        : Math.max(0, target.right - end);
  // An instant scroll with zero delta also interrupts an in-flight chevron step.
  list.scrollTo({ left: list.scrollLeft + delta / scale, behavior: 'instant' });
}

function updateIntrinsicWidth(list: HTMLDivElement): void {
  const frame = list.parentElement;
  const strip = list.firstElementChild;
  if (!frame || !strip) {
    return;
  }
  if (!list.getClientRects().length) {
    // Content may have changed while hidden. Measure again when the list returns.
    frame.removeAttribute(measuredAttribute);
    return;
  }
  // Give the contained frame a stable intrinsic contribution. Measure responsive
  // strips that can switch to content independently of their active breakpoint.
  strip.setAttribute(measuringAttribute, '');
  const width = getComputedStyleSafe(strip)?.inlineSize;
  strip.removeAttribute(measuringAttribute);
  if (width?.endsWith('px') && frame.style.getPropertyValue(intrinsicWidthProperty) !== width) {
    frame.style.setProperty(intrinsicWidthProperty, width);
  }
  frame.toggleAttribute(measuredAttribute, !!width?.endsWith('px'));
}

function updateOverflow(list: HTMLDivElement, measureWidth: boolean): void {
  // Measuring the natural width can temporarily collapse an overflowing equal strip.
  const position = list.scrollLeft;
  if (measureWidth) {
    updateIntrinsicWidth(list);
  }
  list.removeAttribute(overflowAttribute);
  const frame = list.parentElement;
  const needed = list.scrollWidth;
  const intrinsic = Number.parseFloat(frame?.style.getPropertyValue(intrinsicWidthProperty) ?? '');
  // The intrinsic length can round down slightly when applied. Compare whole
  // CSS pixels without rounding up across an integer container breakpoint.
  if (
    frame &&
    needed > intrinsic + scrollTolerance &&
    Math.floor(Number.parseFloat(getComputedStyleSafe(list)?.inlineSize ?? '')) ===
      Math.floor(intrinsic)
  ) {
    frame.style.setProperty(intrinsicWidthProperty, `${needed}px`);
  }
  const overflows = canScroll(list);
  list.toggleAttribute(overflowAttribute, overflows);
  if (overflows && position !== list.scrollLeft) {
    list.scrollLeft = position;
  }
}

function measureItems(
  list: HTMLDivElement,
  items: readonly TabItem[],
  horizontal: boolean,
  keyboardWidth: number,
): Layout {
  const { left, right, scale, start, end, rtl } = viewportGeometry(list, horizontal, keyboardWidth);
  const hints = new Set<string>();
  const tolerance = 0.5 * scale;

  for (const { node, key, navigable } of items) {
    const count = node.querySelector(countSelector);
    if (count) {
      const bounds = count.getBoundingClientRect();
      count.toggleAttribute(
        countClippedAttribute,
        horizontal && (bounds.left < left - tolerance || bounds.right > right + tolerance),
      );
    }
    if (!navigable || !list.clientWidth) {
      continue;
    }
    const anchor = node.getBoundingClientRect();
    if (!anchor.width || (horizontal && (anchor.right <= left || anchor.left >= right))) {
      continue;
    }
    const label = node.querySelector<HTMLElement>(labelSelector);
    if (!label || label.scrollWidth > label.clientWidth) {
      hints.add(key);
    }
  }
  return { start, end, rtl, hints };
}

function readingArea(list: HTMLDivElement): string {
  const css = getComputedStyleSafe(list);
  const strip = list.firstElementChild;
  const font = strip && getComputedStyleSafe(strip);
  return [
    css?.direction,
    css?.scrollPaddingInlineStart,
    list.parentElement?.dataset.unicaTabsSize,
    list.parentElement?.hasAttribute('data-unica-tabs-flush'),
    font?.getPropertyValue('--_tabs-padding'),
    font?.getPropertyValue('--_tabs-icon'),
    font?.getPropertyValue('--_tabs-gap'),
    font?.columnGap,
    font?.fontFamily,
    font?.fontWeight,
    font?.getPropertyValue('--text-size-caption-m'),
    font?.fontSize,
    font?.letterSpacing,
  ].join(':');
}

interface TabsLayout extends Layout {
  readonly metricsChanged: () => boolean;
  readonly sync: () => void;
  readonly update: () => void;
  readonly reveal: (node: HTMLButtonElement) => void;
  readonly markBrowsing: () => void;
  readonly browse: (edge: 'start' | 'end') => void;
}

export function useTabsLayout(
  listRef: RefObject<HTMLDivElement | null>,
  committedItems: readonly TabItem[] | null,
  selected: string | null,
  orientation: TabsOrientation,
): TabsLayout {
  const items = committedItems ?? emptyItems;
  const horizontal = orientation === 'horizontal';
  // The compositor may have scrolled before the wheel handler runs. Compare with
  // the last rendered position so a stationary gesture leaves keyboard focus in charge.
  const scroll = useRef<{
    offset: number;
    range: number;
    mode: 'idle' | 'pending' | 'manual';
  }>({ offset: 0, range: 0, mode: 'idle' });
  const [layout, setLayout] = useState(initialLayout);

  const readScroll = useCallback((list: HTMLDivElement): void => {
    const offset = list.scrollLeft;
    const range = list.scrollWidth - list.clientWidth;
    const previous = scroll.current;
    if (previous.mode === 'pending') {
      // Resizing can clamp the offset before the browser delivers its scroll event.
      if (range !== previous.range) {
        previous.mode = 'idle';
      } else if (offset !== previous.offset) {
        previous.mode = 'manual';
      }
    }
    previous.offset = offset;
    previous.range = range;
  }, []);

  const update = useCallback((): void => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    readScroll(list);
    const keyboardTarget =
      scroll.current.mode === 'manual'
        ? undefined
        : items.find(({ node }) => matchesSafe(node, ':focus-visible'))?.node;
    const next = measureItems(
      list,
      items,
      horizontal,
      keyboardTarget?.getBoundingClientRect().width ?? 0,
    );
    setLayout((current) =>
      current.start === next.start &&
      current.end === next.end &&
      current.rtl === next.rtl &&
      current.hints.size === next.hints.size &&
      [...next.hints].every((key) => current.hints.has(key))
        ? current
        : next,
    );
  }, [horizontal, items, listRef, readScroll]);

  const syncViewport = useCallback(
    (measureWidth = false): void => {
      const list = listRef.current;
      if (!list) {
        return;
      }
      if (horizontal) {
        updateOverflow(list, measureWidth);
      } else {
        list.removeAttribute(overflowAttribute);
      }
      readScroll(list);
      // Applying the overflow styles can shrink long labels enough to fit the strip.
      if (!horizontal || scroll.current.range <= scrollTolerance) {
        scroll.current.mode = 'idle';
      } else if (scroll.current.mode !== 'manual') {
        const target =
          items.find(({ node }) => matchesSafe(node, ':focus-visible')) ??
          items.find(({ key }) => selected === key);
        if (target) {
          revealTab(list, target.node);
          scroll.current.offset = list.scrollLeft;
        }
      }
      update();
    },
    [horizontal, items, listRef, readScroll, selected, update],
  );

  const lastArea = useRef<string | undefined>(undefined);
  const metricsChanged = useCallback((): boolean => {
    const list = listRef.current;
    return !!list && lastArea.current !== readingArea(list);
  }, [listRef]);
  const sync = useCallback((): void => {
    if (listRef.current) {
      lastArea.current = readingArea(listRef.current);
    }
    syncViewport(true);
  }, [listRef, syncViewport]);

  useIsoLayoutEffect(() => {
    scroll.current.mode = 'idle';
  }, [orientation, selected]);

  useIsoLayoutEffect(() => {
    sync();
  }, [sync]);

  useIsoLayoutEffect(() => {
    const list = listRef.current;
    const view = list && getDefaultView(list.ownerDocument);
    if (!list || !view) {
      return;
    }
    const frame = createFrameJob(list.ownerDocument, {
      // Resizing the slot does not change the natural width of the tabs.
      measure: () =>
        list.parentElement?.hasAttribute(measuredAttribute) && !metricsChanged()
          ? syncViewport
          : sync,
    });
    const resize = view.ResizeObserver && new view.ResizeObserver(frame.schedule);
    view.addEventListener('resize', frame.schedule);
    resize?.observe(list);
    if (list.firstElementChild) {
      resize?.observe(list.firstElementChild);
    }
    for (const { node } of items) {
      resize?.observe(node, { box: 'border-box' });
      for (const slot of node.querySelectorAll(`${countSelector}, ${labelSelector}`)) {
        resize?.observe(slot);
      }
    }
    const fonts = getDocumentFonts(list.ownerDocument);
    fonts?.addEventListener('loadingdone', sync);
    const contrast = view.matchMedia?.('(prefers-contrast: more), (forced-colors: active)');
    const pointer = view.matchMedia?.('(pointer: coarse)');
    contrast?.addEventListener('change', sync);
    pointer?.addEventListener('change', sync);

    return () => {
      resize?.disconnect();
      view.removeEventListener('resize', frame.schedule);
      frame.dispose();
      fonts?.removeEventListener('loadingdone', sync);
      contrast?.removeEventListener('change', sync);
      pointer?.removeEventListener('change', sync);
    };
  }, [items, listRef, metricsChanged, sync, syncViewport]);

  const markBrowsing = useCallback((): void => {
    const list = listRef.current;
    if (
      horizontal &&
      list &&
      scroll.current.mode === 'idle' &&
      scroll.current.range > scrollTolerance
    ) {
      scroll.current.mode = 'pending';
      readScroll(list);
    }
  }, [horizontal, listRef, readScroll]);

  const reveal = useCallback(
    (node: HTMLButtonElement): void => {
      const list = listRef.current;
      if (horizontal && list?.contains(node)) {
        scroll.current.mode = 'idle';
        revealTab(list, node);
        update();
      }
    },
    [horizontal, listRef, update],
  );

  function browse(edge: 'start' | 'end'): void {
    const list = listRef.current;
    const view = list && getDefaultView(list.ownerDocument);
    if (!list || !view) {
      return;
    }
    const { rtl, inset } = viewportGeometry(list, true);
    const direction = (edge === 'end') !== rtl ? 1 : -1;
    const distance = Math.max(browseContext, list.clientWidth - 2 * inset - browseContext);
    scroll.current.mode = 'manual';
    list.scrollBy({
      left: direction * distance,
      behavior: view.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    update();
  }

  return { ...layout, sync, metricsChanged, update, reveal, markBrowsing, browse };
}
