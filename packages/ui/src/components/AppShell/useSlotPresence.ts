import { useCallback, useInsertionEffect, useRef, useState } from 'react';
import type { ReactNode, RefCallback } from 'react';
import { isElementNode, matchesSafe } from '../../core/dom.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

// Keep the native root exclusions in sync with the unmeasured slot selectors in app-shell.css.
const nonContentRoots =
  "[hidden], input[type='hidden' i], base, datalist, link, meta, script, style, template, title";

/** The shell's own dock may be collapsed. Only the slot's roots establish its availability. */
function renderedPresence(
  host: HTMLElement,
  ignore?: string,
  observer?: MutationObserver,
): boolean {
  let visible = false;
  for (const child of host.childNodes) {
    if (child.nodeType === child.ELEMENT_NODE) {
      const element = child as Element;
      if (!ignore || !element.matches(ignore)) {
        observer?.observe(child, {
          attributes: true,
          attributeFilter: ['hidden', 'open', 'popover', 'type'],
        });
        visible ||=
          !element.matches(nonContentRoots) &&
          (!element.matches('dialog, [popover]') ||
            element.matches('dialog[open]') ||
            matchesSafe(element, ':popover-open'));
      }
    } else if (child.nodeType === child.TEXT_NODE) {
      observer?.observe(child, { characterData: true });
      visible ||= Boolean(child.textContent?.trim());
    }
  }
  return visible;
}

export function useSlotPresence(
  slot: ReactNode,
  ignore?: string,
): readonly [boolean, RefCallback<HTMLElement>, () => boolean] {
  const supplied = slot !== null && slot !== undefined && typeof slot !== 'boolean' && slot !== '';
  const host = useRef<HTMLElement | null>(null);
  const suppliedRef = useRef(supplied);
  const inspectRef = useRef<(() => void) | null>(null);
  const [observed, setObserved] = useState<boolean | null>(null);

  if (!supplied && observed !== null) {
    setObserved(null);
  }

  useInsertionEffect(() => {
    suppliedRef.current = supplied;
  }, [supplied]);

  const attach: RefCallback<HTMLElement> = useCallback(
    (element) => {
      const view = element?.ownerDocument.defaultView;
      if (!element || !view) {
        return;
      }
      host.current = element;
      const inspect = (): void => {
        observer.disconnect();
        observer.observe(element, { childList: true });
        if (!suppliedRef.current) {
          return;
        }
        const next = renderedPresence(element, ignore, observer);
        setObserved((previous) => (previous === next ? previous : next));
      };
      const observer = new view.MutationObserver(inspect);
      const toggled = (event: Event): void => {
        if (isElementNode(event.target) && event.target.parentNode === element) {
          inspect();
        }
      };
      inspectRef.current = inspect;
      element.addEventListener('toggle', toggled, true);
      inspect();
      return () => {
        element.removeEventListener('toggle', toggled, true);
        observer.disconnect();
        inspectRef.current = null;
        host.current = null;
      };
    },
    [ignore],
  );

  useIsoLayoutEffect(() => {
    if (supplied && host.current) {
      inspectRef.current?.();
    }
  }, [slot, supplied, ignore]);

  const readPresence = useCallback(
    () => supplied && (!host.current || renderedPresence(host.current, ignore)),
    [supplied, ignore],
  );
  return [supplied && observed !== false, attach, readPresence];
}
