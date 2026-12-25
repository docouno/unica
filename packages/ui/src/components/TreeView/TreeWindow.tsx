import { useImperativeHandle, useCallback, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject, CSSProperties } from 'react';
import { useVirtualizer } from '../../core/collections/useVirtualizer.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import type { NavigationNode } from '../../internal/navigation/collection.js';
import type { TreeItemProps } from './types.js';

type Node = NavigationNode<TreeItemProps>;
export interface Position {
  level: number;
  pos: number;
  size: number;
  style: CSSProperties;
}

function describe(nodes: readonly Node[], expanded: ReadonlySet<string>) {
  const keys: string[] = [];
  const positions = new Map<
    string,
    { item: Node; start: number; end: number; level: number; pos: number; size: number }
  >();
  function visit(group: readonly Node[], level: number) {
    group.forEach((item, index) => {
      const row = { item, start: keys.length, end: 0, level, pos: index + 1, size: group.length };
      positions.set(item.key, row);
      keys.push(':' + item.key);
      if (expanded.has(item.key)) {
        if (item.children.length) {
          visit(item.children, level + 1);
        } else if (item.props.branch) {
          keys.push('-' + item.key);
        }
      }
      row.end = keys.length;
    });
  }
  visit(nodes, 1);
  return { keys, positions };
}

// Keep scroll updates local. Build the hierarchy once per expansion or data
// change, then walk only the paths needed to own the mounted groups.
export function TreeWindow({
  nodes,
  expanded,
  pins,
  reveal,
  selected,
  render,
}: {
  nodes: readonly Node[];
  expanded: ReadonlySet<string>;
  selected: string | null;
  pins: readonly (string | null | undefined)[];
  reveal: RefObject<((key: string) => void) | null>;
  render: (item: Node, children: ReactNode, position: Position) => ReactElement;
}): ReactElement {
  const { keys, positions } = useMemo(() => describe(nodes, expanded), [nodes, expanded]);
  const [step, setStep] = useState(34);
  const { items, viewportRef, totalSize, scrollToKey } = useVirtualizer({
    keys,
    estimateSize: step,
    fixed: true,
    pinnedKeys: pins.flatMap((key) => (key ? [':' + key] : [])),
  });
  const plane = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) {
        return;
      }
      return viewportRef(el.parentElement);
    },
    [viewportRef],
  );
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const bind = useCallback(
    (el: HTMLDivElement | null) => {
      setSurface(el);
      return plane(el);
    },
    [plane],
  );
  const sample = items[0]?.key;
  useIsoLayoutEffect(() => {
    const row = surface?.querySelector<HTMLElement>('.unica-tree-item');
    const view = row?.ownerDocument.defaultView;
    if (!row || !view?.ResizeObserver) {
      return;
    }
    const measure = () => {
      if (row.offsetHeight) {
        setStep(row.offsetHeight + 2);
      }
    };
    measure();
    const observer = new view.ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [surface, sample, nodes, expanded]);
  useImperativeHandle(reveal, () => (key: string) => scrollToKey(':' + key), [scrollToKey]);
  // A controlled selection is a reveal request only when its key changes.
  // Wait for expanded ancestors and the actual row step before consuming it.
  const pending = useRef<string | null>(null);
  useIsoLayoutEffect(() => {
    pending.current = selected;
  }, [selected]);
  useIsoLayoutEffect(() => {
    const key = pending.current;
    if (key && positions.has(key) && surface) {
      const row = surface.querySelector<HTMLElement>('.unica-tree-item');
      if (row && row.offsetHeight + 2 === step) {
        scrollToKey(':' + key);
        // The vertical jump may mount the selected row on the next commit.
        // Pan only this tree, keeping the editor and its scroll ancestors still.
        const target = surface.querySelector<HTMLElement>('.unica-tree-item[aria-selected="true"]');
        const port = surface.parentElement;
        if (!target || !port || !port.clientWidth) {
          return;
        }
        if (port.scrollWidth > port.clientWidth) {
          const box = port.getBoundingClientRect();
          const scale = box.width / port.offsetWidth || 1;
          const left = box.left + port.clientLeft * scale;
          const right = left + port.clientWidth * scale;
          const rect = target.getBoundingClientRect();
          const delta = Math.min(0, rect.left - left) + Math.max(0, rect.right - right);
          if (delta) {
            port.scrollBy({ left: delta / scale, behavior: 'instant' });
          }
        }
        pending.current = null;
      }
    }
  });
  const groups = new Map<string | null, Node[]>();
  const rendered = new Set<string>();
  for (const virtual of items) {
    let key: string | null = virtual.key.slice(1);
    while (key !== null && !rendered.has(key)) {
      rendered.add(key);
      const item: Node = positions.get(key)!.item;
      const siblings = groups.get(item.parentKey) ?? [];
      siblings.push(item);
      groups.set(item.parentKey, siblings);
      key = item.parentKey;
    }
  }
  function group(parent: string | null, start: number): ReactNode {
    return groups.get(parent)?.map((item) => {
      const row = positions.get(item.key)!;
      return render(item, group(item.key, row.start + 1), {
        level: row.level,
        pos: row.pos,
        size: row.size,
        style: { top: (row.start - start) * step, height: (row.end - row.start) * step },
      });
    });
  }
  return (
    <div
      ref={bind}
      role="none"
      className="unica-tree-plane"
      style={{ height: totalSize, '--_tree-step': step + 'px' } as CSSProperties}
    >
      {group(null, 0)}
    </div>
  );
}
