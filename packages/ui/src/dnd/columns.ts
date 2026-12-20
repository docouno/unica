import type { Column } from './types.js';

export function readColumns(port: HTMLElement, manual: boolean): Column[] | null {
  const columns: Column[] = [];
  const keys = new Set<string>();
  const groups = new Set<string>();
  for (const node of port.querySelectorAll<HTMLElement>(':scope > .unica-board-column')) {
    const id = node.dataset.unicaBoardColumn;
    const stack = node.querySelector<HTMLElement>(':scope > .unica-board-stack');
    const heading = node.querySelector<HTMLElement>(':scope > .unica-board-heading');
    if (!id?.trim() || groups.has(id) || !stack || !heading) {
      return null;
    }
    groups.add(id);
    const cards = Array.from(stack.querySelectorAll<HTMLElement>(':scope > .unica-board-card'));
    for (const card of cards) {
      const key = card.dataset.unicaBoardCard;
      if (key === undefined && !manual) {
        continue;
      }
      // A missing peer would make an exact insertion indistinguishable from append.
      if (!key?.trim() || keys.has(key)) {
        return null;
      }
      keys.add(key);
    }
    columns.push({ id, node, stack, heading, cards });
  }
  return columns;
}

// The nearest neighbour owns the gutter. Occluded columns never receive a drop.
export function columnAt(
  port: HTMLElement,
  columns: Column[],
  x: number,
  y: number,
): Column | undefined {
  const root = port.getRootNode() as Document | ShadowRoot;
  const under = root.elementFromPoint(x, y);
  if (!under || under.closest('.unica-board-strip') !== port) {
    return;
  }
  const layer = under.closest(':popover-open,dialog:modal');
  if (layer && layer !== port && port.contains(layer)) {
    return;
  }
  if (under !== port) {
    return columns.find(({ node }) => node.contains(under));
  }
  let nearest: Column | undefined;
  let distance = Infinity;
  for (const column of columns) {
    const rect = column.node.getBoundingClientRect();
    const dx = Math.max(rect.left - x, x - rect.right, 0);
    if (y >= rect.top && y <= rect.bottom && dx < distance) {
      nearest = column;
      distance = dx;
    }
  }
  return nearest;
}

export function insertion(
  column: Column,
  gap: number,
  y: number,
  bounds: { top: number; bottom: number },
): number {
  if (y < column.heading.getBoundingClientRect().bottom) {
    return 0;
  }
  const peers = column.cards;
  function middle(index: number): number {
    const rect = peers[index]!.getBoundingClientRect();
    return rect.top + rect.height / 2;
  }
  // Check immediate neighbours first. Search only the side crossed by the
  // leading edge, even when a single pointer update spans the whole stack.
  const up = gap > 0 && bounds.top < middle(gap - 1);
  if (!up && (gap === peers.length || bounds.bottom < middle(gap))) {
    return gap;
  }
  const edge = up ? bounds.top : bounds.bottom;
  let low = up ? 0 : gap + 1;
  let high = up ? gap - 1 : peers.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (edge < middle(mid)) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
