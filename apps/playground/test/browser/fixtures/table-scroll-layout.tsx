import type { JSX } from 'react';
import { Table, TableContainer } from '@docouno/unica';

export default function TableScrollLayout(): JSX.Element {
  return (
    <section id="layout">
      <TableContainer
        aria-label="Chart"
        style={{ width: 500, height: 100, scrollbarWidth: 'none' }}
      >
        <Table style={{ tableLayout: 'fixed' }}>
          <tbody>
            <tr>
              <td>
                <img alt="" id="chart" height={10} style={{ display: 'block', maxWidth: 'none' }} />
              </td>
            </tr>
          </tbody>
        </Table>
      </TableContainer>
      <TableContainer aria-label="Comparison" style={{ width: 400 }}>
        <Table style={{ width: 1000, tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: 'var(--leading-column, 100px)' }} />
            <col style={{ width: 160 }} />
            <col />
          </colgroup>
          <tbody>
            <tr>
              <td>Source</td>
              <td>
                <button type="button">Compare</button>
              </td>
              <td>Revised</td>
            </tr>
          </tbody>
        </Table>
      </TableContainer>
    </section>
  );
}
