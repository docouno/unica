import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  useVirtualizer,
  TreeItem,
  TreeView,
  VirtualList,
  List,
  ListItem,
  ListRecord,
  ListItemContent,
  ListItemActions,
  ListItemTitle,
  DisclosureList,
  CollapsibleRow,
  DragHandle,
} from '@docouno/unica';
import { useListDrag, useTreeDrag } from '@docouno/unica/dnd';

const rows = Array.from({ length: 10000 }, (_, i) => ({
  id: String(i),
  label: i === 9998 ? 'Zebra' : 'Note ' + i,
}));
const group = rows.slice(0, 4);
const getKey = (row: (typeof rows)[number]) => row.id;
const isTabbable = (row: (typeof rows)[number]) => Number(row.id) % 3 === 0;

const keys = rows.map(getKey);
const smallKeys = keys.slice(0, 100);
function InitialPosition() {
  const { viewportRef, measureRef, items, totalSize, scrollToKey } = useVirtualizer({
    keys: smallKeys,
    estimateSize: 100,
  });
  const initial = useRef(scrollToKey);
  useLayoutEffect(() => {
    initial.current('99', 'end');
  }, []);
  return (
    <div
      data-testid="initial"
      ref={viewportRef}
      style={{ height: 200, overflow: 'auto', overflowAnchor: 'none' }}
    >
      <div style={{ height: totalSize, position: 'relative' }}>
        {items.map((row) => (
          <div
            ref={measureRef}
            data-unica-virtual-key={row.key}
            key={row.key}
            style={{ position: 'absolute', top: row.start, height: row.key === '98' ? 260 : 50 }}
          >
            {row.key}
          </div>
        ))}
      </div>
    </div>
  );
}

function MixedRows() {
  const [renamed, rename] = useState(false);
  const items = renamed ? group.map((row) => ({ ...row, label: 'Updated ' + row.id })) : group;
  const drag = useListDrag({ items, onMove: () => {} });
  return (
    <>
      <input aria-label="Rename" onInput={() => rename(true)} />
      <VirtualList
        aria-label="Mixed"
        overscan={0}
        style={{ height: 160 }}
        items={items}
        getKey={getKey}
        drag={drag}
        renderItem={(row) => <div style={{ height: row.id === '1' ? 400 : 48 }}>{row.label}</div>}
      />
    </>
  );
}

function Jump() {
  const [taller, grow] = useState(false);
  const { items, viewportRef, measureRef, totalSize, scrollToKey } = useVirtualizer({
    keys,
    pinnedKeys: ['800'],
    estimateSize: 48,
  });
  return (
    <>
      <button onClick={() => scrollToKey('500')}>Jump</button>
      <button onClick={() => grow(true)}>Grow neighbors</button>
      <button onClick={() => scrollToKey('800', 'end')}>Pinned</button>
      <div
        data-testid="viewport"
        ref={viewportRef}
        style={{ height: 240, overflow: 'auto', overflowAnchor: 'none' }}
      >
        <div style={{ position: 'relative', height: totalSize }}>
          {items.map((row) => (
            <div
              ref={measureRef}
              data-unica-virtual-key={row.key}
              key={row.key}
              style={{
                position: 'absolute',
                top: row.start,
                boxSizing: 'content-box',
                paddingBlock: 10,
                height: taller && row.index < 800 && row.index > 790 ? 172 : 76,
              }}
            >
              {row.key}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function NestedGroups() {
  const nested = useTreeDrag({ onMove: () => {}, order: 'manual' });
  const [before, setBefore] = useState<string | null>(null);
  const { ref: outerRef, getHandleProps: outerHandle } = useListDrag({
    items: group,
    onMove: (move) => setBefore(move.beforeId),
  });
  const { ref: innerRef, getHandleProps: innerHandle } = useListDrag({
    items: group,
    onMove: () => {},
  });
  return (
    <>
      <List
        aria-label="Outer"
        ref={outerRef}
        markers={false}
        dividers
        style={{ fontSize: 12, lineHeight: '16px' }}
      >
        {group.map((row) => (
          <ListItem key={row.id}>
            <ListItemContent>
              {row.id === '3' && (
                <TreeView aria-label="Inner tree" drag={nested}>
                  <TreeItem value="2" label="Nested file" />
                </TreeView>
              )}
              {row.id === '1' && (
                <List aria-label="Nested" ref={innerRef}>
                  <ListItem>
                    <DragHandle {...innerHandle('2')} />
                  </ListItem>
                </List>
              )}
              <ListItemTitle>{row.label}</ListItemTitle>
            </ListItemContent>
            <ListItemActions>
              <DragHandle {...outerHandle(row.id)} />
            </ListItemActions>
          </ListItem>
        ))}
      </List>
      <output data-testid="before">{before}</output>
    </>
  );
}

function PlainTree() {
  const drag = useTreeDrag({ onMove: () => {}, order: 'manual' });
  return (
    <div data-testid="plain" style={{ height: 160, overflow: 'auto' }}>
      <TreeView
        aria-label="Plain"
        drag={drag}
        ref={(node) => {
          node?.setAttribute('data-inline', '');
        }}
      >
        {rows.slice(0, 40).map((row) => (
          <TreeItem key={row.id} value={row.id} label={'File ' + row.id} />
        ))}
      </TreeView>
    </div>
  );
}

function DeepTree({ windowed }: { windowed: boolean }) {
  const [selected, select] = useState<string | null>(null);
  const [destination, setDestination] = useState<string | null>(null);
  const drag = useTreeDrag({ onMove: (move) => setDestination(move.parentId) });
  return (
    <>
      {windowed && <button onClick={() => select('two')}>Select deep document</button>}
      <TreeView
        aria-label={windowed ? 'Deep window' : 'Deep hierarchy'}
        virtualized={windowed}
        value={selected}
        onValueChange={select}
        drag={drag}
        defaultExpandedValues={['a', 'b', 'c', 'd', 'e']}
      >
        <TreeItem value="source" label="Source" />
        <TreeItem value="a" label="A">
          <TreeItem value="b" label="B">
            <TreeItem value="c" label="C">
              <TreeItem value="d" label="D">
                <TreeItem value="e" label="E">
                  <TreeItem value="one" label="Destination" branch />
                  <TreeItem value="two" label="Last document" />
                </TreeItem>
              </TreeItem>
            </TreeItem>
          </TreeItem>
        </TreeItem>
      </TreeView>
      <output data-testid={windowed ? 'window-target' : 'plain-target'}>{destination}</output>
    </>
  );
}

function UnbufferedRows({ spaced = false }: { spaced?: boolean }) {
  const items = rows.slice(0, 100);
  const [before, setBefore] = useState('');
  const drag = useListDrag({ items, onMove: (move) => setBefore(move.beforeId ?? 'end') });
  return (
    <>
      <VirtualList
        aria-label={spaced ? 'Spaced' : 'Unbuffered'}
        fixed
        overscan={0}
        estimateSize={spaced ? 96 : 48}
        style={{ height: spaced ? 384 : 144 }}
        items={items}
        getKey={getKey}
        drag={drag}
        renderItem={(item) =>
          spaced && item.id === '0' ? (
            <button type="button" style={{ height: 40, verticalAlign: 'top' }}>
              {item.label}
            </button>
          ) : (
            <ListItemContent style={spaced ? { height: 40 } : undefined}>
              {item.label}
            </ListItemContent>
          )
        }
      />
      <output data-testid={spaced ? 'spaced-before' : 'unbuffered-before'}>{before}</output>
    </>
  );
}

function PriorityRows() {
  const [last, setLast] = useState('');
  const { ref: outerRef } = useListDrag({
    items: group.slice(0, 2),
    onMove: ({ id, beforeId }) => setLast('outer ' + id + ' ' + beforeId),
  });
  const { ref: innerRef } = useListDrag({
    items: group.slice(0, 3),
    onMove: ({ id, beforeId }) => setLast('inner ' + id + ' ' + beforeId),
  });
  return (
    <div style={{ width: 580, marginBlock: 300 }}>
      <DisclosureList ref={outerRef} branches alignActions aria-label="Priorities">
        <CollapsibleRow dragId="0" label="First priority" actions={<button>Options</button>}>
          More information
        </CollapsibleRow>
        <CollapsibleRow dragId="1" label="Group priority" defaultOpen>
          <DisclosureList ref={innerRef} alignActions aria-label="Group order">
            {group.slice(0, 3).map((row) => (
              <ListRecord
                key={row.id}
                dragId={row.id}
                href={'#record-' + row.id}
                label={row.label}
                meta="Ready"
                actions={<button>Remove</button>}
              />
            ))}
          </DisclosureList>
        </CollapsibleRow>
      </DisclosureList>
      <output data-testid="priority">{last}</output>
    </div>
  );
}

export default function CollectionsFixture() {
  const [value, select] = useState<string | null>(null);
  const [records, setRecords] = useState(group);
  const [moves, record] = useState<unknown[]>([]);
  const items = useMemo(
    () => rows.map((row) => <TreeItem key={row.id} value={row.id} label={row.label} />),
    [],
  );
  const [hidden, hide] = useState(true);
  const [fixed, setFixed] = useState(false);
  const [allowed, allow] = useState(true);
  const [large, resize] = useState(false);
  const { ref, getHandleProps } = useListDrag({
    items: records,
    canMove: () => allowed,
    onMove: (move) => {
      record((old) => [...old, move]);
      const rest = records.filter((row) => row.id !== move.id);
      rest.splice(
        move.beforeId === null ? rest.length : rest.findIndex((row) => row.id === move.beforeId),
        0,
        records.find((row) => row.id === move.id)!,
      );
      setRecords(rest);
    },
  });
  const tree = useTreeDrag({
    canDrag: (id) => id !== 'folder' || value === null,
    order: 'manual',
    onMove: (move) => record((old) => [...old, move]),
  });
  return (
    <>
      <button onClick={() => select('9999')}>Reveal</button>
      <TreeView
        aria-label="Explorer"
        virtualized
        style={{ height: 240 }}
        value={value}
        onValueChange={select}
        drag={tree}
      >
        <TreeItem value="folder" label="Library">
          {items}
        </TreeItem>
        <TreeItem value="empty" label="Inbox" branch />
        <TreeItem value="locked" label="Locked" branch disabled />
      </TreeView>
      <button onClick={() => resize(!large)}>Resize</button>
      <VirtualList
        aria-label="Results"
        style={{ height: 220 }}
        items={rows}
        fixed={fixed}
        estimateSize={fixed ? 64 : 48}
        getKey={getKey}
        isTabbable={isTabbable}
        renderItem={(row) => (
          <ListItemContent
            as="button"
            disabled={!isTabbable(row)}
            onClick={() => {}}
            style={{ minHeight: large && row.id === '0' ? 136 : Number(row.id) >= 9900 ? 96 : 44 }}
          >
            <ListItemTitle>{row.label}</ListItemTitle>
          </ListItemContent>
        )}
      />
      <button>After</button>
      <DisclosureList ref={ref} aria-label="Sets">
        {records.map((row, index) => (
          <CollapsibleRow
            key={row.id}
            label={row.label}
            actions={<DragHandle key={row.id + '-' + index} {...getHandleProps(row.id)} />}
          >
            <input aria-label={'Draft ' + row.id} />
          </CollapsibleRow>
        ))}
      </DisclosureList>
      <button onClick={() => setFixed(true)}>Fixed</button>
      <button onClick={() => allow(false)}>Revoke</button>
      <Jump />
      <VirtualList
        aria-label="Tall"
        style={{ height: 160 }}
        items={group}
        getKey={getKey}
        renderItem={(row) => (
          <div style={{ height: 400, display: 'flex', alignItems: 'end' }}>
            <button>{'Bottom ' + row.id}</button>
          </div>
        )}
      />
      <VirtualList
        aria-label="Sparse"
        fixed
        estimateSize={40}
        style={{ height: 160 }}
        items={rows}
        getKey={getKey}
        isTabbable={(row) => Number(row.id) % 100 === 0}
        renderItem={(row) => (
          <button tabIndex={Number(row.id) % 100 === 0 ? 0 : -1}>{'Go ' + row.id}</button>
        )}
      />
      <InitialPosition />
      <MixedRows />
      <VirtualList
        aria-label="Outer window"
        fixed
        estimateSize={100}
        style={{ height: 200 }}
        items={rows}
        getKey={getKey}
        renderItem={(row) =>
          row.id === '50' ? (
            <VirtualList
              aria-label="Inner window"
              fixed
              estimateSize={48}
              style={{ height: 90 }}
              items={group}
              getKey={getKey}
              renderItem={(child) => <button>{'Child ' + child.id}</button>}
            />
          ) : (
            row.label
          )
        }
      />
      <NestedGroups />
      <PlainTree />
      <button onClick={() => hide(false)}>Show tree</button>
      <div hidden={hidden}>
        <TreeView aria-label="Hidden files" value="9999" virtualized>
          {items}
        </TreeView>
      </div>
      <DeepTree windowed />
      <DeepTree windowed={false} />
      <output data-testid="requests">{JSON.stringify(moves)}</output>
      <PriorityRows />
      <UnbufferedRows />
      <UnbufferedRows spaced />
    </>
  );
}
