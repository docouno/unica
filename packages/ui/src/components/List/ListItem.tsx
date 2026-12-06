import type { ReactElement, ReactNode } from 'react';
import { cx } from '../../core/cx.js';
import type {
  ListItemActionsProps,
  ListItemDescriptionProps,
  ListItemMediaProps,
  ListItemMetaProps,
  ListItemProps,
  ListItemTitleProps,
} from './types.js';
import './list.css';

function isolateText(children: ReactNode): ReactNode {
  return typeof children === 'string' ? <bdi>{children}</bdi> : children;
}

/** One native list item containing prose or a record and its independent actions. */
export function ListItem({ children, className, ...props }: ListItemProps): ReactElement {
  if (props.dangerouslySetInnerHTML !== undefined) {
    throw new Error('ListItem requires ordinary children.');
  }
  return (
    <li {...props} className={cx('unica-list-item', className)} role={undefined}>
      <div className="unica-list-item-layout">{children}</div>
    </li>
  );
}

/** Leading icon, avatar, or status visual in a record. */
export function ListItemMedia({ className, ...props }: ListItemMediaProps): ReactElement {
  return <span {...props} className={cx('unica-list-item-media', className)} />;
}

/** Primary label for a record, including the default accessible name of an action. */
export function ListItemTitle({ children, className, ...props }: ListItemTitleProps): ReactElement {
  return (
    <span {...props} className={cx('unica-list-item-title', className)}>
      {isolateText(children)}
    </span>
  );
}

/** Supporting text, also used as the description of an interactive main area. */
export function ListItemDescription({
  children,
  className,
  ...props
}: ListItemDescriptionProps): ReactElement {
  return (
    <span {...props} className={cx('unica-list-item-description', className)}>
      {isolateText(children)}
    </span>
  );
}

/** Passive trailing metadata (timestamps, counts, or status badges) inside record content. */
export function ListItemMeta({ children, className, ...props }: ListItemMetaProps): ReactElement {
  return (
    <span {...props} className={cx('unica-list-item-meta', className)}>
      {isolateText(children)}
    </span>
  );
}

/** Independent controls or trailing content following the main area of a record. */
export function ListItemActions({
  children,
  className,
  ...props
}: ListItemActionsProps): ReactElement {
  return (
    <div {...props} className={cx('unica-list-item-actions', className)}>
      {isolateText(children)}
    </div>
  );
}
