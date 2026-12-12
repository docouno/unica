import { createContext, use, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { afterDispatch } from '../../core/activation.js';
import { cx, dataFlag } from '../../core/cx.js';
import { getDeepActiveElement, getRootNodeSafe } from '../../core/dom.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CaretGlyph } from '../../internal/glyphs/index.js';
import { hasSlotContent } from '../../internal/hasSlotContent.js';
import { isSameContextClick } from '../../internal/navigation/links.js';
import {
  Popover,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '../Popover/index.js';
import type { SectionLayoutProps, SectionNavTriggerProps } from './types.js';
import './section-layout.css';

interface SectionContext {
  readonly navigation: ReactNode;
  readonly host: RefObject<HTMLDivElement | null>;
  readonly rail: RefObject<HTMLDivElement | null>;
  readonly owner: string | null;
  readonly setOwner: React.Dispatch<React.SetStateAction<string | null>>;
  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;
}

const Section = createContext<SectionContext | null>(null);

/** Places local navigation before the content in a container-responsive grid. */
export function SectionLayout({
  navigation,
  children,
  className,
  ...props
}: SectionLayoutProps): ReactElement {
  const host = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const links = typeof navigation === 'function' ? navigation(() => setOpen(false)) : navigation;
  const section = hasSlotContent(links)
    ? { navigation: links, host, rail, owner, setOwner, open, setOpen }
    : null;

  return (
    <div {...props} className={cx('unica-section-layout', className)}>
      {section && <div ref={host} className="unica-section-layout-host" />}
      <div className="unica-section-layout-grid">
        {section && !owner && (
          <div ref={rail} className="unica-section-layout-nav">
            {links}
          </div>
        )}
        <div className="unica-section-layout-content">
          <Section value={section}>{children}</Section>
        </div>
      </div>
    </div>
  );
}

function focusRail(rail: HTMLElement): void {
  const targets = Array.from(
    rail.querySelectorAll<HTMLElement>('a[href], button, [tabindex]'),
  ).filter(
    (node) =>
      !node.closest('[inert], [aria-disabled="true"]') &&
      !node.matches(':disabled') &&
      node.getClientRects().length > 0 &&
      node.ownerDocument.defaultView?.getComputedStyle(node).visibility === 'visible',
  );
  const current = targets.find((node) =>
    node.matches('[aria-current]:not([aria-current="false"])'),
  );
  (current ?? targets.find((node) => node.tabIndex >= 0) ?? targets[0])?.focus();
}

/** Turn a page title into a navigation button only while its section is narrow. */
export function SectionNavTrigger({
  label,
  children,
  closeLabel,
  compactOnly = false,
  ref,
}: SectionNavTriggerProps): ReactNode {
  const id = useId();
  const section = use(Section);
  const { host, rail, setOwner, setOpen } = section ?? {};
  const button = useRef<HTMLButtonElement>(null);
  const mergedRef = useMemo(() => mergeRefs(button, ref), [ref]);
  const displaced = useRef<Element | null>(null);
  const [panelHost, setPanelHost] = useState<HTMLDivElement | null>(null);

  useIsoLayoutEffect(() => {
    const node = host?.current;
    const view = node?.ownerDocument.defaultView;
    if (!node || !view?.ResizeObserver || !setOwner || !setOpen || !rail) {
      return;
    }
    let previous = false;
    const sync = (): void => {
      const narrow = node.offsetWidth > 0;
      if (narrow === previous) {
        return;
      }
      previous = narrow;
      const active = getDeepActiveElement(node.ownerDocument, getRootNodeSafe(node));
      displaced.current =
        active &&
        (narrow
          ? rail.current?.contains(active)
          : node.contains(active) || button.current === active)
          ? active
          : null;
      setPanelHost(narrow ? node : null);
      setOwner(narrow ? id : null);
      setOpen(false);
    };
    const observer = new view.ResizeObserver(sync);
    observer.observe(node);
    sync();
    return () => {
      observer.disconnect();
      setOwner((owner) => (owner === id ? null : owner));
      setOpen(false);
    };
  }, [host, id, rail, setOpen, setOwner]);

  const compact = section?.owner === id && panelHost !== null;
  useIsoLayoutEffect(() => {
    const source = displaced.current;
    displaced.current = null;
    if (
      source &&
      !source.isConnected &&
      source.ownerDocument.activeElement === source.ownerDocument.body
    ) {
      if (compact) {
        button.current?.focus();
      } else if (rail?.current) {
        focusRail(rail.current);
      }
    }
  }, [compact, rail]);

  if (!section || !compact) {
    return compactOnly ? null : children;
  }

  return (
    <Popover open={section.open} onOpenChange={section.setOpen}>
      <PopoverTrigger
        ref={mergedRef}
        className="unica-section-nav-trigger"
        data-unica-compact-only={dataFlag(compactOnly)}
      >
        <span>{children}</span>
        <span aria-hidden="true">
          <CaretGlyph direction="down" />
        </span>
      </PopoverTrigger>
      {createPortal(
        <PopoverContent size="s" width={compactOnly ? 'm' : 's'} align="start">
          <PopoverHeader>
            <PopoverTitle>{label}</PopoverTitle>
            <PopoverClose aria-label={closeLabel} />
          </PopoverHeader>
          <PopoverBody
            onClick={(event) => {
              const anchor = (event.target as Element).closest('a[href]');
              if (anchor && event.currentTarget.contains(anchor)) {
                const { nativeEvent } = event;
                const link = anchor as HTMLAnchorElement;
                afterDispatch(nativeEvent, link, () => {
                  if (link.isConnected && isSameContextClick(nativeEvent, link)) {
                    section.setOpen(false);
                  }
                });
              }
            }}
          >
            {section.navigation}
          </PopoverBody>
        </PopoverContent>,
        panelHost,
      )}
    </Popover>
  );
}
