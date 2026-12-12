import { useCallback, useRef, useState } from 'react';
import type { MouseEvent, ReactElement, ReactNode } from 'react';
import { dataFlag } from '../../core/cx.js';
import { composedContains, getDeepActiveElement } from '../../core/dom.js';
import { isLiveFocusElement, isRendered } from '../../core/focus-transfer.js';
import { useUnicaMessages } from '../../core/messages.js';
import { elementFromTarget, focusElement, hasHiddenAncestor } from '../../core/overlay/dom.js';
import { nonBlank } from '../../core/passiveRoot.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import {
  Popover,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '../Popover/index.js';
import { revealContentFocus } from '../Popover/interaction.js';
import { crumbElements, watchTrailWidth } from './layout.js';
import type { BreadcrumbProps } from './types.js';

interface TrailProps {
  readonly items: readonly ReactElement[];
  readonly separator: ReactNode;
}

function Crumb({
  item,
  separator,
  hidden,
  adaptive,
}: {
  readonly item: ReactElement;
  readonly separator: ReactNode;
  readonly hidden?: boolean;
  readonly adaptive?: boolean;
}): ReactElement {
  const content = (
    <>
      {separator !== null && <Separator>{separator}</Separator>}
      <span className="unica-breadcrumb-label" dir={adaptive ? 'auto' : undefined}>
        {item}
      </span>
    </>
  );
  return (
    <li
      className="unica-breadcrumb-item"
      data-unica-breadcrumb-crumb={adaptive ? item.key : undefined}
      data-unica-breadcrumb-concealed={dataFlag(hidden)}
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
    >
      {adaptive ? <span className="unica-breadcrumb-content">{content}</span> : content}
    </li>
  );
}

function AncestorSlot({
  itemKey,
  attach,
}: {
  readonly itemKey: ReactElement['key'];
  readonly attach: (key: ReactElement['key'], slot: HTMLLIElement) => (() => void) | undefined;
}): ReactElement {
  const ref = useCallback(
    (slot: HTMLLIElement | null) => (slot ? attach(itemKey, slot) : undefined),
    [attach, itemKey],
  );
  return <li className="unica-breadcrumb-item" data-unica-breadcrumb-crumb={itemKey} ref={ref} />;
}

function Separator({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <span className="unica-breadcrumb-separator" aria-hidden="true">
      {children}
    </span>
  );
}

export function WrappingTrail({ items, separator }: TrailProps): ReactElement {
  return (
    <ol
      className="unica-breadcrumb-list"
      role="list"
      data-unica-breadcrumb-spacing-only={dataFlag(separator === null)}
    >
      {items.map((item, index) => (
        <Crumb key={item.key} item={item} separator={index === 0 ? null : separator} />
      ))}
    </ol>
  );
}

interface FocusMove {
  readonly from: Element;
  readonly to: 'disclosure' | 'trail' | 'panel';
  readonly key?: string | undefined;
  readonly index?: number | undefined;
}

function lostCrumb({ from, to }: FocusMove): boolean {
  return to === 'panel'
    ? !from.matches('a[href]:not([aria-disabled="true"])') ||
        hasHiddenAncestor(from, true) ||
        !isRendered(from) ||
        !isLiveFocusElement(from)
    : !!from.closest('[data-unica-breadcrumb-concealed]');
}

function crumbKey(element: Element | null | undefined): string | undefined {
  return element?.closest<HTMLElement>('[data-unica-breadcrumb-crumb]')?.dataset
    .unicaBreadcrumbCrumb;
}

function panelFocusMove(from: Element, slot: HTMLElement): FocusMove {
  return {
    from,
    to: 'panel',
    key: slot.dataset.unicaBreadcrumbCrumb,
    index: slot.parentElement ? crumbElements(slot.parentElement).indexOf(slot) : undefined,
  };
}

function focusCrumb(list: HTMLOListElement, { key, index }: FocusMove): boolean {
  const items = crumbElements(list);
  const matching =
    key === undefined ? -1 : items.findIndex((item) => item.dataset.unicaBreadcrumbCrumb === key);
  const position = matching >= 0 ? matching : index;
  const preferred =
    position === undefined
      ? [...items.slice(1), ...items.slice(0, 1)]
      : [...items].sort(
          (a, b) => Math.abs(items.indexOf(a) - position) - Math.abs(items.indexOf(b) - position),
        );
  for (const item of preferred) {
    for (const link of item.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (
        link.tabIndex >= 0 &&
        link.getAttribute('aria-disabled') !== 'true' &&
        isRendered(link) &&
        focusElement(link, list.ownerDocument)
      ) {
        return true;
      }
    }
  }
  return false;
}

function focusPanelCrumb(panel: HTMLDivElement, move: FocusMove): void {
  const ancestors = panel.querySelector<HTMLOListElement>('.unica-breadcrumb-ancestors');
  if (ancestors && !focusCrumb(ancestors, move)) {
    focusElement(panel, panel.ownerDocument);
  }
  revealContentFocus(panel);
}

function revealInTrail(list: HTMLOListElement, target: Element): void {
  const rail = list.getBoundingClientRect();
  const scale = rail.width / list.offsetWidth || 1;
  const item = target.getBoundingClientRect();
  if (item.left < rail.left) {
    list.scrollLeft += (item.left - rail.left) / scale;
  } else if (item.right > rail.right) {
    list.scrollLeft += (item.right - rail.right) / scale;
  }
}

function ordinaryLinkActivation(
  event: MouseEvent<HTMLOListElement>,
  panel: HTMLDivElement | null,
): boolean {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return false;
  }
  const anchor = elementFromTarget(event.target)?.closest('a[href]');
  return Boolean(anchor && panel?.contains(anchor) && !anchor.hasAttribute('download'));
}

export function CollapsingTrail({
  items,
  separator,
  messages,
}: TrailProps & Pick<BreadcrumbProps, 'messages'>): ReactElement {
  const provider = useUnicaMessages('breadcrumb');
  const ancestors = nonBlank(messages?.ancestors) ?? nonBlank(provider?.ancestors) ?? 'Ancestors';
  const closeAncestors =
    nonBlank(messages?.closeAncestors) ?? nonBlank(provider?.closeAncestors) ?? 'Close ancestors';
  const [disclosure, setDisclosure] = useState({ collapsed: false, open: false });
  const hasAncestors = items.length > 2;
  const collapsed = hasAncestors && disclosure.collapsed;
  const open = collapsed && disclosure.open;
  if (!hasAncestors && disclosure.collapsed) {
    setDisclosure({ collapsed: false, open: false });
  }
  const list = useRef<HTMLOListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const focusMove = useRef<FocusMove | undefined>(undefined);
  const crumbFocus = useRef<FocusMove | undefined>(undefined);
  const changeOpen = useCallback((next: boolean) => {
    if (!next) {
      crumbFocus.current = undefined;
    }
    setDisclosure((current) =>
      current.collapsed && current.open !== next ? { collapsed: true, open: next } : current,
    );
  }, []);
  const captureDisappearingFocus = useCallback((element: HTMLElement) => {
    const active = getDeepActiveElement(element.ownerDocument);
    if (active && composedContains(element, active)) {
      // A disappearing disclosure has no item key. Try the restored links
      // in reading order once they are visible and can actually receive focus.
      focusMove.current = { from: active, to: 'trail', key: crumbKey(active) };
    }
  }, []);
  // Ref cleanup observes focus before React removes either half of the disclosure.
  const bindTrigger = useCallback(
    (element: HTMLButtonElement | null) => {
      trigger.current = element;
      if (!element) {
        return;
      }
      if (focusMove.current?.to === 'trail') {
        focusMove.current = undefined;
      }
      return () => {
        captureDisappearingFocus(element);
        trigger.current = null;
      };
    },
    [captureDisappearingFocus],
  );
  const bindPanel = useCallback(
    (element: HTMLDivElement | null) => {
      panel.current = element;
      if (!element) {
        return;
      }
      return () => {
        captureDisappearingFocus(element);
        panel.current = null;
        crumbFocus.current = undefined;
      };
    },
    [captureDisappearingFocus],
  );
  const attachAncestor = useCallback((key: ReactElement['key'], slot: HTMLLIElement) => {
    const home =
      list.current &&
      crumbElements(list.current).find((item) => item.dataset.unicaBreadcrumbCrumb === key);
    const contents = home?.firstElementChild;
    if (!home || !contents) {
      return;
    }

    // React owns the contents of this stable span. The list items stay in their
    // original React parents, including when the author inserts or removes crumbs.
    slot.appendChild(contents);
    return () => {
      const active = getDeepActiveElement(slot.ownerDocument);
      if (active && panel.current?.matches(':popover-open') && composedContains(slot, active)) {
        focusMove.current ??= panelFocusMove(active, slot);
      }
      if (contents.parentElement === slot && home.isConnected) {
        home.appendChild(contents);
      }
    };
  }, []);

  useIsoLayoutEffect(() => {
    const node = list.current;
    if (!node) {
      return;
    }
    return watchTrailWidth(
      node,
      open ? panel.current : null,
      items.length,
      (overflows, geometryChanged) => {
        const previous = crumbFocus.current;
        if (previous && lostCrumb(previous)) {
          crumbFocus.current = undefined;
          const carrier = panel.current;
          const active = getDeepActiveElement(node.ownerDocument);
          if (!active || active === previous.from || active === node.ownerDocument.body) {
            if (previous.to === 'disclosure' && overflows) {
              focusElement(trigger.current, node.ownerDocument);
            } else if (overflows && carrier?.matches(':popover-open')) {
              focusPanelCrumb(carrier, previous);
            } else if (!overflows) {
              focusMove.current = {
                ...previous,
                to: 'trail',
                key: previous.key ?? crumbKey(previous.from),
              };
            }
          }
        }
        if (overflows === collapsed) {
          // A style change alone should not undo the user's manual scroll.
          if (!geometryChanged) {
            return;
          }
          if (open && panel.current) {
            revealContentFocus(panel.current);
          }
          if (node.scrollWidth > node.clientWidth) {
            const focused = getDeepActiveElement(node.ownerDocument);
            if (focused && node.contains(focused)) {
              revealInTrail(node, focused);
            }
          }
          return;
        }
        const active = getDeepActiveElement(node.ownerDocument);
        if (
          active &&
          overflows &&
          crumbElements(node)
            .slice(1, -1)
            .some((item) => composedContains(item, active))
        ) {
          focusMove.current = { from: active, to: 'disclosure' };
        }
        setDisclosure({ collapsed: overflows, open: false });
      },
    );
  }, [collapsed, items.length, open]);

  useIsoLayoutEffect(() => {
    const move = focusMove.current;
    const node = list.current;
    if (!move || !node || (move.to === 'disclosure' && !collapsed)) {
      return;
    }
    focusMove.current = undefined;
    const active = getDeepActiveElement(node.ownerDocument);
    if (active && active !== move.from && active !== node.ownerDocument.body) {
      return;
    }
    if (move.to === 'disclosure') {
      focusElement(trigger.current, node.ownerDocument);
    } else if (!collapsed) {
      if (!focusCrumb(node, move)) {
        focusElement(node.parentElement, node.ownerDocument);
      }
    } else if (open && panel.current) {
      focusPanelCrumb(panel.current, move);
    }
  }, [collapsed, items, open]);

  const trail = items.map((item, index) => (
    <Crumb
      adaptive
      key={item.key}
      item={item}
      separator={index === 0 ? null : separator}
      hidden={collapsed && index > 0 && index < items.length - 1}
    />
  ));
  if (collapsed) {
    trail.splice(
      1,
      0,
      <li key="disclosure" className="unica-breadcrumb-item unica-breadcrumb-disclosure">
        {separator !== null && <Separator>{separator}</Separator>}
        <PopoverTrigger className="unica-breadcrumb-more" aria-label={ancestors} ref={bindTrigger}>
          <span aria-hidden="true">…</span>
        </PopoverTrigger>
      </li>,
    );
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <ol
        className="unica-breadcrumb-list unica-scrollbar"
        role="list"
        ref={list}
        data-unica-breadcrumb-spacing-only={dataFlag(separator === null)}
        data-unica-breadcrumb-compact={dataFlag(collapsed)}
        onFocus={(event) => {
          const target = elementFromTarget(event.target);
          const carrier = panel.current;
          const slot = target?.closest<HTMLElement>('[data-unica-breadcrumb-crumb]');
          crumbFocus.current =
            target && slot && carrier?.contains(slot)
              ? panelFocusMove(target, slot)
              : target && slot
                ? { from: target, to: 'disclosure' }
                : undefined;
          if (
            target &&
            event.currentTarget.contains(target) &&
            event.currentTarget.scrollWidth > event.currentTarget.clientWidth
          ) {
            revealInTrail(event.currentTarget, target);
          }
        }}
        onBlur={(event) => {
          const previous = crumbFocus.current;
          if (previous?.from !== event.target) {
            return;
          }
          if (event.relatedTarget) {
            crumbFocus.current = undefined;
            return;
          }
          // A removal can send focusout before the browser disconnects the target.
          queueMicrotask(() => {
            if (crumbFocus.current === previous && !lostCrumb(previous)) {
              crumbFocus.current = undefined;
            }
          });
        }}
        onClick={(event) => {
          // A relocated link still bubbles through its original React list.
          if (ordinaryLinkActivation(event, panel.current)) {
            const click = event.nativeEvent;
            queueMicrotask(() => {
              if (!click.defaultPrevented) {
                changeOpen(false);
              }
            });
          }
        }}
      >
        {trail}
      </ol>
      {collapsed && (
        <PopoverContent
          aria-label={ancestors}
          className="unica-breadcrumb-popover"
          width="auto"
          size="s"
          align="start"
          ref={bindPanel}
        >
          <PopoverHeader>
            <PopoverTitle>{ancestors}</PopoverTitle>
            <PopoverClose aria-label={closeAncestors} />
          </PopoverHeader>
          <PopoverBody>
            <ol className="unica-breadcrumb-ancestors" role="list">
              {items.slice(1, -1).map((item) => (
                <AncestorSlot key={item.key} itemKey={item.key} attach={attachAncestor} />
              ))}
            </ol>
          </PopoverBody>
        </PopoverContent>
      )}
    </Popover>
  );
}
