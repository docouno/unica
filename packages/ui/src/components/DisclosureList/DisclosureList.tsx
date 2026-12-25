import { createContext, useContext } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { Collapsible, CollapsibleContent } from '../Collapsible/index.js';
import { List, ListItem } from '../List/index.js';
import { AlignActions, RecordHeader } from '../List/records.js';
import type { DisclosureListProps, CollapsibleRowProps } from './types.js';
import './disclosure-list.css';

const RowSize = createContext<'s' | 'm'>('m');
/** A framed list of independent disclosures and ordinary records. */
export function DisclosureList({
  branches,
  alignActions = false,
  children,
  className,
  ...props
}: DisclosureListProps): ReactElement {
  const size = useContext(RowSize);
  return (
    <List
      {...props}
      className={className}
      framed
      data-unica-record-frame-branches={dataFlag(branches)}
      data-unica-record-frame-align-actions={dataFlag(alignActions)}
      markers={false}
      data-unica-record-frame-nested={dataFlag(size === 's')}
      size={size}
    >
      <AlignActions value={alignActions}>{children}</AlignActions>
    </List>
  );
}

/** One disclosure with sibling selection, actions and retained form controls. */
export function CollapsibleRow({
  label,
  dragId,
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
  lazyMount,
  children,
  className,
  ...props
}: CollapsibleRowProps): ReactElement {
  const size = useContext(RowSize);
  return (
    <ListItem {...props} className={cx('unica-record-frame-row', className)}>
      <Collapsible
        className="unica-record-frame-body"
        size={size}
        disabled={disabled}
        lazyMount={lazyMount}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
      >
        <RecordHeader
          disclosure
          {...{ label, dragId, selection, media, signal, meta, supporting, actions }}
        />
        <CollapsibleContent padded={false} className="unica-record-frame-panel">
          <RowSize value="s">
            <AlignActions value={false}>
              <div className="unica-record-frame-details">{children}</div>
            </AlignActions>
          </RowSize>
        </CollapsibleContent>
      </Collapsible>
    </ListItem>
  );
}
