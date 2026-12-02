import {
  addListenerSafe,
  composedAncestors,
  composedContains,
  getComposedParentElement,
  getDeepActiveElement,
  getLiveView,
  isElementNode,
  removeListenerSafe,
} from '../../core/dom.js';

// The visual gap also leaves room for the editor's focus outline.
const focusGap = 8;

function scrollOwner(bar: HTMLElement, win: Window): Element {
  const doc = bar.ownerDocument;
  for (const parent of composedAncestors(getComposedParentElement(bar))) {
    if (parent === doc.body) {
      break;
    }
    if (['auto', 'scroll', 'hidden', 'overlay'].includes(win.getComputedStyle(parent).overflowY)) {
      return parent;
    }
  }
  return doc.scrollingElement ?? doc.documentElement;
}

export function observeActionBar(
  bar: HTMLElement,
  canvas: HTMLElement | null,
  contained: boolean,
): (() => void) | undefined {
  const doc = bar.ownerDocument;
  const win = getLiveView(doc);
  if (!win) {
    return;
  }
  const owner = contained && canvas ? canvas : scrollOwner(bar, win);
  const page = owner === doc.scrollingElement || owner === doc.documentElement;
  const scope = canvas ?? getComposedParentElement(bar) ?? bar;
  let editor: Element | null = null;

  const measureFor = (active: Element | null): void => {
    const field =
      active &&
      active !== scope &&
      composedContains(scope, active) &&
      !composedContains(bar, active)
        ? active
        : null;
    if (editor !== field) {
      if (editor) {
        observer?.unobserve(editor);
      }
      if (field) {
        observer?.observe(field);
      }
      editor = field;
    }

    const room = page ? (win.visualViewport?.height ?? win.innerHeight) : owner.clientHeight;
    // DOM rectangles use viewport pixels. Scroll offsets, padding and clientHeight
    // use the scroll owner's local pixels, including inside a scaled artboard.
    const ownerScale =
      !page && owner instanceof win.HTMLElement && owner.offsetHeight
        ? owner.getBoundingClientRect().height / owner.offsetHeight || 1
        : 1;
    const renderedBarHeight = bar.getBoundingClientRect().height;
    const barHeight = renderedBarHeight / ownerScale;
    const barScale = bar.offsetHeight ? renderedBarHeight / bar.offsetHeight : ownerScale;
    const fieldBox = editor?.getBoundingClientRect();
    const inset = Number.parseFloat(win.getComputedStyle(bar).insetBlockEnd) || 0;
    const clearance = Math.ceil(barHeight + (inset * barScale) / ownerScale + focusGap);
    // Keep an ordinary control reachable before it receives focus. A larger focused
    // editor determines its own required space (for example a growing textarea).
    const inFlow = room < clearance + (fieldBox ? fieldBox.height / ownerScale : 44) + focusGap;

    bar.toggleAttribute('data-unica-sticky-action-bar-flow', inFlow);
    if (contained && canvas) {
      if (inFlow || !barHeight) {
        canvas.style.removeProperty('--_shell-sticky-clearance');
      } else {
        canvas.style.setProperty('--_shell-sticky-clearance', `${clearance}px`);
      }
    }

    // Browsers can consider a field visible even when the sticky surface covers it.
    if (inFlow || !barHeight || !fieldBox) {
      return;
    }
    const barBox = bar.getBoundingClientRect();
    const overlap = (fieldBox.bottom - barBox.top) / ownerScale + focusGap;
    if (
      fieldBox.left < barBox.right &&
      fieldBox.right > barBox.left &&
      fieldBox.top < barBox.bottom &&
      overlap > 0
    ) {
      owner.scrollTop += overlap;
    }
  };

  const measure = (): void => measureFor(getDeepActiveElement(doc));
  const leave = (event: Event): void => {
    const next = (event as FocusEvent).relatedTarget;
    if (editor && (!isElementNode(next) || !composedContains(scope, next))) {
      // During focusout the departing editor can still be the document's active element.
      measureFor(null);
    }
  };
  const observer = win.ResizeObserver ? new win.ResizeObserver(measure) : null;
  measure();
  observer?.observe(bar);
  if (!page) {
    observer?.observe(owner);
  }
  addListenerSafe(scope, 'focusin', measure);
  addListenerSafe(scope, 'focusout', leave);
  win.addEventListener('resize', measure);
  win.visualViewport?.addEventListener('resize', measure);
  return () => {
    observer?.disconnect();
    removeListenerSafe(scope, 'focusin', measure);
    removeListenerSafe(scope, 'focusout', leave);
    win.removeEventListener('resize', measure);
    win.visualViewport?.removeEventListener('resize', measure);
    if (contained) {
      canvas?.style.removeProperty('--_shell-sticky-clearance');
    }
  };
}
