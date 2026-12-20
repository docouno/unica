import { Badge, Icon, VisuallyHidden } from '@docouno/unica';
import { CheckSquareIcon, LockSimpleIcon } from '@phosphor-icons/react';
import { Board, BoardCard, type BoardColumnProps } from './board.proto.js';
import type { MoveCard } from './board-move.js';
import { MoveMenu } from './move-menu.js';
import { useExampleMoves } from './use-example-moves.js';
import './task-board.css';

type Task = {
  id: string;
  title: string;
  group: string;
  label?: string;
  checklist?: string;
};

const tasks: readonly Task[] = [
  { id: 'UX-42', title: 'Update the checkout summary', group: 'todo', label: 'Design' },
  { id: 'UX-48', title: 'Check keyboard shortcuts', group: 'todo' },
  {
    id: 'UX-36',
    title: 'Keep cart items after sign-in',
    group: 'active',
    label: 'Web',
    checklist: '2 of 5',
  },
  {
    id: 'UX-51',
    title: 'Review shipping estimates for international orders',
    group: 'active',
    label: 'Content',
  },
  { id: 'UX-39', title: 'Test guest checkout', group: 'review', checklist: '3 of 4' },
];

export function TaskBoard({
  sample = 'tasks',
  order = 'sorted',
  compact = false,
  readOnly = false,
  menuOnly = false,
  subject,
  onMove,
}: {
  sample?: 'tasks' | 'long' | 'empty' | 'restricted';
  order?: 'manual' | 'sorted';
  compact?: boolean;
  readOnly?: boolean;
  menuOnly?: boolean;
  subject?: { readonly 'data-wb-subject': '' };
  onMove?: MoveCard;
}) {
  const groups: Omit<BoardColumnProps, 'cards'>[] = [
    { id: 'todo', title: 'To do', status: 'neutral' },
    { id: 'active', title: 'In progress', status: 'info' },
    {
      id: 'review',
      title: sample === 'long' ? 'Waiting for accessibility and localization review' : 'In review',
      status: 'warning',
    },
    sample === 'restricted'
      ? {
          id: 'done',
          title: 'Done',
          marker: <Icon icon={LockSimpleIcon} size="s" aria-label="Requires approval" />,
          dropDisabledReason: 'Requires approval',
        }
      : { id: 'done', title: 'Done', status: 'success' },
  ];
  const { root, records, move, receipt } = useExampleMoves(
    () => {
      if (sample === 'empty') {
        return [];
      }
      return sample === 'long'
        ? tasks.map((task) =>
            task.id === 'UX-42'
              ? { ...task, title: 'Review CheckoutDeliveryAddressVerificationResponse' }
              : task,
          )
        : tasks;
    },
    groups,
    onMove,
  );
  const draggable = !readOnly && !menuOnly;
  return (
    <div ref={root} style={{ inlineSize: '100%', minInlineSize: 0 }}>
      <Board
        label="Tasks by stage"
        subject={subject}
        order={order}
        onMove={draggable ? move : undefined}
        columns={groups.map((group) => ({
          ...group,
          empty: 'No tasks',
          cards: records
            .filter((task) => task.group === group.id)
            .map((task) => (
              <BoardCard
                key={task.id}
                cardId={draggable ? task.id : undefined}
                title={task.title}
                context={!compact && task.id}
                actions={
                  !readOnly && (
                    <MoveMenu
                      item={task}
                      groups={groups}
                      move={move}
                      ordered={order === 'manual' ? records : undefined}
                    />
                  )
                }
                footer={
                  !compact &&
                  (task.label || task.checklist) && (
                    <>
                      {task.label && <Badge size="s">{task.label}</Badge>}
                      {task.checklist && (
                        <span className="task-checklist">
                          <Icon icon={CheckSquareIcon} size="s" usage="slot" />
                          <VisuallyHidden>Checklist</VisuallyHidden>
                          <bdi>{task.checklist}</bdi>
                        </span>
                      )}
                    </>
                  )
                }
              />
            )),
        }))}
      />
      <VisuallyHidden role="status">{receipt}</VisuallyHidden>
    </div>
  );
}
