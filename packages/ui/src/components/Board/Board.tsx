import { Children, Fragment, isValidElement, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { withoutOwnedAttributes } from '../../core/withoutOwnedAttributes.js';
import { hasSlotContent } from '../../internal/hasSlotContent.js';
import { Card } from '../Card/index.js';
import { StatusDot } from '../StatusDot/index.js';
import type { BoardCardProps, BoardColumnProps, BoardProps } from './types.js';
import { observeBoard } from './viewport.js';
import './board.css';

const owned = new Set([
  'role',
  'tabindex',
  'dangerouslysetinnerhtml',
  'data-unica-board-overflow',
  'data-unica-board-narrow',
  'data-unica-board-moving',
  'data-unica-board-order',
]);
const columnOwned = new Set([
  ...owned,
  'aria-label',
  'aria-labelledby',
  'data-unica-board-column',
  'data-unica-board-drop-disabled',
  'data-unica-board-drop-target',
]);
const cardOwned = new Set([
  ...owned,
  'children',
  'onclick',
  'onclickcapture',
  'data-unica-board-card',
  'data-unica-board-dragging',
  'data-unica-board-insert-before',
]);

function countCards(children: ReactNode): number {
  let count = 0;
  Children.forEach(children, (child) => {
    if (isValidElement<{ children?: ReactNode }>(child)) {
      count += child.type === Fragment ? countCards(child.props.children) : 1;
    }
  });
  return count;
}

/** A named strip of columns. Its ref points to the horizontal scroll owner. */
export function Board({ ref, className, ...props }: BoardProps): ReactElement {
  const port = useRef<HTMLDivElement>(null);
  const mergedRef = useMemo(() => mergeRefs(port, ref), [ref]);
  const [overflow, setOverflow] = useState(false);
  useIsoLayoutEffect(() => {
    if (port.current) {
      return observeBoard(port.current, setOverflow);
    }
  }, []);
  return (
    <div
      {...withoutOwnedAttributes(props, owned)}
      ref={mergedRef}
      className={cx('unica-board-strip unica-scrollbar', className)}
      role="group"
      tabIndex={overflow ? 0 : -1}
      data-unica-board-overflow={dataFlag(overflow)}
    />
  );
}

/** A labelled group with a count derived from its visible card children. */
export function BoardColumn({
  columnId,
  title,
  headingLevel = 3,
  children,
  empty,
  status,
  marker,
  dropDisabledReason,
  className,
  ...props
}: BoardColumnProps): ReactElement {
  const heading = useId();
  const Heading = `h${headingLevel}` as const;
  const count = countCards(children);
  return (
    <section
      {...withoutOwnedAttributes(props, columnOwned)}
      className={cx('unica-board-column', className)}
      aria-labelledby={heading}
      data-unica-board-column={columnId}
      data-unica-board-drop-disabled={dropDisabledReason?.trim() || undefined}
    >
      <Heading id={heading} className="unica-board-heading" tabIndex={-1}>
        {marker ?? (status && <StatusDot status={status} />)}
        <span className="unica-board-column-name">{title}</span>{' '}
        <span className="unica-board-count">{count}</span>
      </Heading>
      <div className="unica-board-stack">
        {children}
        {!count && hasSlotContent(empty) && <div className="unica-board-empty">{empty}</div>}
      </div>
    </section>
  );
}

/** An article with a passive or openable title and an independent action area. */
export function BoardCard({
  cardId,
  title,
  onOpen,
  context,
  actions,
  footer,
  className,
  ref,
  ...props
}: BoardCardProps): ReactElement {
  return (
    <Card asChild size="s" ref={ref}>
      <article
        {...withoutOwnedAttributes(props, cardOwned)}
        className={cx('unica-board-card', className)}
        data-unica-board-card={cardId}
      >
        {hasSlotContent(context) && <div className="unica-board-context">{context}</div>}
        {onOpen ? (
          <button
            type="button"
            className="unica-board-card-title"
            onClick={(event) => {
              if (!event.currentTarget.matches(':disabled')) {
                onOpen(event);
              }
            }}
          >
            {title}
          </button>
        ) : (
          <span className="unica-board-card-title">{title}</span>
        )}
        {hasSlotContent(footer) && <div className="unica-board-footer">{footer}</div>}
        {hasSlotContent(actions) && <div className="unica-board-card-actions">{actions}</div>}
      </article>
    </Card>
  );
}
