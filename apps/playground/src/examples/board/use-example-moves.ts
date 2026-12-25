import { useState } from 'react';
import type { BoardMove } from '@docouno/unica/dnd';

export type ExampleGroup = { id: string; title: string; dropDisabledReason?: string };
export type ExampleItem = { id: string; title: string; group: string };

// Local examples own ordering, permissions and feedback. Board only proposes a destination.
export function useExampleMoves<T extends ExampleItem>(
  initial: () => readonly T[],
  groups: readonly ExampleGroup[],
) {
  const [records, setRecords] = useState(initial);
  const [receipt, setReceipt] = useState('');
  const move = ({ cardId: id, columnId: destination, beforeId }: BoardMove) => {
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
    if (item.group === destination) {
      const current = records.filter((record) => record.group === destination);
      if ((current[current.indexOf(item) + 1]?.id ?? null) === beforeId) {
        return;
      }
    }
    const rest = records.filter((record) => record.id !== item.id);
    const index =
      beforeId === undefined
        ? 0
        : beforeId === null
          ? rest.length
          : rest.findIndex((record) => record.id === beforeId && record.group === destination);
    if (index < 0) {
      return;
    }
    rest.splice(index, 0, { ...item, group: group.id });
    setRecords(rest);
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
  };
  return { records, receipt, move };
}
