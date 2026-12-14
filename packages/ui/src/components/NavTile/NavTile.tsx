import { useId, useRef } from 'react';
import type { ReactElement } from 'react';
import { Slot } from '../../core/Slot.js';
import { requireAnchorHost, secureRel } from '../../core/anchor.js';
import { cx } from '../../core/cx.js';
import { descriptionIds } from '../../core/description.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { hasSlotContent } from '../../internal/hasSlotContent.js';
import { Text } from '../Text/index.js';
import type { NavTileGroupProps, NavTileProps } from './types.js';
import './nav-tile.css';

/** Reveal the active link within the row without scrolling the surrounding page. */
function observeRow(list: HTMLUListElement): () => void {
  const view = list.ownerDocument.defaultView;
  const reveal = (): void => {
    if (list.scrollWidth <= list.clientWidth) {
      return;
    }
    const link =
      list.querySelector('.unica-nav-tile:focus') ??
      list.querySelector('.unica-nav-tile[aria-current="page"]');
    if (!link || !link.getClientRects().length) {
      return;
    }
    const item = link.getBoundingClientRect();
    const row = list.getBoundingClientRect();
    if (item.left < row.left || item.right > row.right) {
      list.scrollLeft += (item.left + item.right - row.left - row.right) / 2;
    }
  };
  const resize = view?.ResizeObserver && new view.ResizeObserver(reveal);
  resize?.observe(list);
  const changes = view?.MutationObserver && new view.MutationObserver(reveal);
  changes?.observe(list, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ['aria-current', 'hidden'],
  });
  reveal();
  return () => {
    resize?.disconnect();
    changes?.disconnect();
  };
}

/** Groups related destinations under a named navigation landmark. */
export function NavTileGroup({
  label,
  compact,
  children,
  className,
  'aria-label': ariaLabel,
  ...props
}: NavTileGroupProps): ReactElement {
  const list = useRef<HTMLUListElement>(null);
  useIsoLayoutEffect(() => {
    if (compact && list.current) {
      return observeRow(list.current);
    }
  }, [compact]);
  return (
    <nav
      {...props}
      aria-label={ariaLabel ?? label}
      data-unica-compact={compact}
      className={cx('unica-nav-tile-group', className)}
    >
      <ul ref={list} role="list" className="unica-nav-tile-list">
        {children}
      </ul>
    </nav>
  );
}

/** Renders one full-tile link with an optional description and a passive leading icon. */
export function NavTile({
  title,
  leading,
  detail,
  asChild,
  children,
  href,
  className,
  ref,
  'aria-current': current,
  'aria-describedby': describedBy,
  ...props
}: NavTileProps): ReactElement {
  const titleId = useId();
  const detailId = useId();
  const child = asChild ? requireAnchorHost(children, false, 'NavTile') : undefined;
  if (!asChild && typeof href !== 'string') {
    throw new Error('NavTile requires a string href or an asChild destination.');
  }

  const hasDetail = hasSlotContent(detail);
  const target = child?.props.target ?? props.target;
  const rel = child?.props.rel ?? props.rel;
  const descriptions = descriptionIds(
    [child?.props['aria-describedby'], describedBy, hasDetail ? detailId : undefined].join(' '),
  );
  const owned = {
    role: undefined,
    'aria-disabled': undefined,
    'aria-label': undefined,
    'aria-labelledby': titleId,
    'aria-describedby': descriptions.join(' ') || undefined,
    'aria-current': current ?? child?.props['aria-current'],
    rel: target?.toLowerCase() === '_blank' ? secureRel(rel) : rel,
  };
  const linkClass = cx('unica-nav-tile', className);
  const content = (
    <>
      <span className="unica-nav-tile-leading" aria-hidden="true" inert>
        {leading}
      </span>
      <span className="unica-nav-tile-copy">
        <Text
          className="unica-nav-tile-title"
          id={titleId}
          as="span"
          size="body-s"
          weight="semibold"
        >
          {title}
        </Text>
        {hasDetail && (
          <Text className="unica-nav-tile-detail" id={detailId} as="span" size="caption-l">
            {detail}
          </Text>
        )}
      </span>
    </>
  );

  return (
    <li className="unica-nav-tile-item">
      {child ? (
        <Slot<HTMLAnchorElement>
          {...props}
          ref={ref}
          className={linkClass}
          slotOwned={owned}
          slotContent={content}
        >
          {child}
        </Slot>
      ) : (
        <a {...props} {...owned} href={href} ref={ref} className={linkClass}>
          {content}
        </a>
      )}
    </li>
  );
}
