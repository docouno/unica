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
import { createContext, useContext, useId } from 'react';
import type { ReactElement, ReactNode } from 'react';
import './disclosure-list.css';

const RowSize = createContext<'s' | 'm'>('m');

type FrameProps = ListProps & {
  readonly dividers?: never;
  readonly markers?: never;
  readonly reserveLeading?: never;
  readonly size?: never;
};

interface RecordSlots {
  readonly label: ReactNode;
  readonly selection?: ReactNode;
  readonly meta?: ReactNode;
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

export function DisclosureList({ className, ...props }: FrameProps): ReactElement {
  return (
    <List
      {...props}
      className={['record-frame-preview', className].filter(Boolean).join(' ')}
      markers={false}
      size={useContext(RowSize)}
    />
  );
}

function RecordHeader({
  selection,
  title,
  meta,
  actions,
}: Omit<RecordSlots, 'label'> & {
  readonly title: ReactNode;
}): ReactElement {
  const hasMeta = Boolean(meta) || meta === 0;
  return (
    <div className="record-frame-preview-header">
      <div className="record-frame-preview-main">
        {selection && <div className="record-frame-preview-selection">{selection}</div>}
        {title}
      </div>
      {(hasMeta || actions) && (
        <div className="record-frame-preview-tail">
          {hasMeta && (
            <div className="record-frame-preview-meta">
              {typeof meta === 'string' ? <bdi>{meta}</bdi> : meta}
            </div>
          )}
          {actions && <div className="record-frame-preview-actions">{actions}</div>}
        </div>
      )}
    </div>
  );
}

export function CollapsibleRow({
  label,
  selection,
  meta,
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
  const labelId = useId();
  const metaId = useId();
  const hasMeta = Boolean(meta) || meta === 0;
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
          selection={selection}
          actions={actions}
          title={
            <CollapsibleTrigger
              className="record-frame-preview-title"
              aria-labelledby={labelId}
              aria-describedby={hasMeta ? metaId : undefined}
            >
              <span className="record-frame-preview-summary">
                <span className="record-frame-preview-name" id={labelId}>
                  {typeof label === 'string' ? <bdi>{label}</bdi> : label}
                </span>
                {hasMeta && (
                  <span className="record-frame-preview-meta" id={metaId}>
                    {typeof meta === 'string' ? <bdi>{meta}</bdi> : meta}
                  </span>
                )}
              </span>
            </CollapsibleTrigger>
          }
        />
        <CollapsibleContent padded={false}>
          <RowSize value="s">
            <div className="record-frame-preview-details">{children}</div>
          </RowSize>
        </CollapsibleContent>
      </Collapsible>
    </ListItem>
  );
}

export function RecordFrameItem({
  label,
  selection,
  meta,
  actions,
  href,
  current = false,
}: RecordSlots & { readonly href?: string; readonly current?: boolean }): ReactElement {
  return (
    <ListItem className="record-frame-preview-row">
      <div className="record-frame-preview-body">
        <RecordHeader
          selection={selection}
          meta={meta}
          actions={actions}
          title={
            href ? (
              <ListItemContent
                as="a"
                href={href}
                aria-current={current ? 'page' : undefined}
                className="record-frame-preview-link"
              >
                <ListItemTitle>{label}</ListItemTitle>
              </ListItemContent>
            ) : (
              <ListItemContent className="record-frame-preview-label">
                <ListItemTitle>{label}</ListItemTitle>
              </ListItemContent>
            )
          }
        />
      </div>
    </ListItem>
  );
}
