import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { NavItem, NavList, TreeItem, TreeView } from '../src/index.js';

afterEach(cleanup);

it('builds the initial navigation path in SSR and keeps page and disclosure authority independent', () => {
  const events: string[] = [];
  const nav = createRef<HTMLElement>();
  const leaf = createRef<HTMLLIElement>();
  const view = (
    <NavList
      label="Workspace"
      ref={nav}
      value="account"
      formatCount={(n) => `${n} records`}
      onValueChange={(key) => events.push('change ' + key)}
      onActivate={(key) => events.push('activate ' + key)}
    >
      <NavItem value="settings" label="Settings">
        <>
          <NavItem value="profile" label="Profile">
            <NavItem ref={leaf} value="account" label="Account" count={150} />
          </NavItem>
        </>
      </NavItem>
      <NavItem value="draft" label="Draft" count={0} />
      <NavItem value="offline" label="Offline" href="#offline" disabled />
      <NavItem value="guide" label="Guide" href="#guide" target="_blank" rel="noopener" />
    </NavList>
  );
  const html = new DOMParser().parseFromString(renderToString(view), 'text/html');
  expect(html.querySelectorAll('button[aria-expanded=true]')).toHaveLength(2);
  expect(html.querySelector('[aria-current=page]')?.getAttribute('aria-label')).toBe(
    'Account, 150 records',
  );
  render(view);
  expect(nav.current).toBe(screen.getByRole('navigation', { name: 'Workspace' }));
  expect(leaf.current?.tagName).toBe('LI');
  const account = screen.getByRole('button', { name: 'Account, 150 records' });
  expect(account.textContent).toContain('99+');
  fireEvent.click(account);
  fireEvent.click(screen.getByRole('button', { name: 'Draft, 0 records' }));
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  expect(account.getAttribute('aria-current')).toBe('page');
  expect(screen.queryByRole('button', { name: /Account/ })).toBe(null);
  expect(events).toEqual(['activate account', 'change draft', 'activate draft']);
  expect(screen.getByRole('link', { name: 'Guide' }).getAttribute('target')).toBe('_blank');
  const offline = screen.getByRole('link', { name: 'Offline' });
  expect(offline.hasAttribute('href')).toBe(false);
  expect(offline.getAttribute('aria-disabled')).toBe('true');
  fireEvent.click(offline);
  expect(events).toHaveLength(3);
});

it('preserves local selection and named empty states across collection updates', () => {
  const root = createRef<HTMLDivElement>();
  const row = createRef<HTMLDivElement>();
  const expanded = vi.fn();
  const activate = vi.fn();
  const change = vi.fn();
  const { rerender } = render(
    <TreeView
      label="Library"
      ref={root}
      onActivate={activate}
      onValueChange={change}
      onExpandedValuesChange={expanded}
      messages={{ emptyBranch: 'Empty shelf' }}
    >
      <TreeItem value="shelf" label="Shelf" branch ref={row} />
    </TreeView>,
  );
  const shelf = screen.getByRole('treeitem', { name: 'Shelf' });
  expect(row.current).toBe(shelf);
  fireEvent.click(shelf);
  fireEvent.click(shelf);
  expect(shelf.getAttribute('aria-selected')).toBe('true');
  expect(shelf.getAttribute('aria-expanded')).toBe('false');
  expect(change.mock.calls).toEqual([['shelf']]);
  expect(activate.mock.calls).toEqual([['shelf'], ['shelf']]);
  fireEvent.keyDown(shelf, { key: 'ArrowRight' });
  expect(expanded.mock.calls).toEqual([[['shelf']]]);
  expect(screen.getAllByRole('treeitem')).toHaveLength(1);
  expect(document.getElementById(shelf.getAttribute('aria-describedby')!)?.textContent).toBe(
    'Empty shelf',
  );
  const node = root.current;
  rerender(<TreeView label="Library" ref={root} messages={{ emptyTree: 'No entries' }} />);
  expect(root.current).toBe(node);
  expect(
    within(screen.getByRole('group', { name: 'Library' })).getByText('No entries'),
  ).toBeTruthy();
});

it('keeps the first declaration and stable ARIA ownership in server markup', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const view = (
    <TreeView label="Files" defaultValue="b" defaultExpandedValues={['a']}>
      <TreeItem value="a" label="Folder" disabled>
        <>
          <TreeItem value="b" label="First file" />
          {false}
          <TreeItem value="b" label="Duplicate file" />
        </>
      </TreeItem>
      <TreeItem value="unlisted" label="Filtered" hidden>
        <TreeItem value="private" label="Filtered file" />
      </TreeItem>
      <TreeItem value="empty" label="Empty folder" branch />
    </TreeView>
  );
  const doc = new DOMParser().parseFromString(renderToString(view), 'text/html');
  const items = [...doc.querySelectorAll('[role=treeitem]')];
  expect(items.map((node) => node.getAttribute('aria-label'))).toEqual([
    'Folder',
    'First file',
    'Empty folder',
  ]);
  expect(items[1]?.getAttribute('aria-disabled')).toBe('true');
  expect(items[1]?.getAttribute('aria-expanded')).toBe(null);
  expect(items[1]?.getAttribute('tabindex')).toBe('0');
  expect(doc.getElementById(items[0]!.getAttribute('aria-owns')!)?.contains(items[1]!)).toBe(true);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('values must be unique'));
});

it('defaults selectionTone to neutral on NavList and TreeView and supports explicit accent opt-in', () => {
  render(
    <>
      <NavList label="Default nav" value="a">
        <NavItem value="a" label="Overview" />
      </NavList>
      <NavList label="Accent nav" value="a" selectionTone="accent">
        <NavItem value="a" label="Overview" />
      </NavList>
      <TreeView label="Default tree" defaultValue="a">
        <TreeItem value="a" label="Folder" />
      </TreeView>
      <TreeView label="Accent tree" defaultValue="a" selectionTone="accent">
        <TreeItem value="a" label="Folder" />
      </TreeView>
    </>,
  );

  expect(
    screen
      .getByRole('navigation', { name: 'Default nav' })
      .getAttribute('data-unica-navigation-selection-tone'),
  ).toBe('neutral');
  expect(
    screen
      .getByRole('navigation', { name: 'Accent nav' })
      .getAttribute('data-unica-navigation-selection-tone'),
  ).toBe('accent');
  expect(
    screen
      .getByRole('tree', { name: 'Default tree' })
      .getAttribute('data-unica-navigation-selection-tone'),
  ).toBe('neutral');
  expect(
    screen
      .getByRole('tree', { name: 'Accent tree' })
      .getAttribute('data-unica-navigation-selection-tone'),
  ).toBe('accent');
});
