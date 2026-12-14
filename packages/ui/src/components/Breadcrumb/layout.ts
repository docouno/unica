import { composedAncestors, getLiveView } from '../../core/dom.js';

const itemSelector = '[data-unica-breadcrumb-crumb]';
const measuring = 'data-unica-breadcrumb-measuring';

export function crumbElements(list: HTMLElement): HTMLElement[] {
  return Array.from(list.children).filter((child): child is HTMLElement =>
    child.matches(itemSelector),
  );
}

export function watchTrailWidth(
  list: HTMLOListElement,
  panel: HTMLDivElement | null,
  expectedCount: number,
  onMeasure: (overflows: boolean, geometryChanged: boolean) => void,
): (() => void) | undefined {
  const nav = list.parentElement;
  const view = getLiveView(list.ownerDocument);
  if (!nav || !view) {
    return undefined;
  }
  let lastGap: string | undefined;
  let lastDirection: string | undefined;
  const layoutChanged = (style: CSSStyleDeclaration): boolean =>
    style.columnGap !== lastGap || style.direction !== lastDirection;
  let resized = false;
  let frame: number | undefined;
  const measure = (): void => {
    frame = undefined;
    // Both spacing and reading direction can move focus without resizing any item.
    const style = view.getComputedStyle(list);
    const geometryChanged = resized || layoutChanged(style);
    resized = false;
    lastGap = style.columnGap;
    lastDirection = style.direction;
    if (expectedCount < 3) {
      onMeasure(false, geometryChanged);
      return;
    }
    const ancestorList = panel?.querySelector<HTMLOListElement>('.unica-breadcrumb-ancestors');
    const items = [
      ...crumbElements(list),
      ...(ancestorList ? crumbElements(ancestorList) : []),
    ].filter((item) => item.firstElementChild !== null);
    if (
      items.length !== expectedCount ||
      nav.clientWidth === 0 ||
      (ancestorList && ancestorList.getClientRects().length === 0)
    ) {
      return;
    }

    const navStyle = view.getComputedStyle(nav);
    const available =
      nav.clientWidth -
      (Number.parseFloat(navStyle.paddingInlineStart) || 0) -
      (Number.parseFloat(navStyle.paddingInlineEnd) || 0);
    const scrollLeft = list.scrollLeft;
    // Measure the actual items in the same one-line layout, including those in the panel.
    // Restoring styles before paint keeps the panel free to wrap long labels.
    list.setAttribute(measuring, '');
    ancestorList?.setAttribute(measuring, '');
    let needed = (Number.parseFloat(lastGap) || 0) * (items.length - 1);
    for (const item of items) {
      needed += Number.parseFloat(view.getComputedStyle(item).inlineSize);
    }
    list.removeAttribute(measuring);
    ancestorList?.removeAttribute(measuring);
    if (scrollLeft !== list.scrollLeft) {
      list.scrollLeft = scrollLeft;
    }
    onMeasure(needed > available + 0.5, geometryChanged);
  };

  const schedule = (): void => {
    frame ??= view.requestAnimationFrame(measure);
  };
  const resize = view.ResizeObserver
    ? new view.ResizeObserver(() => {
        resized = true;
        schedule();
      })
    : undefined;
  const refresh = (): void => {
    resize?.disconnect();
    resize?.observe(nav);
    resize?.observe(list);
    if (panel) {
      resize?.observe(panel);
    }
    if (resize) {
      for (const item of nav.querySelectorAll(itemSelector)) {
        resize.observe(item);
      }
    }
  };
  const mutations = new view.MutationObserver((records) => {
    // Neither measuring nor fading the built-in scrollbars changes the path.
    if (
      records.every(
        ({ attributeName, target }) =>
          attributeName === measuring ||
          (attributeName === 'style' &&
            (target === list ||
              target === panel ||
              (target instanceof view.Element && target.classList.contains('unica-popover-body')))),
      )
    ) {
      return;
    }
    if (
      !panel &&
      records.every(({ target }) => !nav.contains(target)) &&
      !layoutChanged(view.getComputedStyle(list))
    ) {
      return;
    }
    if (records.some(({ type }) => type === 'childList')) {
      refresh();
    }
    schedule();
  });
  mutations.observe(nav, {
    attributes: true,
    childList: true,
    characterData: true,
    subtree: true,
  });
  // Ancestors can change the layout or hide a link in the open panel.
  for (const parent of composedAncestors(nav.parentElement)) {
    mutations.observe(parent, { attributes: true });
  }
  refresh();
  view.addEventListener('resize', schedule);
  list.ownerDocument.fonts?.addEventListener('loadingdone', schedule);
  measure();

  return () => {
    if (frame !== undefined) {
      view.cancelAnimationFrame(frame);
    }
    resize?.disconnect();
    mutations.disconnect();
    view.removeEventListener('resize', schedule);
    list.ownerDocument.fonts?.removeEventListener('loadingdone', schedule);
  };
}
