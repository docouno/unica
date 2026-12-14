# Table

Use a native table when readers compare records across columns. A short reference can stand alone. For a wide or vertically bounded register, wrap the table in a named `TableContainer`. The application supplies the rows, their order, and any controls inside cells.

## A short reference

```tsx
import '@docouno/unica/styles.css';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@docouno/unica';

export function RetentionPolicy() {
  return (
    <Table size="s">
      <TableCaption>Retention by storage class</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Class</TableHead>
          <TableHead align="end">Days</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableHead scope="row">Standard</TableHead>
          <TableCell align="end">30</TableCell>
        </TableRow>
        <TableRow>
          <TableHead scope="row">Archive</TableHead>
          <TableCell align="end">365</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
```

## Parts

Each part forwards a React 19 `ref` and native attributes to its element. The parts reserve `role`, `aria-sort`, and `aria-selected` to preserve table semantics. Mix the parts with native markup when useful, for example a `colgroup`, multiple `tbody` groups, or cells with `colSpan`, `rowSpan`, and `headers`.

| Component | Renders / ref | Contract |
| --- | --- | --- |
| `Table` | `table` / `HTMLTableElement` | `size?: 's' \| 'm' \| 'l'` (default `'m'`), `striped?: boolean`, `stickyHeader?: boolean`. Both flags default to false. `s` stays compact for scalar tables, while `m` and `l` give multi-line cells, avatars, badges, and inline controls generous vertical breathing room. |
| `TableContainer` | `div` / `HTMLDivElement` | Supply `aria-label` or `aria-labelledby`. Set the available width or height with ordinary CSS. The container owns its region role, tab stop, and native `.unica-scrollbar` styling. |
| `TableCaption` | `caption` / `HTMLTableCaptionElement` | A visible caption names the table. Put it first. To name a table from a nearby heading, use `aria-labelledby` on the table. |
| `TableHeader`, `TableBody`, `TableFooter` | `thead`, `tbody`, `tfoot` / `HTMLTableSectionElement` | Group headings, records, and optional totals. |
| `TableRow` | `tr` / `HTMLTableRowElement` | `selected?: boolean` highlights a record. The row excludes `tabIndex`, `onClick`, and `onClickCapture`. Put actions on individually named checkboxes, links, or buttons in its cells. |
| `TableHead` | `th` / `HTMLTableCellElement` | `scope?: 'col' \| 'row' \| 'colgroup' \| 'rowgroup'` (default `'col'`). Column headers may take `onSort(event: MouseEvent<HTMLButtonElement>)` and `sortDirection?: 'none' \| 'ascending' \| 'descending'`. Group headers describe an actual row or column group. |
| `TableCell` | `td` / `HTMLTableCellElement` | `control="field"` fits a `default` or `ghost` Input or Select. `control="action"` fits a square ghost IconButton. Ordinary cells need neither. `variant="default"` controls keep their framed chrome inside cells; choose `variant="ghost"` explicitly for quiet borderless inline cell editing. |
| `TableHead`, `TableCell` | alignment | `align?: 'start' \| 'center' \| 'end'`, default `'start'`. Align quantities and their headings at the logical end in both reading directions. Trailing ghost `Button` and `IconButton` controls in ordinary end-aligned data cells optically compensate their inline-end padding to line up with the column heading while preserving hit targets and focus-ring clearance. In a trailing Flex group this adjustment follows the active breakpoint and applies only to a forward row. |

The package exports a `*Props` type for each component and the unions `TableSize`, `TableAlign`, `TableSortDirection`, and `TableCellControl`.

## A bounded register

This example keeps selection by stable ID across sorting. Activating the heading cycles through ascending, descending, and source order. For remote data, pass the direction that matches the displayed records after the request succeeds.

```tsx
import '@docouno/unica/styles.css';
import { useId, useState } from 'react';
import { Checkbox, Table, TableBody, TableCaption, TableCell, TableContainer, TableHead, TableHeader, TableRow, type TableSortDirection } from '@docouno/unica';

const services = [
  { id: 'relay', requests: 2440 },
  { id: 'gateway', requests: 9200 },
  { id: 'archive', requests: 120 },
];

const nextDirection: Record<TableSortDirection, TableSortDirection> = {
  none: 'ascending',
  ascending: 'descending',
  descending: 'none',
};

export function ServiceRegister() {
  const caption = useId();
  const [sort, setSort] = useState<TableSortDirection>('none');
  const [selected, setSelected] = useState<string[]>([]);
  const rows = sort === 'none' ? services : [...services].sort((a, b) =>
    sort === 'ascending' ? a.requests - b.requests : b.requests - a.requests
  );

  return (
    <>
      <TableContainer aria-labelledby={caption} style={{ maxBlockSize: '16rem' }}>
        <Table stickyHeader striped style={{ minInlineSize: '22rem' }}>
          <TableCaption id={caption}>Service traffic</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Select</TableHead>
              <TableHead>Service</TableHead>
              <TableHead
                align="end"
                sortDirection={sort}
                onSort={() => setSort(nextDirection[sort])}
              >
                Requests
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ id, requests }) => (
              <TableRow key={id} selected={selected.includes(id)}>
                <TableCell>
                  <Checkbox
                    aria-label={`Select ${id}`}
                    checked={selected.includes(id)}
                    onCheckedChange={(checked) =>
                      setSelected((ids) => checked ? [...ids, id] : ids.filter((value) => value !== id))
                    }
                  />
                </TableCell>
                <TableHead scope="row">{id}</TableHead>
                <TableCell align="end">{requests}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <p role="status">{sort === 'none' ? 'Source order' : `Requests, ${sort}`}</p>
    </>
  );
}
```

A sortable heading contains a native button. Use a readable label and keep other interactive elements in separate cells. Enter, Space, and click each report one sort intent. Focus stays on that button. Only the active header carries `aria-sort`. When an external control selects the order, a native `<th scope="col" aria-sort={direction}>` can identify the ordered column.

For bulk selection, put a named Checkbox in a header **data cell**. Compute checked and mixed against eligible records on the current page. Activating a mixed checkbox selects that whole range. Clearing the range preserves selection on other pages and on unavailable records. Keep record links and menus independently operable.

## Scrolling, focus, and surfaces

Column and column-group headings stay on one line, including the text and glyph in sortable headings. Regular cells and row or row-group headings can wrap. A named `TableContainer` keeps wide columns reachable by local horizontal scrolling.

A container with actual overflow on either axis becomes a named, keyboard-focusable region after layout. A fitting table stays in the ordinary reading order. Give focus outlines space at the edge of the container. Tab and Shift+Tab move between the native controls inside cells.

For a sticky header, place `Table` directly inside `TableContainer`. The entire header sticks while there is room beneath it for a baseline row (32/44/56 px at S/M/L, at least 48 px on touch-primary devices). A taller header or shorter viewport releases it into normal flow. Resizing can enable it again. The caption scrolls away, totals stay in flow, and the header travels with the columns during horizontal scrolling.

The opaque header matches the current canvas, Card, or overlay. Body focus is revealed below it. Menu, Select, [Combobox](combobox.md), and [Autocomplete](autocomplete.md) keep their panels open while part of the trigger or field is visible. When scrolling hides it entirely, the panel closes. Focus inside a Menu or Select panel moves to the scroll region. Escape from a visible Menu or Select panel returns focus to the trigger. A focused text editor keeps its focus and draft.

## Editing and result states

Give each embedded field its own label and native form attributes. Use `name` for submission. Uncontrolled editors restore their defaults on form reset. Reset application-owned drafts and selection in the form's reset handler. Sort buttons use `type="button"`. Field validation, read-only values, and disabled behavior follow the embedded component's contract. [Input](input.md) · [Select](select.md) · [Checkbox](checkbox.md)

Keep column headers in place during loading and mark the table `aria-busy`. Keep an empty `role="status"` outside the busy region and update its text when loading begins. Use placeholder rows for loading and a single spanning cell for a resolved empty state or a request error. When Retry removes its own button, focus a stable element such as the caption with `tabIndex={-1}`. Put pagination beside the scrollport so readers can change pages without horizontal scrolling. [Skeleton](skeleton.md) · [Empty](empty.md) · [Alert](alert.md) · [Pagination](pagination.md)
