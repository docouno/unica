import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DocumentTabs } from '../src/index.js';
import type { DocumentTabItem } from '../src/index.js';

const docs = ['A', 'B', 'C'].map((value) => ({ value, label: value }));
const button = (name: string) => screen.getByRole('button', { name });
const current = () => document.querySelector('[aria-current="page"]')?.getAttribute('aria-label');

afterEach(cleanup);

it('ships the same named native document links, commands and order in SSR and the browser', () => {
  const ref = createRef<HTMLElement>();
  const items = [
    { value: 'page', label: 'Addresses', href: '#local', target: '_blank', rel: 'bookmark opener' },
    { value: 'pin', label: 'Plan', pinned: true, dirty: true },
    { value: 'local', label: 'Addresses' },
  ] satisfies DocumentTabItem[];
  const view = (
    <DocumentTabs
      ref={ref}
      id="open"
      className="app-nav"
      items={items}
      messages={{ label: 'Workspace files', close: (name) => `Remove ${name}` }}
      onCloseRequest={() => false}
    />
  );
  expect(renderToString(view)).toContain('aria-label="Workspace files"');
  render(view);
  const nav = screen.getByRole('navigation', { name: 'Workspace files' });
  expect(ref.current).toBe(nav);
  expect(nav.classList.contains('app-nav')).toBe(true);
  expect(nav.id).toBe('open');
  const rows = within(nav).getAllByRole('listitem');
  expect(rows.map((row) => row.querySelector('[aria-label]')?.getAttribute('aria-label'))).toEqual([
    'Plan, Pinned, Unsaved changes',
    'Addresses',
    'Addresses',
  ]);
  expect(current()).toBe('Plan, Pinned, Unsaved changes');
  const link = screen.getByRole('link', { name: 'Addresses' });
  expect([
    link.getAttribute('href'),
    link.getAttribute('target'),
    link.getAttribute('rel'),
  ]).toEqual(['#local', '_blank', 'bookmark noopener noreferrer']);
  expect(screen.queryByRole('button', { name: 'Remove Plan' })).toBeNull();
  expect(screen.queryByRole('tab')).toBeNull();
  expect([...nav.querySelectorAll('button')].every((control) => control.type === 'button')).toBe(
    true,
  );
});

it('preserves explicit null, rejected controlled changes and absent controlled documents', () => {
  const change = vi.fn();
  const { rerender } = render(
    <DocumentTabs items={docs} defaultValue={null} onValueChange={change} />,
  );
  expect(current()).toBeUndefined();
  fireEvent.click(button('C'));
  fireEvent.click(button('C'));
  expect(current()).toBe('C');
  expect(change.mock.calls).toEqual([['C']]);
  rerender(<DocumentTabs key="controlled" items={docs} value="unknown" onValueChange={change} />);
  fireEvent.click(button('B'));
  expect(current()).toBeUndefined();
  rerender(<DocumentTabs key="controlled" items={docs} value="A" onValueChange={change} />);
  fireEvent.click(button('A'));
  expect(current()).toBe('A');
  expect(change.mock.calls).toEqual([['C'], ['B']]);
});

it('ignores repeated keys before sorting pinned documents', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    render(<DocumentTabs items={[...docs, { value: 'B', label: 'Duplicate', pinned: true }]} />);
    expect(screen.queryByRole('button', { name: /Duplicate/u })).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('unique'));
  } finally {
    warn.mockRestore();
  }
});

it('honours pin and close availability for native Delete without activation or submission', () => {
  const onClose = vi.fn(() => false);
  const change = vi.fn();
  const items = [...docs, { value: 'p', label: 'Plan', pinned: true }];
  const { rerender } = render(
    <DocumentTabs items={items} defaultValue="A" onCloseRequest={onClose} onValueChange={change} />,
  );
  fireEvent.keyDown(button('B'), { key: 'Delete', ctrlKey: true });
  fireEvent.keyDown(button('B'), { key: 'Delete' });
  fireEvent.keyDown(button('Plan, Pinned'), { key: 'Delete' });
  fireEvent.click(button('Close C'));
  expect(onClose.mock.calls).toEqual([['B'], ['C']]);
  expect(change).not.toHaveBeenCalled();
  expect(current()).toBe('A');
  rerender(<DocumentTabs items={items} />);
  expect(screen.queryByRole('button', { name: 'Close A' })).toBeNull();
});

it('uses the last committed order before removal and waits for an accepted close outcome', async () => {
  let settle: ((result: boolean) => void) | undefined;
  const onChange = vi.fn();
  const onCloseRequest = () =>
    new Promise<boolean>((resolve) => {
      settle = resolve;
    });
  const tree = (keys: string[]) => (
    <DocumentTabs
      items={keys.map((value) => ({ value, label: value }))}
      defaultValue="B"
      onCloseRequest={onCloseRequest}
      onValueChange={onChange}
    />
  );
  const { rerender } = render(tree(['A', 'B', 'C']));
  const source = button('Close B');
  source.focus();
  fireEvent.click(source);
  rerender(tree(['C', 'B', 'A']));
  rerender(tree(['C', 'A']));
  expect(document.activeElement).not.toBe(button('A'));
  expect(onChange).not.toHaveBeenCalled();
  await act(() => {
    settle?.(true);
    return Promise.resolve();
  });
  expect(onChange.mock.calls).toEqual([['A']]);
  expect(document.activeElement).toBe(button('A'));
  expect(current()).toBe('A');
});

it('waits for the created key and its controlled selection in either delivery order', async () => {
  let settle: ((result: string | null) => void) | undefined;
  const onAdd = () =>
    new Promise<string | null>((resolve) => {
      settle = resolve;
    });
  const tree = (keys: string[], selected: string) => (
    <DocumentTabs
      items={keys.map((value) => ({ value, label: value }))}
      value={selected}
      onAdd={onAdd}
    />
  );
  const { rerender } = render(tree(['A'], 'A'));
  const add = button('Open another document');
  add.focus();
  fireEvent.click(add);
  rerender(tree(['A', 'B'], 'B'));
  expect(document.activeElement).toBe(add);
  await act(() => {
    settle?.('B');
    return Promise.resolve();
  });
  expect(document.activeElement).toBe(button('B'));
  add.focus();
  fireEvent.click(add);
  await act(() => {
    settle?.('C');
    return Promise.resolve();
  });
  rerender(tree(['A', 'B', 'C'], 'B'));
  expect(document.activeElement).toBe(add);
  rerender(tree(['A', 'B', 'C'], 'C'));
  expect(document.activeElement).toBe(button('C'));
});

it('accepts only the latest creation result, even if an older document arrives later', async () => {
  const results: ((value: string | null) => void)[] = [];
  const onAdd = () => new Promise<string | null>((resolve) => results.push(resolve));
  const tree = (keys: string[]) => (
    <DocumentTabs items={keys.map((value) => ({ value, label: value }))} onAdd={onAdd} />
  );
  const { rerender } = render(tree(['A']));
  const add = button('Open another document');
  add.focus();
  fireEvent.click(add);
  fireEvent.click(add);
  await act(() => {
    results[1]?.('C');
    results[0]?.('B');
    return Promise.resolve();
  });
  rerender(tree(['A', 'B']));
  expect(document.activeElement).toBe(add);
  expect(current()).toBe('A');
  rerender(tree(['A', 'B', 'C']));
  expect(document.activeElement).toBe(button('C'));
  expect(current()).toBe('C');
});

it('keeps focus in another workflow when a completed command updates local selection', () => {
  const tree = (items: DocumentTabItem[]) => (
    <>
      <DocumentTabs items={items} onAdd={() => 'B'} />
      <button>Work elsewhere</button>
    </>
  );
  const { rerender } = render(tree([{ value: 'A', label: 'A' }]));
  const add = button('Open another document');
  add.focus();
  fireEvent.click(add);
  button('Work elsewhere').focus();
  rerender(tree(docs));
  expect(current()).toBe('B');
  expect(document.activeElement).toBe(button('Work elsewhere'));
});

it('treats a rejected request as a finished transaction', async () => {
  const view = (items: DocumentTabItem[]) => (
    <DocumentTabs items={items} onAdd={() => Promise.reject(new Error('Creation declined'))} />
  );
  const { rerender } = render(view([]));
  const add = button('Open another document');
  add.focus();
  await act(() => {
    fireEvent.click(add);
    return Promise.resolve();
  });
  rerender(view(docs));
  expect(current()).toBeUndefined();
  expect(document.activeElement).toBe(add);
});

it('respects intentional blur before a pending close removes the command', async () => {
  const view = (items: DocumentTabItem[]) => (
    <DocumentTabs items={items} onCloseRequest={() => true} />
  );
  const { rerender } = render(view(docs));
  const close = button('Close B');
  close.focus();
  fireEvent.click(close);
  await act(() => {
    close.blur();
    return Promise.resolve();
  });
  rerender(view(docs.filter(({ value }) => value !== 'B')));
  expect(document.activeElement).toBe(document.body);
});
