import { Badge, Board, BoardColumn, BoardCard, Icon, VisuallyHidden } from '@docouno/unica';
import { CheckSquareIcon, LockSimpleIcon } from '@phosphor-icons/react';
import { useBoardDrag, type BoardMove } from '@docouno/unica/dnd';
import { MoveMenu } from './move-menu.js';
import { useExampleMoves } from './use-example-moves.js';

import { taskGroups, taskRecords } from './task-data.js';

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
  onMove?: (move: BoardMove) => void;
}) {
  const groups = taskGroups(sample);
  const { root, records, move, receipt } = useExampleMoves(
    () => taskRecords(sample),
    groups,
    onMove,
  );
  const draggable = !readOnly && !menuOnly;
  const drag = useBoardDrag({
    order,
    disabled: !draggable,
    onMove: ({ cardId, columnId, beforeId }) => move(cardId, columnId, beforeId),
  });
  return (
    <div ref={root} style={{ inlineSize: '100%', minInlineSize: 0 }}>
      <Board aria-label="Tasks by stage" ref={drag} {...subject}>
        {groups.map((group) => (
          <BoardColumn
            key={group.id}
            data-group={group.id}
            columnId={group.id}
            title={group.title}
            {...(group.status
              ? { status: group.status }
              : {
                  marker: (
                    <Icon icon={LockSimpleIcon} size="s" aria-label={group.dropDisabledReason} />
                  ),
                })}
            dropDisabledReason={group.dropDisabledReason}
            empty="No tasks"
          >
            {records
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
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 'var(--space-4)',
                              marginInlineStart: 'auto',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            <Icon icon={CheckSquareIcon} size="s" usage="slot" />
                            <VisuallyHidden>Checklist</VisuallyHidden>
                            <bdi>{task.checklist}</bdi>
                          </span>
                        )}
                      </>
                    )
                  }
                />
              ))}
          </BoardColumn>
        ))}
      </Board>
      <VisuallyHidden role="status">{receipt}</VisuallyHidden>
    </div>
  );
}
