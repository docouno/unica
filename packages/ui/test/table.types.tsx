import { createRef } from 'react';
import {
  Table,
  TableCaption,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '../src/index.js';
import type {
  TableAlign,
  TableCellControl,
  TableHeadProps,
  TableRowProps,
  TableSize,
  TableSortDirection,
} from '../src/server.js';

const size: TableSize = 'm';
const align: TableAlign = 'end';
const sortDirection: TableSortDirection = 'ascending';
const control: TableCellControl = 'field';
const head: TableHeadProps = {
  onSort: (event) => {
    event.currentTarget.focus();
  },
  sortDirection,
  ref: createRef<HTMLTableCellElement>(),
  'data-source': 'app',
};
<TableContainer aria-label="Ledger" ref={createRef<HTMLDivElement>()}>
  <Table size={size} stickyHeader striped={undefined} ref={createRef<HTMLTableElement>()}>
    <TableCaption
      ref={(element) => {
        void element?.align;
      }}
      tabIndex={-1}
    >
      Ledger
    </TableCaption>
    <thead>
      <TableRow>
        <TableHead {...head} align={align}>
          Balance
        </TableHead>
      </TableRow>
    </thead>
    <tbody>
      <TableRow
        onContextMenu={(event) => {
          event.currentTarget.insertCell();
        }}
      >
        <TableHead scope="row">East</TableHead>
        <TableCell colSpan={2} headers="total" control={control} />
      </TableRow>
    </tbody>
  </Table>
</TableContainer>;
<TableContainer aria-labelledby="caption" />;
<TableHead scope="colgroup" colSpan={2} />;
<TableHead scope="rowgroup" rowSpan={3} />;
<TableHead sortDirection={undefined} onSort={undefined} />;

// @ts-expect-error A scrollable region needs an accessible name.
<TableContainer />;
// @ts-expect-error The scrollport owns Tab order.
<TableContainer aria-label="Accounts" tabIndex={0} />;
// @ts-expect-error Row headers have no sorting action.
<TableHead scope="row" onSort={() => {}} />;
// @ts-expect-error Group headers have no sort direction.
<TableHead scope="colgroup" onSort={() => {}} sortDirection="ascending" />;
// @ts-expect-error A sort direction requires a sorting action.
<TableHead sortDirection="ascending" />;
// @ts-expect-error Native aria-sort is owned by TableHead.
<TableHead aria-sort="ascending" />;
// @ts-expect-error A table row keeps its native role.
<TableRow role="button" />;
// @ts-expect-error Selection belongs to the checkbox.
<TableRow aria-selected />;
// @ts-expect-error A whole row cannot be activated by click.
<TableRow onClick={() => {}} />;
// @ts-expect-error Capture handlers cannot capture an entire row click.
<TableRow onClickCapture={() => {}} />;
// @ts-expect-error A row is outside the Tab sequence.
const tabStop: TableRowProps = { tabIndex: 0 };
void tabStop;
