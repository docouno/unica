import type { ComponentPropsWithRef, MouseEvent, Ref } from 'react';
import type { SIZE, TEXT_ALIGN } from '../../consts.js';
import type { DataAttributeValue } from '../../core/passiveRoot.js';
import type { TABLE_CELL_CONTROL, TABLE_SORT_DIRECTION } from './consts.js';

export type TableSize = (typeof SIZE)['s' | 'm' | 'l'];
export type TableAlign = keyof typeof TEXT_ALIGN;
export type TableSortDirection = keyof typeof TABLE_SORT_DIRECTION;
export type TableCellControl = keyof typeof TABLE_CELL_CONTROL;

type PartTag = 'table' | 'caption' | 'thead' | 'tbody' | 'tfoot' | 'tr' | 'th' | 'td' | 'div';
type NativeSemantics = 'role' | 'aria-selected' | 'aria-sort';
type NativePart<Tag extends PartTag, Reserved extends string = never> = Omit<
  ComponentPropsWithRef<Tag>,
  NativeSemantics | Reserved
> & {
  readonly [Key in NativeSemantics | Reserved]?: never;
} & {
  readonly [name: `data-${string}`]: DataAttributeValue;
};

export interface TableProps extends NativePart<'table'> {
  readonly size?: TableSize | undefined;
  readonly striped?: boolean | undefined;
  readonly stickyHeader?: boolean | undefined;
}

export type TableContainerProps = NativePart<'div', 'tabIndex'> &
  ({ readonly 'aria-label': string } | { readonly 'aria-labelledby': string });

export type TableHeaderProps = NativePart<'thead'>;
export type TableBodyProps = NativePart<'tbody'>;
export type TableFooterProps = NativePart<'tfoot'>;

export interface TableCaptionProps extends Omit<NativePart<'caption'>, 'ref'> {
  readonly ref?: Ref<HTMLTableCaptionElement> | undefined;
}

export interface TableRowProps extends NativePart<'tr', 'onClick' | 'onClickCapture' | 'tabIndex'> {
  readonly selected?: boolean | undefined;
}

export type TableHeadProps = Omit<NativePart<'th'>, 'align' | 'scope'> & {
  readonly align?: TableAlign | undefined;
} & (
    | {
        readonly scope?: 'col' | 'row' | 'colgroup' | 'rowgroup' | undefined;
        readonly onSort?: undefined;
        readonly sortDirection?: undefined;
      }
    | {
        readonly scope?: 'col' | undefined;
        readonly onSort: (event: MouseEvent<HTMLButtonElement>) => void;
        readonly sortDirection?: TableSortDirection | undefined;
        readonly dangerouslySetInnerHTML?: never;
      }
  );

export interface TableCellProps extends Omit<NativePart<'td'>, 'align'> {
  readonly align?: TableAlign | undefined;
  readonly control?: TableCellControl | undefined;
}
