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
  source: HTMLElement,
  before: HTMLElement | null,
  y: number,
  bounds: { top: number; bottom: number },
): HTMLElement | null {
  const inHeading = y < column.heading.getBoundingClientRect().bottom;
  // Peers above the gap meet the top edge. Peers below it already sit one
  // card height plus a gutter lower, so compare them with the bottom edge.
  // The gutter absorbs small reversals after a swap.
  let edge = bounds.top;
  for (const card of column.cards) {
    if (card === source) {
      continue;
    }
    if (card === before) {
      edge = bounds.bottom;
    }
    const rect = card.getBoundingClientRect();
    if (inHeading || edge < rect.top + rect.height / 2) {
      return card;
    }
  }
  return null;
}
