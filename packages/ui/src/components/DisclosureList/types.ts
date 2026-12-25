import type { ReactNode } from 'react';
import type { CollapsibleProps } from '../Collapsible/index.js';
import type { ListItemProps, ListProps } from '../List/index.js';
import type { RecordSlots } from '../List/types.js';
export type DisclosureListProps = ListProps & {
  readonly dividers?: never;
  readonly markers?: never;
  readonly reserveLeading?: never;
  readonly size?: never;
  readonly framed?: never;
  readonly branches?: boolean | undefined;
  readonly alignActions?: boolean | undefined;
};

export type CollapsibleRowProps = Omit<ListItemProps, 'children' | 'aria-expanded'> &
  RecordSlots &
  Pick<CollapsibleProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'disabled' | 'lazyMount'> & {
    readonly children: ReactNode;
  };
