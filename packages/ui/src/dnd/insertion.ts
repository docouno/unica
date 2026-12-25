export interface VerticalBounds {
  top: number;
  bottom: number;
}

// The pointer selects the container. Within it, use the moving surface and
// the current space between its neighbours, independent of the grab point.
export function insertionIndex(
  peers: readonly HTMLElement[],
  gap: number,
  bounds: VerticalBounds,
  measure?: (row: HTMLElement) => DOMRect,
): number {
  function middle(index: number): number {
    const row = peers[index]!;
    const rect = measure ? measure(row) : row.getBoundingClientRect();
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
