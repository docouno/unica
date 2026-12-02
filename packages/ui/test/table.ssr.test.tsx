// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import {
  Table,
  TableCaption,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '../src/index.js';

it('renders native groups and cells before scroll measurements are available', () => {
  const html = renderToString(
    <TableContainer aria-labelledby="accounts" id="viewport">
      <Table stickyHeader>
        <TableCaption id="accounts">Accounts</TableCaption>
        <colgroup>
          <col span={2} />
        </colgroup>
        <thead>
          <tr>
            <TableHead colSpan={2} scope="colgroup">
              Region
            </TableHead>
          </tr>
        </thead>
        <tbody>
          <TableRow>
            <TableHead scope="row">East</TableHead>
            <TableCell>
              <a href="/east">Open</a>
            </TableCell>
          </TableRow>
        </tbody>
      </Table>
    </TableContainer>,
  );
  expect(typeof document).toBe('undefined');
  expect(html).toMatch(
    /^<div [^>]*><table [^>]*><caption id="accounts">Accounts<\/caption><colgroup>/,
  );
  expect(html).toContain('<thead><tr><th colSpan="2" scope="colgroup">Region</th></tr></thead>');
  expect(html).toContain(
    '<tbody><tr><th scope="row">East</th><td><a href="/east">Open</a></td></tr></tbody>',
  );
  expect(html).not.toMatch(/role=|tabindex=|aria-labelledby=|aria-sort=|<button/i);
});
