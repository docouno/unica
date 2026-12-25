import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { VirtualList, TreeView, TreeItem } from '../src/index.js';
import { destinations } from '../src/dnd/destinations.js';

const nodes = [
  { id: 'a', label: 'Folder', branch: true, parentId: null },
  { id: 'b', label: 'Child', branch: true, parentId: 'a' },
  { id: 'c', label: 'Leaf', branch: false, parentId: 'b' },
  { id: 'd', label: 'Peer', branch: false, parentId: null },
  { id: 'e', label: 'Other', branch: true, parentId: null },
  { id: 'f', label: 'Locked', branch: true, parentId: null, disabled: true },
];

it('resolves sibling boundaries outside a subtree, omitting the original record', () => {
  const moves = destinations(nodes, 'c', true)!;
  expect(moves.resolve({ id: 'a', zone: 'after' })).toEqual({
    id: 'c',
    parentId: null,
    beforeId: 'd',
  });
  expect(moves.resolve({ id: 'd', zone: 'before' })).toEqual({
    id: 'c',
    parentId: null,
    beforeId: 'd',
  });
  expect(moves.resolve({ id: 'a', zone: 'inside' })).toEqual({
    id: 'c',
    parentId: 'a',
    beforeId: null,
  });
  expect(moves.resolve({ id: null, zone: 'inside' })).toEqual({
    id: 'c',
    parentId: null,
    beforeId: null,
  });
  expect(moves.resolve({ id: 'b', zone: 'inside' })).toBeUndefined();
  expect(destinations(nodes, 'd', true)?.resolve({ id: 'a', zone: 'after' })).toBeUndefined();
});

it('rejects cycles, unavailable destinations, missing keys and sorted edges', () => {
  const moves = destinations(nodes, 'a', false)!;
  for (const id of ['a', 'b', 'c', 'd', 'f', 'missing', null]) {
    expect(moves.resolve({ id, zone: 'inside' })).toBeUndefined();
  }
  expect(moves.resolve({ id: 'e', zone: 'inside' })).toEqual({ id: 'a', parentId: 'e' });
  expect(moves.resolve({ id: 'e', zone: 'after' })).toBeUndefined();
  expect(destinations(nodes, 'a', true)?.resolve({ id: 'c', zone: 'before' })).toBeUndefined();
  expect(destinations(nodes, 'f', true)).toBeUndefined();
  expect(destinations([...nodes, ...nodes], 'a', true)).toBeUndefined();
});

it('renders deterministic bounded server windows with logical list positions', () => {
  const items = Array.from({ length: 10000 }, (_, i) => String(i));
  const list = (
    <VirtualList
      items={items}
      aria-label="Results"
      getKey={(id) => id}
      renderItem={(id) => id}
      fixed
    />
  );
  const html = renderToString(list);
  expect(renderToString(list)).toBe(html);
  expect(html).toContain('aria-posinset="10000"');
  expect(html.match(/<li /g)!.length).toBeLessThan(30);
  const tree = renderToString(
    <TreeView aria-label="Files" virtualized value="9999">
      {items.map((id) => (
        <TreeItem key={id} value={id} label={id} />
      ))}
    </TreeView>,
  );
  expect(tree).toContain('aria-posinset="10000"');
  expect(tree.match(/role="treeitem"/g)!.length).toBeLessThan(30);
  expect(tree.match(/tabindex="0"/gi)).toHaveLength(1);
});

it('keeps both sides of a disabled list record reachable without allowing pickup', () => {
  const list = [nodes[0]!, nodes[5]!, nodes[3]!];
  const moves = destinations(list, 'a', true, false)!;
  expect(moves.resolve({ id: 'f', zone: 'after' })).toEqual({
    id: 'a',
    parentId: null,
    beforeId: 'd',
  });
  expect(moves.resolve({ id: 'd', zone: 'before' })).toEqual(
    moves.resolve({ id: 'f', zone: 'after' }),
  );
  expect(destinations(list, 'f', true, false)).toBeUndefined();
});
