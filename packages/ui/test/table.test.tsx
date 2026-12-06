import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import postcss from 'postcss';
import type { MouseEvent, ReactElement, RefCallback } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import {
  Checkbox,
  Input,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '../src/index.js';
import type { TableHeadProps, TableRowProps, TableSortDirection } from '../src/index.js';

afterEach(cleanup);

it('hydrates the server table in place and forwards each part ref with its cleanup', () => {
  const mounted = new Map<string, Element>();
  const cleanups: string[] = [];
  const part =
    (tag: string): RefCallback<HTMLElement> =>
    (node) => {
      if (node) {
        expect(node.localName).toBe(tag);
        mounted.set(tag, node);
        return () => {
          cleanups.push(tag);
        };
      }
    };
  const registry = (
    <TableContainer ref={part('div')} aria-label="Registry">
      <Table ref={part('table')}>
        <TableCaption ref={part('caption')} tabIndex={-1}>
          Accounts
        </TableCaption>
        <colgroup>
          <col span={2} />
        </colgroup>
        <TableHeader ref={part('thead')}>
          <TableRow ref={part('tr')}>
            <TableHead ref={part('th')} colSpan={2}>
              Region
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody ref={part('tbody')}>
          <tr>
            <TableHead scope="row">East</TableHead>
            <TableCell ref={part('td')}>8</TableCell>
          </tr>
        </TableBody>
        <tbody hidden>
          <tr>
            <td colSpan={2}>Retired</td>
          </tr>
        </tbody>
        <TableFooter ref={part('tfoot')}>
          <tr>
            <td colSpan={2}>Total: 8</td>
          </tr>
        </TableFooter>
      </Table>
    </TableContainer>
  );
  const host = document.createElement('div');
  host.innerHTML = renderToString(registry);
  const original = host.querySelector('table');
  document.body.append(host);
  const recover = vi.fn();
  const { unmount } = render(registry, {
    container: host,
    hydrate: true,
    onRecoverableError: recover,
  });
  expect(recover).not.toHaveBeenCalled();
  expect(mounted.get('table')).toBe(original);
  expect(Array.from(original!.children, (child) => child.localName)).toEqual([
    'caption',
    'colgroup',
    'thead',
    'tbody',
    'tbody',
    'tfoot',
  ]);
  expect(mounted.size).toBe(9);
  expect(screen.getByRole('rowheader', { name: 'East' }).getAttribute('scope')).toBe('row');
  expect(screen.getByRole('table', { name: 'Accounts' })).toBe(original);
  expect(screen.queryByRole('region')).toBeNull();
  unmount();
  expect(cleanups.sort()).toEqual([...mounted.keys()].sort());
});

it('emits one sort intent, leaving the button, direction and records under their existing owners', () => {
  const sort = vi.fn((event: MouseEvent<HTMLButtonElement>) => event.currentTarget);
  const submit = vi.fn();
  function registry(direction: TableSortDirection, values: readonly number[]): ReactElement {
    return (
      <form onSubmit={submit}>
        <Table>
          <TableHeader>
            <tr>
              <TableHead onSort={sort} sortDirection={direction}>
                Count
              </TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {values.map((value) => (
              <tr key={value}>
                <td>{value}</td>
              </tr>
            ))}
          </TableBody>
        </Table>
      </form>
    );
  }
  const { container, rerender } = render(registry('none', [8, 3]));
  const button = screen.getByRole('button', { name: 'Count' });
  const head = screen.getByRole('columnheader');
  const idleCaret = button.querySelector('svg')!.outerHTML;
  button.focus();
  fireEvent.click(button);
  expect(sort).toHaveBeenCalledTimes(1);
  expect(sort).toHaveLastReturnedWith(button);
  expect(submit).not.toHaveBeenCalled();
  expect(head.hasAttribute('aria-sort')).toBe(false);
  expect(button.querySelector('svg')!.outerHTML).toBe(idleCaret);
  expect(Array.from(container.querySelectorAll('td'), (cell) => cell.textContent)).toEqual([
    '8',
    '3',
  ]);
  rerender(registry('ascending', [3, 8]));
  expect(head.getAttribute('aria-sort')).toBe('ascending');
  expect(button.querySelector('svg')!.outerHTML).not.toBe(idleCaret);
  expect(screen.getByRole('button', { name: 'Count' })).toBe(button);
  expect(document.activeElement).toBe(button);
  expect(container.querySelector('td')!.textContent).toBe('3');
  rerender(registry('descending', [8, 3]));
  expect(head.getAttribute('aria-sort')).toBe('descending');
  expect(document.activeElement).toBe(button);
  expect(sort).toHaveBeenCalledTimes(1);
});

it('keeps native row semantics and child actions while allowing context-menu trigger events', () => {
  const onClick = vi.fn();
  const onClickCapture = vi.fn();
  const onContextMenu = vi.fn();
  const onKeyDown = vi.fn();
  const onPointerDown = vi.fn();
  const row = {
    onClick,
    onClickCapture,
    ROLE: 'button',
    TABINDEX: 0,
    'aria-selected': true,
  } as unknown as TableRowProps;
  const sort = vi.fn();
  const invalidHead = {
    onSort: sort,
    sortDirection: 'ascending',
    'aria-sort': 'ascending',
    scope: 'row',
  } as unknown as TableHeadProps;
  const missingHandler = {
    sortDirection: 'descending',
    'aria-sort': 'ascending',
  } as unknown as TableHeadProps;
  render(
    <table>
      <thead>
        <tr>
          <TableHead {...missingHandler} colSpan={2}>
            Accounts
          </TableHead>
        </tr>
      </thead>
      <tbody>
        <TableRow
          {...row}
          selected
          data-record="east"
          onContextMenu={onContextMenu}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
        >
          <TableHead {...invalidHead}>East</TableHead>
          <TableCell>
            <Checkbox aria-label="Select east" />
          </TableCell>
        </TableRow>
      </tbody>
    </table>,
  );
  const rowHeader = screen.getByRole('rowheader', { name: 'East' });
  const tr = rowHeader.closest('tr')!;
  expect(tr.getAttribute('data-record')).toBe('east');
  expect(tr.getAttribute('data-unica-table-selected')).toBe('');
  for (const attr of ['role', 'tabindex', 'aria-selected']) {
    expect(tr.hasAttribute(attr)).toBe(false);
  }
  for (const head of [rowHeader, screen.getByRole('columnheader')]) {
    expect(head.hasAttribute('aria-sort')).toBe(false);
  }
  expect(screen.queryByRole('button')).toBeNull();
  fireEvent.click(rowHeader);
  const checkbox = screen.getByRole<HTMLInputElement>('checkbox');
  fireEvent.click(checkbox);
  expect(checkbox.checked).toBe(true);
  expect(onClick).not.toHaveBeenCalled();
  expect(onClickCapture).not.toHaveBeenCalled();
  expect(sort).not.toHaveBeenCalled();
  fireEvent.pointerDown(rowHeader);
  fireEvent.keyDown(rowHeader, { key: 'ContextMenu' });
  fireEvent.contextMenu(rowHeader);
  for (const handler of [onPointerDown, onKeyDown, onContextMenu]) {
    expect(handler).toHaveBeenCalledTimes(1);
  }
});

it('preserves form values and native reset of real controls in a data row', async () => {
  const { container } = render(
    <form>
      <Table>
        <tbody>
          <TableRow>
            <TableCell>
              <Checkbox name="record" value="east" aria-label="Select east" defaultChecked />
            </TableCell>
            <TableCell control="field">
              <Input name="owner" defaultValue="East" aria-label="Owner" variant="ghost" />
            </TableCell>
          </TableRow>
        </tbody>
      </Table>
    </form>,
  );
  const form = container.querySelector('form')!;
  const values = (): [string, FormDataEntryValue][] => [...new FormData(form)];
  expect(values()).toEqual([
    ['record', 'east'],
    ['owner', 'East'],
  ]);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'West' } });
  expect(values()).toEqual([['owner', 'West']]);
  await act(async () => {
    form.reset();
    await Promise.resolve();
  });
  expect(values()).toEqual([
    ['record', 'east'],
    ['owner', 'East'],
  ]);
});

it('adapts default cell controls quietly while preserving nested cards, overlays and neutral sort icons', () => {
  const css = readFileSync(
    resolve(import.meta.dirname, '../src/components/Table/table.css'),
    'utf8',
  );
  const root = postcss.parse(css);

  let sortColor = '';
  let resetsNestedSurface = false;
  let quietsInlineControls = false;

  root.walkRules((rule) => {
    if (rule.selector.trim() === 'th[aria-sort] > .unica-table-sort svg') {
      rule.walkDecls('color', (decl) => {
        sortColor = decl.value.trim();
      });
    }
    if (rule.selector.trim() === ':where(.unica-card, .unica-overlay-surface)') {
      rule.walkDecls('--_table-cell-control-bg', (decl) => {
        if (decl.value.trim() === 'initial') {
          resetsNestedSurface = true;
        }
      });
    }
    if (
      rule.selector.includes(".unica-input[data-unica-input-variant='default']") &&
      rule.selector.includes(".unica-select-trigger[data-unica-select-variant='default']")
    ) {
      let hasBg = false;
      let hasBorder = false;
      rule.walkDecls((decl) => {
        if (decl.prop === '--control-bg' && decl.value.includes('--_table-cell-control-bg')) {
          hasBg = true;
        }
        if (
          decl.prop === '--control-border' &&
          decl.value.includes('--_table-cell-control-border')
        ) {
          hasBorder = true;
        }
      });
      if (hasBg && hasBorder) {
        quietsInlineControls = true;
      }
    }
  });

  expect(sortColor).toBe('var(--fg-primary)');
  expect(resetsNestedSurface).toBe(true);
  expect(quietsInlineControls).toBe(true);
});

it('keeps compact density tight, gives M/L rich cell breathing room, and optically compensates trailing ghost actions', () => {
  const css = readFileSync(
    resolve(import.meta.dirname, '../src/components/Table/table.css'),
    'utf8',
  );
  const root = postcss.parse(css);

  const metrics: Record<'s' | 'm' | 'l', { height?: string; padY?: string }> = {
    s: {},
    m: {},
    l: {},
  };
  let coarseExcludesLarge = false;
  let hasGhostOpticalCompensation = false;
  let hasSquareIconCompensation = false;
  let hasFlexTrailingGhostCompensation = false;

  root.walkRules((rule) => {
    const sel = rule.selector.replace(/\s+/g, ' ').trim();
    if (sel === '.unica-table') {
      rule.walkDecls('--_table-row-height', (decl) => {
        metrics.m.height = decl.value.trim();
      });
      rule.walkDecls('--_table-cell-y', (decl) => {
        metrics.m.padY = decl.value.trim();
      });
    } else if (sel === ".unica-table[data-unica-table-size='s']") {
      rule.walkDecls('--_table-row-height', (decl) => {
        metrics.s.height = decl.value.trim();
      });
      rule.walkDecls('--_table-cell-y', (decl) => {
        metrics.s.padY = decl.value.trim();
      });
    } else if (sel === ".unica-table[data-unica-table-size='l']") {
      rule.walkDecls('--_table-row-height', (decl) => {
        metrics.l.height = decl.value.trim();
      });
      rule.walkDecls('--_table-cell-y', (decl) => {
        metrics.l.padY = decl.value.trim();
      });
    } else if (
      rule.parent?.type === 'atrule' &&
      rule.parent.name === 'media' &&
      rule.parent.params.includes('pointer: coarse') &&
      sel === ".unica-table:not([data-unica-table-size='l'])"
    ) {
      coarseExcludesLarge = true;
    }

    if (
      sel.includes(".unica-button[data-unica-button-variant='ghost']") &&
      sel.includes(':nth-last-child(1 of :not([hidden], [popover]))')
    ) {
      if (sel.includes('> .unica-flex:nth-last-child(1 of :not([hidden], [popover]))')) {
        hasFlexTrailingGhostCompensation = true;
      }
      rule.walkDecls('margin-inline-end', (decl) => {
        if (
          decl.value.includes('--_table-ghost-end-inset') &&
          decl.value.includes('var(--_table-cell-x) - var(--space-4)')
        ) {
          hasGhostOpticalCompensation = true;
        }
      });
    }

    if (sel === '&[data-unica-button-square]') {
      rule.walkDecls('--_table-ghost-end-inset', (decl) => {
        if (decl.value.includes('var(--size-m-height) - var(--size-m-icon)')) {
          hasSquareIconCompensation = true;
        }
      });
    }
  });

  expect(metrics.s).toEqual({ height: '32px', padY: 'var(--size-s-padding-y)' });
  expect(metrics.m).toEqual({ height: '44px', padY: '11px' });
  expect(metrics.l).toEqual({ height: '56px', padY: '14px' });
  expect(coarseExcludesLarge).toBe(true);
  expect(hasGhostOpticalCompensation).toBe(true);
  expect(hasSquareIconCompensation).toBe(true);
  expect(hasFlexTrailingGhostCompensation).toBe(true);
});

it('keeps table inline control :hover inside :where() so focused and open controls win over hover', () => {
  const css = readFileSync(
    resolve(import.meta.dirname, '../src/components/Table/table.css'),
    'utf8',
  );
  const root = postcss.parse(css);

  let hoverIndex = -1;
  let focusIndex = -1;
  let hoverSelector = '';
  let focusSelector = '';
  let idx = 0;

  root.walkRules((rule) => {
    const sel = rule.selector.replace(/\s+/g, ' ').trim();
    rule.walkDecls('--control-bg', (decl) => {
      const value = decl.value.trim();
      if (value.includes('--_table-cell-control-hover-bg')) {
        hoverIndex = idx;
        hoverSelector = sel;
      }
      if (value === 'var(--_surface-control-bg)') {
        focusIndex = idx;
        focusSelector = sel;
      }
    });
    idx++;
  });

  expect(hoverIndex).toBeGreaterThan(-1);
  expect(focusIndex).toBeGreaterThan(hoverIndex);
  // :hover must sit inside :where(...) rather than raising selector specificity above focus/open.
  const whereStart = hoverSelector.indexOf(':where(');
  const whereEnd = hoverSelector.lastIndexOf(')');
  expect(whereStart).toBeGreaterThan(-1);
  expect(whereEnd).toBeGreaterThan(whereStart);
  expect(hoverSelector.slice(whereStart, whereEnd)).toContain(':hover');
  expect(hoverSelector.slice(whereEnd)).not.toContain(':hover');
  expect(focusSelector).toContain('[data-unica-select-open]');
});
