import { getLiveView } from '../../core/dom.js';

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
  onMeasure: (overflows: boolean, resized: boolean) => void,
): (() => void) | undefined {
  const nav = list.parentElement;
  const view = getLiveView(list.ownerDocument);
  if (!nav || !view) {
    return undefined;
  }
  if (expectedCount < 3) {
    // Short paths only need to keep an already focused link in view.
    const resize = view.ResizeObserver
      ? new view.ResizeObserver(() => onMeasure(false, true))
      : undefined;
    resize?.observe(list);
    return () => resize?.disconnect();
  }

  const columnGap = (): string => view.getComputedStyle(list).columnGap;
  let lastGap: string | undefined;
  let resized = false;
  let frame: number | undefined;
  const measure = (): void => {
    frame = undefined;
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
    lastGap = columnGap();
    const gap = Number.parseFloat(lastGap) || 0;
    const scrollLeft = list.scrollLeft;
    // Measure the actual items in the same one-line layout, including those in the panel.
    // Restoring styles before paint keeps the panel free to wrap long labels.
    list.setAttribute(measuring, '');
    ancestorList?.setAttribute(measuring, '');
    let needed = gap * (items.length - 1);
    for (const item of items) {
      needed += Number.parseFloat(view.getComputedStyle(item).inlineSize);
    }
    list.removeAttribute(measuring);
    ancestorList?.removeAttribute(measuring);
    if (scrollLeft !== list.scrollLeft) {
      list.scrollLeft = scrollLeft;
    }
    onMeasure(needed > available + 0.5, resized);
    resized = false;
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
    if (!panel && records.every(({ target }) => !nav.contains(target)) && lastGap === columnGap()) {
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
  // Ancestors can change the inherited gap or hide a link in the open panel.
  for (let parent = nav.parentElement; parent; parent = parent.parentElement) {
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
