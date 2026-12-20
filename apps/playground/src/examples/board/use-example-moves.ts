import { useRef, useState } from 'react';
import type { BoardMove } from '@docouno/unica/dnd';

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
  onMove?: (move: BoardMove) => void,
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
    const intent = { cardId: id, columnId: destination };
    onMove?.(beforeId === undefined ? intent : { ...intent, beforeId });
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
    const owner = root.current;
    owner?.ownerDocument.defaultView?.requestAnimationFrame(() => {
      if (!owner.isConnected) {
        return;
      }
      const button = Array.from(owner.querySelectorAll<HTMLButtonElement>('[data-move]')).find(
        (el) => el.dataset.move === id,
      );
      const groupHeading = Array.from(owner.querySelectorAll<HTMLElement>('[data-group]'))
        .find((el) => el.dataset.group === destination)
        ?.querySelector<HTMLElement>('h2,h3');
      const target =
        button ?? groupHeading ?? owner.querySelector<HTMLElement>('[data-move], [role="group"]');
      target?.focus({ preventScroll: true });
      (target?.closest('article') ?? target)?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: 'instant',
      });
    });
  };
  return { root, records, receipt, move };
}
