import { useRef, useState } from 'react';
import type { MoveCard } from './board-move.js';

export type ExampleGroup = { id: string; title: string; dropDisabledReason?: string };
export type ExampleItem = { id: string; title: string; group: string };
export type ExampleMove = (
  id: string,
  destination: string,
  beforeId?: string | null,
  restoreFocus?: boolean,
) => void;

// Local examples own ordering, permissions and feedback. Board only proposes a destination.
export function useExampleMoves<T extends ExampleItem>(
  initial: () => readonly T[],
  groups: readonly ExampleGroup[],
  onMove?: MoveCard,
) {
  const [records, setRecords] = useState(initial);
  const [receipt, setReceipt] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const move: ExampleMove = (id, destination, beforeId, restoreFocus = false) => {
    const item = records.find((record) => record.id === id);
    const group = groups.find((candidate) => candidate.id === destination);
    if (
      !item ||
      !group ||
      group.dropDisabledReason ||
      (beforeId === undefined && group.id === item.group)
    ) {
      return;
    }
    const rest = records.filter((record) => record.id !== item.id);
    const index =
      beforeId === undefined
        ? 0
        : beforeId === null
          ? rest.length
          : rest.findIndex((record) => record.id === beforeId);
    if (index < 0) {
      return;
    }
    rest.splice(index, 0, { ...item, group: group.id });
    setRecords(rest);
    onMove?.(id, destination, beforeId);
    const position =
      rest.filter((item) => item.group === group.id).findIndex((record) => record.id === item.id) +
      1;
    setReceipt(
      item.title +
        ' moved to ' +
        group.title +
        (beforeId !== undefined ? ', position ' + position : '') +
        '.',
    );
    if (!restoreFocus) {
      return;
    }
    root.current?.ownerDocument.defaultView?.requestAnimationFrame(() => {
      const button = root.current?.querySelector<HTMLButtonElement>(
        '[data-move="' + item.id + '"]',
      );
      button?.focus({ preventScroll: true });
      button
        ?.closest('article')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    });
  };
  return { root, records, receipt, move };
}
