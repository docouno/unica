function alignStart(port: HTMLElement, target: Element): void {
  const bounds = port.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  const rtl = port.ownerDocument.defaultView?.getComputedStyle(port).direction === 'rtl';
  const scale = bounds.width / port.offsetWidth || 1;
  port.scrollLeft += (rtl ? rect.right - bounds.right : rect.left - bounds.left) / scale;
}

export function observeBoard(
  port: HTMLDivElement,
  setOverflow: (value: boolean) => void,
): () => void {
  const view = port.ownerDocument.defaultView!;
  let placed = false;
  const resize = view.ResizeObserver && new view.ResizeObserver(measure);

  function measure(): void {
    const width = port.clientWidth;
    if (!width) {
      return;
    }
    const narrow = width <= 500;
    port.toggleAttribute('data-unica-board-narrow', narrow);
    const columns = port.querySelectorAll<HTMLElement>(':scope > .unica-board-column');
    if (!placed && columns.length) {
      placed = true;
      if (narrow) {
        const first = Array.from(columns).find((column) =>
          column.querySelector(':scope > .unica-board-stack > .unica-board-card'),
        );
        if (first && first !== columns[0]) {
          alignStart(port, first);
        }
      }
    }
    const height = columns[0]?.firstElementChild?.clientHeight;
    if (height) {
      port.style.setProperty('--_board-sticky-height', `${height}px`);
    }
    setOverflow(port.scrollWidth > port.clientWidth);
  }

  // The action can be visible even when the title or focus ring is clipped.
  function revealCard(event: FocusEvent): void {
    const control = event.target as Element;
    if (!port.hasAttribute('data-unica-board-overflow') || !control.matches(':focus-visible')) {
      return;
    }
    const card = control.closest('.unica-board-card');
    if (
      card &&
      control.closest('.unica-board-strip') === port &&
      !card.contains(control.closest(':popover-open,dialog:modal'))
    ) {
      card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
  }

  function observeColumns(): void {
    resize?.disconnect();
    resize?.observe(port);
    for (const column of port.children) {
      resize?.observe(column);
      if (column.firstElementChild) {
        resize?.observe(column.firstElementChild);
      }
    }
    measure();
  }
  const changes = new view.MutationObserver(observeColumns);
  changes.observe(port, { childList: true });
  port.addEventListener('focusin', revealCard);
  observeColumns();
  return () => {
    port.removeEventListener('focusin', revealCard);
    changes.disconnect();
    resize?.disconnect();
  };
}
