import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { descriptionIds, hasReferencedName } from '../../core/description.js';
import { getComputedStyleSafe, getLiveView, getRootNodeSafe } from '../../core/dom.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

const headingSelector = 'h1, h2, h3, h4, h5, h6, [role~="heading"]';
const graphicSelector = 'img, svg, canvas, video, object, embed, [role~="img"]';
const referencedTitleSelector = `:is(${headingSelector}, ${graphicSelector})[aria-labelledby]`;
const controlSelector = [
  'a[href], area[href], button, input, select, textarea, summary, iframe',
  'audio[controls], video[controls], [contenteditable]:not([contenteditable="false" i])',
  '[role~="button"], [role~="link"], [role~="tab"], [role~="tablist"]',
  '[role~="checkbox"], [role~="radio"], [role~="switch"], [role~="combobox"], [role~="textbox"]',
  '[role~="listbox"], [role~="option"], [role~="slider"], [role~="spinbutton"]',
  '[role~="menu"], [role~="menuitem"], [role~="menuitemcheckbox"], [role~="menuitemradio"]',
].join(', ');

interface InspectorAsideHeader {
  readonly aside: HTMLElement;
  readonly title: HTMLDivElement;
}

export type RegisterInspectorAside = (header: InspectorAsideHeader) => () => void;

export interface InspectorHeader {
  readonly id: string;
  readonly kind: 'static' | 'interactive' | 'unnamed' | 'empty';
  readonly labelledBy: string | undefined;
  readonly focus: HTMLElement | null;
  readonly supplyHeadingRole: boolean;
}

function isVisible(element: Element): boolean {
  if (element.matches('[hidden], input[type="hidden" i]')) {
    return false;
  }
  const style = getComputedStyleSafe(element);
  return (
    style?.display !== 'none' &&
    style?.visibility !== 'hidden' &&
    style?.visibility !== 'collapse' &&
    style?.contentVisibility !== 'hidden'
  );
}

function contributesToName(element: Element): boolean {
  return !element.matches('[inert], [aria-hidden="true" i]');
}

function hasAuthoredName(element: Element): boolean {
  if (element.matches('[role="none"], [role="presentation"]')) {
    return false;
  }
  return Boolean(
    element.getAttribute('aria-label')?.trim() ||
    (element.matches('img') && element.getAttribute('alt')?.trim()) ||
    (element.matches('svg') && element.querySelector(':scope > title')?.textContent?.trim()),
  );
}

function readLocalLabelledBy(element: Element, aside: HTMLElement): string | undefined {
  const root = getRootNodeSafe(element) as Document | DocumentFragment | Element;
  if (element.matches('[role="none"], [role="presentation"]') || !('getElementById' in root)) {
    return undefined;
  }
  // Dialog naming does not follow a second aria-labelledby hop through the title.
  // Inspect the label within the aside so the closed dialog does not hide every target.
  return (
    descriptionIds(element.getAttribute('aria-labelledby') ?? undefined)
      .filter((id) => {
        const label = root.getElementById(id);
        return (
          label &&
          aside.contains(label) &&
          !label.closest('[inert]') &&
          hasReferencedName(label, aside)
        );
      })
      .join(' ') || undefined
  );
}

function readTitle({ title, aside }: InspectorAsideHeader): InspectorHeader {
  let visibleContent = false;
  let hasTitleName = false;
  let hasGraphicName = false;
  let interactive = false;
  let heading: HTMLElement | null = null;
  const graphics: Element[] = [];
  const view = getLiveView(title.ownerDocument);

  function visit(parent: Element, parentExposed: boolean): void {
    for (const child of parent.childNodes) {
      if (child.nodeType === child.TEXT_NODE) {
        const text = Boolean(child.textContent?.trim());
        visibleContent ||= text;
        hasTitleName ||= parentExposed && text;
      } else if (child.nodeType === child.ELEMENT_NODE) {
        const element = child as Element;
        if (!isVisible(element) || element.matches('script, style, template, title')) {
          continue;
        }
        const exposed = parentExposed && contributesToName(element);
        const isHeading =
          view && element instanceof view.HTMLElement && element.matches(headingSelector);
        const graphic = element.matches(graphicSelector);
        visibleContent ||= graphic;
        if (exposed) {
          if (isHeading) {
            heading ??= element;
            hasTitleName ||= hasAuthoredName(element);
          }
          if (graphic) {
            graphics.push(element);
            hasGraphicName ||= hasAuthoredName(element);
          }
          // The title selected on the previous render may already have the library's tabIndex.
          interactive ||=
            element.matches(controlSelector) ||
            (element.hasAttribute('tabindex') &&
              !(isHeading && element.getAttribute('tabindex') === '-1'));
        }
        if (!interactive) {
          visit(element, exposed && !element.matches('[role~="img"]'));
        }
      }
    }
  }
  visit(title, true);
  const titleLabel =
    (heading ? readLocalLabelledBy(heading, aside) : undefined) ??
    (hasTitleName ? title.id : undefined);
  const [graphic, secondGraphic] = graphics;
  const graphicLabel =
    !titleLabel && graphic && !secondGraphic ? readLocalLabelledBy(graphic, aside) : undefined;
  const labelledBy = titleLabel ?? graphicLabel ?? (hasGraphicName ? title.id : undefined);
  const kind = interactive
    ? 'interactive'
    : !visibleContent
      ? 'empty'
      : labelledBy
        ? 'static'
        : 'unnamed';
  return {
    id: title.id,
    kind,
    labelledBy: kind === 'static' ? labelledBy : undefined,
    focus: kind === 'static' ? (heading ?? title) : null,
    supplyHeadingRole: kind === 'static' && !heading,
  };
}

function readHeader(
  host: HTMLElement,
  headers: ReadonlySet<InspectorAsideHeader>,
): InspectorHeader | null {
  const candidates = [...headers].filter(({ aside }) => host.contains(aside));
  const visible = candidates.filter(({ aside }) => {
    if (candidates.some((other) => other.aside !== aside && other.aside.contains(aside))) {
      return false;
    }
    for (let node: HTMLElement | null = aside; node && node !== host; node = node.parentElement) {
      // A Close button supplied inside this subtree must remain visible and operable.
      if (
        !isVisible(node) ||
        !contributesToName(node) ||
        node.matches('fieldset:disabled, details:not([open])')
      ) {
        return false;
      }
    }
    return true;
  });
  const [first, second] = visible;
  return first && !second ? readTitle(first) : null;
}

/** Resolve the visible outer aside before the native dialog opens, and follow live title edits. */
export function useInspectorHeader(
  active: boolean,
  hostRef: RefObject<HTMLDivElement | null>,
): readonly [InspectorHeader | null | undefined, RegisterInspectorAside] {
  const headers = useRef(new Set<InspectorAsideHeader>());
  const inspectRef = useRef<(() => void) | null>(null);
  const [header, setHeader] = useState<InspectorHeader | null>();
  if (!active && header !== undefined) {
    setHeader(undefined);
  }
  const register: RegisterInspectorAside = useCallback((entry) => {
    headers.current.add(entry);
    inspectRef.current?.();
    return () => {
      headers.current.delete(entry);
      inspectRef.current?.();
    };
  }, []);

  useIsoLayoutEffect(() => {
    const host = hostRef.current;
    if (!active || !host) {
      return;
    }
    const inspect = (): void => {
      const next = readHeader(host, headers.current);
      setHeader((previous) =>
        previous?.id === next?.id &&
        previous?.kind === next?.kind &&
        previous?.labelledBy === next?.labelledBy &&
        previous?.focus === next?.focus &&
        previous !== undefined
          ? previous
          : next,
      );
    };
    inspectRef.current = inspect;
    inspect();
    const view = getLiveView(host.ownerDocument);
    view?.addEventListener('resize', inspect);
    const changes = view
      ? new view.MutationObserver((records) => {
          const registered = [...headers.current];
          if (
            records.some(({ target }) =>
              registered.some(
                ({ aside, title }) =>
                  target.contains(aside) ||
                  title.contains(target) ||
                  (aside.contains(target) && title.querySelector(referencedTitleSelector) !== null),
              ),
            )
          ) {
            inspect();
          }
        })
      : undefined;
    changes?.observe(host, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        'hidden',
        'disabled',
        'inert',
        'aria-hidden',
        'aria-label',
        'aria-labelledby',
        'id',
        'alt',
        'style',
        'class',
        'role',
        'tabindex',
        'href',
        'contenteditable',
        'type',
        'controls',
        'open',
        'popover',
      ],
    });
    const resize = view?.ResizeObserver ? new view.ResizeObserver(inspect) : undefined;
    resize?.observe(host);
    return () => {
      inspectRef.current = null;
      view?.removeEventListener('resize', inspect);
      changes?.disconnect();
      resize?.disconnect();
    };
  }, [active, hostRef]);

  return [header, register];
}
