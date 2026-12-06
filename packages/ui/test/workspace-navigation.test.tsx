import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { defineGlyph, IconButton, NavItem, NavList, TreeItem, TreeView } from '../src/index.js';

const plusGlyph = defineGlyph((props) => <svg {...props} viewBox="0 0 16 16" />);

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

it('supports single-line truncation, ReactNode heading labels, and wrapped heading actions on TreeView', () => {
  const { container } = render(
    <>
      <TreeView label="Default wrap">
        <TreeItem value="a" label="A very long document title that wraps across two lines" />
      </TreeView>
      <TreeView
        truncate
        aria-label="Workspace scope documents"
        label={<button type="button">Personal space</button>}
        actions={<IconButton aria-label="New document" icon={plusGlyph} size="s" variant="ghost" />}
      >
        <TreeItem value="b" label="A very long document title truncated to one line" count={4} />
      </TreeView>
    </>,
  );

  const trees = [...container.querySelectorAll('.unica-tree-view')];
  expect(trees).toHaveLength(2);
  expect(trees[0]?.hasAttribute('data-unica-tree-truncate')).toBe(false);
  expect(trees[1]?.hasAttribute('data-unica-tree-truncate')).toBe(true);

  // Plain string label preserves aria-labelledby naming.
  const wrappedTree = screen.getByRole('tree', { name: 'Default wrap' });
  expect(wrappedTree.getAttribute('aria-labelledby')).toBeTruthy();
  expect(wrappedTree.getAttribute('aria-label')).toBeNull();

  // ReactNode label renders interactively while explicit aria-label names the tree cleanly.
  const customTree = screen.getByRole('tree', { name: 'Workspace scope documents' });
  expect(customTree.getAttribute('aria-label')).toBe('Workspace scope documents');
  expect(customTree.getAttribute('aria-labelledby')).toBeNull();
  expect(screen.getByRole('button', { name: 'Personal space' })).toBeTruthy();

  // Actions live inside .unica-navigation-actions for optical end-edge alignment.
  const actionsWrap = trees[1]?.querySelector('.unica-navigation-actions');
  expect(actionsWrap).not.toBeNull();
  expect(
    within(actionsWrap as HTMLElement).getByRole('button', { name: 'New document' }),
  ).toBeTruthy();
});

it('suppresses blank/boolean heading labels and actions on TreeView without dangling aria-labelledby', () => {
  const { container } = render(
    <>
      <TreeView aria-label="Unnamed visual heading" label="" actions="">
        <TreeItem value="a" label="Alpha" />
      </TreeView>
      <TreeView aria-label="Whitespace heading" label="   " actions={true}>
        <TreeItem value="b" label="Beta" />
      </TreeView>
      <TreeView aria-label="No label prop">
        <TreeItem value="c" label="Gamma" />
      </TreeView>
    </>,
  );

  expect(container.querySelector('.unica-navigation-heading')).toBeNull();
  expect(container.querySelector('.unica-navigation-actions')).toBeNull();
  for (const name of ['Unnamed visual heading', 'Whitespace heading', 'No label prop']) {
    const tree = screen.getByRole('tree', { name });
    expect(tree.getAttribute('aria-label')).toBe(name);
    expect(tree.getAttribute('aria-labelledby')).toBeNull();
  }
});
