import { useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { isElementNode, matchesSafe } from '../../core/dom.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { withoutOwnedAttributes } from '../../core/withoutOwnedAttributes.js';
import type { TableContainerProps } from './types.js';
import { stickyFlag, trackTableFocus } from './viewport.js';
import './table.css';

const owned = new Set([
  'role',
  'tabindex',
  'aria-sort',
  'aria-selected',
  'aria-label',
  'aria-labelledby',
  stickyFlag,
]);
const headerHeightProperty = '--_table-stuck-header-height';
const embeddedContent = 'audio, canvas, embed, iframe, img, object, svg, video';

function observeTable(port: HTMLDivElement, setOverflow: (overflow: boolean) => void): () => void {
  const view = port.ownerDocument.defaultView!;
  const focus = trackTableFocus(port);
  const onFocus = (): void => focus.measure(true);
  let table: HTMLTableElement | null = null;
  let header: HTMLTableSectionElement | null = null;
  const resize = view.ResizeObserver && new view.ResizeObserver(measure);
  const pointer = view.matchMedia?.('(pointer: coarse)');

  function measure(): void {
    const next = port.querySelector<HTMLTableElement>(':scope > table');
    const head = next?.matches('.unica-table[data-unica-table-sticky-header]') ? next.tHead : null;
    if (next !== table || head !== header) {
      if (table) {
        resize?.unobserve(table);
      }
      if (header) {
        resize?.unobserve(header);
      }
      table = next;
      header = head;
      if (table) {
        resize?.observe(table);
      }
      if (header) {
        resize?.observe(header);
      }
    }
    let stuckHeight = 0;
    if (header && table && port.offsetHeight > 0) {
      const scale = port.getBoundingClientRect().height / port.offsetHeight;
      const height = header.getBoundingClientRect().height / scale;
      // The material resolves the density's minimum to CSS pixels, including custom theme lengths.
      const reserve = Number.parseFloat(view.getComputedStyle(header).minBlockSize);
      if (port.clientHeight - height >= reserve) {
        stuckHeight = height;
      }
    }
    port.toggleAttribute(stickyFlag, stuckHeight > 0);
    const padding = stuckHeight ? `${stuckHeight}px` : '';
    if (port.style.getPropertyValue(headerHeightProperty) !== padding) {
      port.style.setProperty(headerHeightProperty, padding);
    }
    const overflow = port.scrollWidth > port.clientWidth || port.scrollHeight > port.clientHeight;
    setOverflow(overflow);
    if (overflow) {
      focus.measure();
    }
  }

  // Embedded media can outgrow a fixed-layout cell without resizing its table or scrollport.
  function syncMedia(media: Element): void {
    if (media.closest('.unica-table-container, [popover]') === port) {
      resize?.observe(media, { box: 'border-box' });
    } else {
      resize?.unobserve(media);
    }
  }
  function syncSubtree(node: Node): void {
    if (!resize || !isElementNode(node)) {
      return;
    }
    if (matchesSafe(node, embeddedContent)) {
      syncMedia(node);
    }
    for (const media of view.Element.prototype.querySelectorAll.call(node, embeddedContent)) {
      syncMedia(media);
    }
  }

  const hierarchy = new view.MutationObserver((records) => {
    for (const { addedNodes, removedNodes } of records) {
      for (const node of removedNodes) {
        syncSubtree(node);
      }
      for (const node of addedNodes) {
        syncSubtree(node);
      }
    }
    measure();
  });
  hierarchy.observe(port, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [
      'class',
      'style',
      'hidden',
      'dir',
      'colspan',
      'rowspan',
      'data-unica-table-size',
      'data-unica-table-sticky-header',
    ],
  });
  port.addEventListener('focusin', onFocus);
  port.addEventListener('focusout', focus.clear);
  resize?.observe(port);
  syncSubtree(port);
  pointer?.addEventListener('change', measure);
  measure();
  return () => {
    port.removeEventListener('focusin', onFocus);
    port.removeEventListener('focusout', focus.clear);
    focus.clear();
    pointer?.removeEventListener('change', measure);
    hierarchy.disconnect();
    resize?.disconnect();
    port.removeAttribute(stickyFlag);
    port.style.removeProperty(headerHeightProperty);
  };
}

/** Provides a named, keyboard-scrollable region whenever its content overflows. */
export function TableContainer({
  ref,
  className,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  ...props
}: TableContainerProps): ReactElement {
  const port = useRef<HTMLDivElement>(null);
  const mergedRef = useMemo(() => mergeRefs(port, ref), [ref]);
  const [overflow, setOverflow] = useState(false);
  useIsoLayoutEffect(() => {
    if (port.current) {
      return observeTable(port.current, setOverflow);
    }
  }, []);
  return (
    <div
      {...withoutOwnedAttributes(props, owned)}
      ref={mergedRef}
      className={cx('unica-table-container unica-scrollbar unica-scrollbar--compact', className)}
      role={overflow ? 'region' : undefined}
      tabIndex={overflow ? 0 : undefined}
      aria-label={overflow ? label : undefined}
      aria-labelledby={overflow ? labelledBy : undefined}
    />
  );
}
