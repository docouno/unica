import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import { Card, StatusDot, type StatusDotStatus } from '@docouno/unica';
import { useBoardMove, type MoveCard } from './board-move.js';
import './board.css';

type HostProps = HTMLAttributes<HTMLElement> & {
  [key: `data-${string}`]: string | undefined;
};

export interface BoardColumnProps {
  id: string;
  title: string;
  status?: StatusDotStatus;
  dropDisabledReason?: string;
  cards: readonly ReactElement[];
  empty?: ReactNode;
  sectionProps?: HostProps;
  marker?: ReactNode;
}

export function BoardColumn({
  id,
  title,
  status,
  dropDisabledReason,
  cards,
  empty,
  sectionProps,
  marker,
}: BoardColumnProps): ReactElement {
  const titleId = useId();
  return (
    <section
      {...sectionProps}
      className="board-column"
      aria-labelledby={titleId}
      data-board-column={id}
      data-drop-disabled={dropDisabledReason}
    >
      <h3 id={titleId} className="board-heading">
        {marker ?? (status && <StatusDot status={status} />)}
        <span className="board-column-name">{title}</span>
        <span className="board-count">{cards.length}</span>
      </h3>
      <div className="board-stack">
        {cards}
        {!cards.length && empty && <div className="board-empty">{empty}</div>}
      </div>
    </section>
  );
}

export function BoardCard({
  title,
  articleProps,
  cardId,
  onOpen,
  actions,
  context,
  footer,
}: {
  title: ReactNode;
  articleProps?: HostProps;
  cardId?: string | undefined;
  onOpen?: () => void;
  actions?: ReactNode;
  context?: ReactNode;
  footer?: ReactNode;
}): ReactElement {
  return (
    <Card asChild size="s">
      <article {...articleProps} className="board-card" data-board-card={cardId}>
        {(context || context === 0) && <div className="board-context">{context}</div>}
        {onOpen ? (
          <button type="button" className="board-card-title" onClick={onOpen}>
            {title}
          </button>
        ) : (
          <span className="board-card-title">{title}</span>
        )}
        {(footer || footer === 0) && <div className="board-footer">{footer}</div>}
        {actions && <div className="board-card-actions">{actions}</div>}
      </article>
    </Card>
  );
}

function alignColumn(node: HTMLDivElement, column: Element): void {
  const rtl = getComputedStyle(node).direction === 'rtl';
  const bounds = node.getBoundingClientRect();
  const target = column.getBoundingClientRect();
  const scale = bounds.width / node.offsetWidth || 1;
  const delta = rtl ? target.right - bounds.right : target.left - bounds.left;
  node.scrollBy({ left: delta / scale, behavior: 'instant' });
}

export function Board({
  label,
  columns,
  subject,
  onMove,
  order = 'sorted',
}: {
  label: string;
  order?: 'manual' | 'sorted';
  onMove?: MoveCard | undefined;
  columns: readonly BoardColumnProps[];
  subject?: { readonly 'data-wb-subject'?: '' } | undefined;
}): ReactElement {
  const strip = useRef<HTMLDivElement>(null);
  const { preview, start, dragged } = useBoardMove(onMove, order);
  const placed = useRef(false);
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => {
    const node = strip.current;
    if (!node) {
      return;
    }
    const update = () => {
      if (!placed.current && node.clientWidth > 0) {
        placed.current = true;
        const first = columns.findIndex((column) => column.cards.length > 0);
        const target = node.children[first];
        if (node.clientWidth <= 500 && first > 0 && target) {
          alignColumn(node, target);
        }
      }
      const heading = node.querySelector('h3');
      if (heading) {
        node.style.setProperty('--board-sticky-height', heading.offsetHeight + 'px');
      }
      setOverflow(node.scrollWidth > node.clientWidth);
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(node);
    for (const child of node.querySelectorAll('.board-column, .board-heading')) {
      observer?.observe(child);
    }
    return () => observer?.disconnect();
  }, [columns]);

  return (
    <div {...subject} className="board-root">
      <div
        className="board-strip unica-scrollbar"
        ref={strip}
        role="group"
        aria-label={label}
        tabIndex={overflow ? 0 : undefined}
        data-order={order}
        data-overflow={overflow || undefined}
        onPointerDown={start}
        onClickCapture={(event) => {
          if (dragged.current && event.detail > 0) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {columns.map((column) => (
          <BoardColumn key={column.id} {...column} />
        ))}
      </div>
      {onMove && (
        <div className="board-preview" ref={preview} popover="manual" aria-hidden="true" inert />
      )}
    </div>
  );
}
