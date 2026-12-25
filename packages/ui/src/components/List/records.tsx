import { createContext, useContext, useId } from 'react';
import type { ReactElement, ReactNode, Context } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { CaretGlyph } from '../../internal/glyphs/index.js';
import { CollapsibleTrigger } from '../Collapsible/index.js';
import { ListItem, ListItemTitle } from './ListItem.js';
import { ListItemContent } from './ListItemContent.js';
import type { ListRecordProps, RecordSlots } from './types.js';
export const AlignActions: Context<boolean> = createContext(false);

function present(value: ReactNode): boolean {
  return Boolean(value) || value === 0;
}

function isolate(value: ReactNode): ReactNode {
  return typeof value === 'string' || typeof value === 'number' ? <bdi>{value}</bdi> : value;
}

export function RecordHeader({
  label,
  dragId,
  media,
  signal,
  meta,
  supporting,
  selection,
  actions,
  disclosure,
  href,
  current,
}: RecordSlots & {
  readonly disclosure?: boolean;
  readonly href?: string | undefined;
  readonly current?: boolean | undefined;
}): ReactElement {
  const id = useId();
  const move = dragId
    ? ({
        'data-unica-drag-id': dragId,
        'aria-keyshortcuts': 'Control+Space',
        draggable: false,
      } as const)
    : undefined;
  const alignActions = useContext(AlignActions);
  const description = [
    present(signal) && id + '-signal',
    present(meta) && id + '-meta',
    present(supporting) && id + '-support',
  ]
    .filter(Boolean)
    .join(' ');
  const summary = (
    <span className="unica-record-frame-summary">
      <span className="unica-record-frame-name" id={id}>
        {media && <span className="unica-record-frame-media">{media}</span>}
        <span>{isolate(label)}</span>
      </span>
      {present(signal) && (
        <span className="unica-record-frame-signal" id={id + '-signal'}>
          {isolate(signal)}
        </span>
      )}
      {present(meta) && (
        <span className="unica-record-frame-meta" id={id + '-meta'}>
          {isolate(meta)}
        </span>
      )}
    </span>
  );

  return (
    <div
      className="unica-record-frame-header"
      data-unica-record-frame-align-actions={dataFlag(alignActions)}
    >
      <div className="unica-record-frame-core">
        {selection && <div className="unica-record-frame-selection">{selection}</div>}
        <div className="unica-record-frame-main">
          {disclosure ? (
            <CollapsibleTrigger
              asChild
              aria-labelledby={id}
              aria-describedby={description || undefined}
            >
              <button type="button" className="unica-record-frame-title" {...move}>
                <CaretGlyph direction="down" className="unica-record-frame-caret" weight="bold" />
                {summary}
              </button>
            </CollapsibleTrigger>
          ) : typeof href === 'string' ? (
            <ListItemContent
              {...move}
              as="a"
              href={href}
              disclosure={!dragId}
              aria-current={current ? 'page' : undefined}
              className="unica-record-frame-link"
            >
              <ListItemTitle>{summary}</ListItemTitle>
            </ListItemContent>
          ) : (
            <div className="unica-record-frame-static" {...move} tabIndex={move ? 0 : undefined}>
              {summary}
            </div>
          )}
          {present(supporting) && (
            <div className="unica-record-frame-support" id={id + '-support'}>
              {isolate(supporting)}
            </div>
          )}
        </div>
      </div>
      {actions && <div className="unica-record-frame-actions">{actions}</div>}
    </div>
  );
}

/** A static or linked record with optional independent selection and actions. */
export function ListRecord({
  label,
  dragId,
  media,
  signal,
  meta,
  supporting,
  selection,
  actions,
  href,
  current,
  className,
  ...props
}: ListRecordProps): ReactElement {
  return (
    <ListItem {...props} className={cx('unica-record-frame-row', className)}>
      <div className="unica-record-frame-body">
        <RecordHeader
          {...{ label, dragId, media, signal, meta, supporting, selection, actions, href, current }}
        />
      </div>
    </ListItem>
  );
}
