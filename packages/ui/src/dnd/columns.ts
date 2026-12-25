import { insertionIndex, type VerticalBounds } from './insertion.js';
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

export function insertion(column: Column, gap: number, y: number, bounds: VerticalBounds): number {
  if (y < column.heading.getBoundingClientRect().bottom) {
    return 0;
  }
  return insertionIndex(column.cards, gap, bounds);
}
