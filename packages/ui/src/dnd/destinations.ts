import type { DragRow } from '../core/collections/drag.js';
import type { TreeMove } from './types.js';

export type Zone = 'before' | 'after' | 'inside';
export interface Target {
  id: string | null;
  zone: Zone;
}

// Resolve an insertion against logical siblings, never against a DOM slice.
// A branch and its descendants travel as one unit.
interface Destinations {
  byId: ReadonlyMap<string, DragRow>;
  source: DragRow;
  resolve: (target: Target) => TreeMove | undefined;
  initial: number;
  slot: (key: string) => number | undefined;
  siblings: readonly string[];
}
export function destinations(
  rows: readonly DragRow[],
  id: string,
  manual: boolean,
  tree = true,
): Destinations | undefined {
  const byId = new Map<string, DragRow>();
  const groups = new Map<string | null, string[]>();
  const slots = new Map<string, number>();
  const source = rows.find((item) => item.id === id);
  if (!source || source.disabled) {
    return;
  }
  for (const row of rows) {
    if (!row.id.trim() || byId.has(row.id)) {
      return;
    }
    byId.set(row.id, row);
    const group = groups.get(row.parentId) ?? [];
    slots.set(row.id, group.length);
    if (row !== source) {
      group.push(row.id);
    }
    groups.set(row.parentId, group);
  }
  const initial = slots.get(id)!;
  const siblings = groups.get(source.parentId)!;
  function resolve({ id: targetId, zone }: Target): TreeMove | undefined {
    const target = targetId === null ? null : byId.get(targetId);
    if (target === undefined || target?.id === id || (tree && target?.disabled)) {
      return;
    }
    if (zone === 'inside' ? target && !target.branch : !manual || !target) {
      return;
    }
    const parentId = zone === 'inside' ? targetId : target!.parentId;
    for (let key = parentId; key !== null;) {
      const ancestor = byId.get(key);
      if (!ancestor || key === id || ancestor.disabled) {
        return;
      }
      key = ancestor.parentId;
    }
    if (!manual) {
      return parentId === source!.parentId ? undefined : { id, parentId };
    }
    const group = groups.get(parentId) ?? [];
    const index =
      zone === 'inside' ? group.length : slots.get(targetId!)! + (zone === 'after' ? 1 : 0);
    if (parentId === source!.parentId && index === initial) {
      return;
    }
    return { id, parentId, beforeId: group[index] ?? null };
  }
  return { byId, source, resolve, initial, siblings, slot: (key) => slots.get(key) };
}
