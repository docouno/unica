import {
  composedAncestors,
  getComputedStyleSafe,
  getLiveView,
  getNamespaceURI,
  isElementNode,
  matchesSafe,
} from './dom.js';

export interface Bounds {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface ClipAncestor {
  readonly element: Element;
  readonly horizontal: boolean;
  readonly vertical: boolean;
}

type OutOfFlowPosition = 'absolute' | 'fixed';

function clips(overflow: string): boolean {
  return (
    overflow === 'hidden' || overflow === 'auto' || overflow === 'scroll' || overflow === 'clip'
  );
}

function hasEffect(value: string): boolean {
  return Boolean(value && value !== 'none');
}

function establishesContainingBlock(
  style: CSSStyleDeclaration,
  position: OutOfFlowPosition,
): boolean {
  if (style.display === 'contents') {
    return false;
  }
  if (position === 'absolute' && style.position !== 'static') {
    return true;
  }

  const willChange = style.willChange.split(',').map((property) => property.trim());
  if (
    hasEffect(style.filter) ||
    hasEffect(style.backdropFilter) ||
    willChange.includes('filter') ||
    willChange.includes('backdrop-filter')
  ) {
    return true;
  }
  // Filters still apply to an ordinary inline box. Transforms and layout or
  // paint containment require a transformable box in this ancestor chain.
  return (
    style.display !== 'inline' &&
    !/^table-column(?:-group)?$/.test(style.display) &&
    ([style.transform, style.translate, style.rotate, style.scale, style.perspective].some(
      hasEffect,
    ) ||
      style.transformStyle === 'preserve-3d' ||
      style.contentVisibility === 'auto' ||
      /(?:^| )(?:layout|paint|content|strict)(?: |$)/.test(style.contain) ||
      willChange.some((property) =>
        /^(?:transform|translate|rotate|scale|perspective)$/.test(property),
      ))
  );
}

// A control face clips at its ancestors. A live target inside an editor also
// clips at the editor's own scrollport and requires an interactive path.
export function clippingAncestors(
  element: HTMLElement,
  viewport: Element,
  doc: Document,
  target: 'face' | 'content' = 'face',
): ClipAncestor[] | null {
  const view = getLiveView(doc);
  const descriptor = view
    ? Object.getOwnPropertyDescriptor(view.HTMLElement.prototype, 'offsetParent')
    : undefined;
  const readOffsetParent: unknown = descriptor && Reflect.get(descriptor, 'get');
  const ancestors: ClipAncestor[] = [];
  let clipStartsAt: Element | OutOfFlowPosition | undefined;
  for (const ancestor of composedAncestors(element)) {
    const style = getComputedStyleSafe(ancestor);
    if (
      target === 'content' &&
      (style?.visibility !== 'visible' ||
        (ancestor as HTMLElement).inert ||
        (ancestor as HTMLElement).hidden)
    ) {
      return null;
    }
    if (style?.opacity === '0' || style?.contentVisibility === 'hidden') {
      return null;
    }
    if (
      ancestor === clipStartsAt ||
      (typeof clipStartsAt === 'string' && style && establishesContainingBlock(style, clipStartsAt))
    ) {
      clipStartsAt = undefined;
    }
    if (clipStartsAt === undefined && style && style.display !== 'contents') {
      if (
        (target === 'content' || ancestor !== element) &&
        ancestor !== viewport &&
        style.display !== 'inline'
      ) {
        const paint = /(?:^| )(?:paint|content|strict)(?: |$)/.test(style.contain);
        const horizontal = paint || clips(style.overflowX);
        const vertical = paint || clips(style.overflowY);
        if (horizontal || vertical) {
          ancestors.push({ element: ancestor, horizontal, vertical });
        }
      }
      if (
        (style.position === 'fixed' || style.position === 'absolute') &&
        getNamespaceURI(ancestor) === 'http://www.w3.org/1999/xhtml'
      ) {
        // Overflow follows the containing block chain. A positioned box can
        // escape intermediate scrollports, including when its block is the viewport.
        const offsetParent: unknown =
          typeof readOffsetParent === 'function'
            ? Reflect.apply(readOffsetParent, ancestor, [])
            : null;
        const zoom = ancestor.currentCSSZoom;
        // CSSOM can report a zoom boundary as offsetParent. Older Safari can
        // also report null for a fixed box with a containing ancestor.
        clipStartsAt =
          isElementNode(offsetParent) &&
          Number.isFinite(zoom) &&
          offsetParent.currentCSSZoom === zoom
            ? offsetParent
            : style.position;
      }
    }
    if (matchesSafe(ancestor, ':popover-open') || matchesSafe(ancestor, ':modal')) {
      break;
    }
  }
  return ancestors;
}

export function clipToAncestors(bounds: Bounds, ancestors: readonly ClipAncestor[]): Bounds {
  let { left, right, top, bottom } = bounds;
  for (const { element, horizontal, vertical } of ancestors) {
    const clip = element.getBoundingClientRect();
    const { offsetWidth, offsetHeight } = element as HTMLElement;
    const scaleX = offsetWidth ? clip.width / offsetWidth : 1;
    const scaleY = offsetHeight ? clip.height / offsetHeight : 1;
    const x = clip.left + element.clientLeft * scaleX;
    const y = clip.top + element.clientTop * scaleY;
    if (horizontal) {
      left = Math.max(left, x);
      right = Math.min(right, x + element.clientWidth * scaleX);
    }
    if (vertical) {
      top = Math.max(top, y);
      bottom = Math.min(bottom, y + element.clientHeight * scaleY);
    }
  }
  return { left, right, top, bottom };
}
