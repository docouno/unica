import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { withoutOwnedAttributes } from '../../core/withoutOwnedAttributes.js';
import { CaretGlyph, CaretUpDownGlyph } from '../../internal/glyphs/index.js';
import type {
  TableBodyProps,
  TableCaptionProps,
  TableCellProps,
  TableFooterProps,
  TableHeaderProps,
  TableHeadProps,
  TableProps,
  TableRowProps,
} from './types.js';
import './table.css';

const semantics = new Set(['role', 'aria-sort', 'aria-selected']);
const rowOwned = new Set([...semantics, 'onclick', 'onclickcapture', 'tabindex']);

/** Presents records in a native table, with optional striping and a bounded sticky header. */
export function Table({
  size = 'm',
  striped,
  stickyHeader,
  className,
  ...props
}: TableProps): ReactElement {
  return (
    <table
      {...withoutOwnedAttributes(props, semantics)}
      className={cx('unica-table', className)}
      data-unica-table-size={size}
      data-unica-table-striped={dataFlag(striped)}
      data-unica-table-sticky-header={dataFlag(stickyHeader)}
    />
  );
}

/** Names the table with a native caption. */
export function TableCaption(props: TableCaptionProps): ReactElement {
  return <caption {...withoutOwnedAttributes(props, semantics)} />;
}

/** Groups the table's header rows. */
export function TableHeader(props: TableHeaderProps): ReactElement {
  return <thead {...withoutOwnedAttributes(props, semantics)} />;
}

/** Groups a set of related body rows. */
export function TableBody(props: TableBodyProps): ReactElement {
  return <tbody {...withoutOwnedAttributes(props, semantics)} />;
}

/** Groups totals and other footer rows. */
export function TableFooter(props: TableFooterProps): ReactElement {
  return <tfoot {...withoutOwnedAttributes(props, semantics)} />;
}

/** Represents one record and reflects its application-owned visual selection. */
export function TableRow({ selected, ...props }: TableRowProps): ReactElement {
  return (
    <tr
      {...withoutOwnedAttributes(props, rowOwned)}
      data-unica-table-selected={dataFlag(selected)}
    />
  );
}

/** Labels a column, row or group, with optional application-owned column sorting. */
export function TableHead({
  align,
  scope = 'col',
  sortDirection,
  onSort,
  children,
  ...props
}: TableHeadProps): ReactElement {
  const sortable = scope === 'col' && typeof onSort === 'function';
  const direction =
    sortable && (sortDirection === 'ascending' || sortDirection === 'descending')
      ? sortDirection
      : undefined;
  return (
    <th
      {...withoutOwnedAttributes(
        props,
        semantics,
        sortable ? 'dangerouslysetinnerhtml' : undefined,
      )}
      scope={scope}
      data-unica-table-align={align}
      data-unica-table-sortable={dataFlag(sortable)}
      aria-sort={direction}
    >
      {sortable ? (
        <button type="button" className="unica-table-sort" onClick={onSort}>
          <span>{children}</span>
          {direction ? (
            <CaretGlyph direction={direction === 'ascending' ? 'up' : 'down'} weight="bold" />
          ) : (
            <CaretUpDownGlyph />
          )}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

/** Holds a value or a compact field or action in a native data cell. */
export function TableCell({ align, control, ...props }: TableCellProps): ReactElement {
  return (
    <td
      {...withoutOwnedAttributes(props, semantics)}
      data-unica-table-align={align}
      data-unica-table-control={control}
    />
  );
}
