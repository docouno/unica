import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  List,
  ListItem,
  ListItemContent,
  ListItemTitle,
} from '@docouno/unica';
import type { CollapsibleProps, ListItemProps, ListProps } from '@docouno/unica';
import { CaretDownIcon } from '@phosphor-icons/react/ssr';
import { createContext, useContext, useId } from 'react';
import type { ReactElement, ReactNode } from 'react';
import './disclosure-list.css';

const AlignActions = createContext(false);
const RowSize = createContext<'s' | 'm'>('m');

type FrameProps = ListProps & {
  readonly dividers?: never;
  readonly markers?: never;
  readonly reserveLeading?: never;
  readonly size?: never;
  readonly branches?: boolean;
  readonly alignActions?: boolean;
};

interface RecordSlots {
  readonly label: ReactNode;
  readonly media?: ReactNode;
  readonly signal?: ReactNode;
  readonly meta?: ReactNode;
  readonly supporting?: ReactNode;
  readonly selection?: ReactNode;
  readonly actions?: ReactNode;
}

interface CollapsibleRowProps
  extends Omit<ListItemProps, 'children' | 'aria-expanded'>, RecordSlots {
  readonly children?: ReactNode;
  readonly open?: CollapsibleProps['open'];
  readonly defaultOpen?: CollapsibleProps['defaultOpen'];
  readonly onOpenChange?: CollapsibleProps['onOpenChange'];
  readonly disabled?: CollapsibleProps['disabled'];
}

export function DisclosureList({
  branches,
  alignActions = false,
  children,
  className,
  ...props
}: FrameProps): ReactElement {
  const size = useContext(RowSize);
  return (
    <List
      {...props}
      className={['record-frame-preview', className].filter(Boolean).join(' ')}
      data-branches={branches || undefined}
      data-align-actions={alignActions || undefined}
      markers={false}
      data-nested={size === 's' || undefined}
      size={size}
    >
      <AlignActions value={alignActions}>{children}</AlignActions>
    </List>
  );
}

function present(value: ReactNode): boolean {
  return Boolean(value) || value === 0;
}

function isolate(value: ReactNode): ReactNode {
  return typeof value === 'string' || typeof value === 'number' ? <bdi>{value}</bdi> : value;
}

function RecordHeader({
  label,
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
  readonly href?: string;
  readonly current?: boolean;
}): ReactElement {
  const id = useId();
  const alignActions = useContext(AlignActions);
  const description = [
    present(signal) && id + '-signal',
    present(meta) && id + '-meta',
    present(supporting) && id + '-support',
  ]
    .filter(Boolean)
    .join(' ');
  const summary = (
    <span className="record-frame-preview-summary">
      <span className="record-frame-preview-name" id={id}>
        {media && <span className="record-frame-preview-media">{media}</span>}
        <span>{isolate(label)}</span>
      </span>
      {present(signal) && (
        <span className="record-frame-preview-signal" id={id + '-signal'}>
          {isolate(signal)}
        </span>
      )}
      {present(meta) && (
        <span className="record-frame-preview-meta" id={id + '-meta'}>
          {isolate(meta)}
        </span>
      )}
    </span>
  );

  return (
    <div className="record-frame-preview-header" data-align-actions={alignActions || undefined}>
      <div className="record-frame-preview-core">
        {selection && <div className="record-frame-preview-selection">{selection}</div>}
        <div className="record-frame-preview-main">
          {disclosure ? (
            <CollapsibleTrigger
              asChild
              aria-labelledby={id}
              aria-describedby={description || undefined}
            >
              <button type="button" className="record-frame-preview-title">
                <CaretDownIcon
                  className="record-frame-preview-caret"
                  weight="bold"
                  aria-hidden="true"
                />
                {summary}
              </button>
            </CollapsibleTrigger>
          ) : href ? (
            <ListItemContent
              as="a"
              href={href}
              aria-current={current ? 'page' : undefined}
              className="record-frame-preview-link"
            >
              <ListItemTitle>{summary}</ListItemTitle>
            </ListItemContent>
          ) : (
            <div className="record-frame-preview-static">{summary}</div>
          )}
          {present(supporting) && (
            <div className="record-frame-preview-support" id={id + '-support'}>
              {isolate(supporting)}
            </div>
          )}
        </div>
      </div>
      {actions && <div className="record-frame-preview-actions">{actions}</div>}
    </div>
  );
}

export function CollapsibleRow({
  label,
  selection,
  media,
  signal,
  meta,
  supporting,
  actions,
  disabled,
  open,
  defaultOpen,
  onOpenChange,
  children,
  className,
  ...props
}: CollapsibleRowProps): ReactElement {
  const size = useContext(RowSize);
  return (
    <ListItem
      {...props}
      className={['record-frame-preview-row', className].filter(Boolean).join(' ')}
    >
      <Collapsible
        className="record-frame-preview-body"
        size={size}
        disabled={disabled}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
      >
        <RecordHeader
          disclosure
          {...{ label, selection, media, signal, meta, supporting, actions }}
        />
        <CollapsibleContent padded={false} className="record-frame-preview-panel">
          <RowSize value="s">
            <div className="record-frame-preview-details">{children}</div>
          </RowSize>
        </CollapsibleContent>
      </Collapsible>
    </ListItem>
  );
}

export function RecordFrameItem(
  props: RecordSlots & { readonly href?: string; readonly current?: boolean },
): ReactElement {
  return (
    <ListItem className="record-frame-preview-row">
      <div className="record-frame-preview-body">
        <RecordHeader {...props} />
      </div>
    </ListItem>
  );
}
