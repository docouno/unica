import { Badge, Board, BoardColumn, BoardCard, Icon, VisuallyHidden } from '@docouno/unica';
import { CheckSquareIcon, LockSimpleIcon } from '@phosphor-icons/react';
import { useBoardDrag, type BoardMove } from '@docouno/unica/dnd';
import { useExampleMoves } from './use-example-moves.js';

import { taskGroups, taskRecords } from './task-data.js';

export function TaskBoard({
  sample = 'tasks',
  order = 'sorted',
  compact = false,
  readOnly = false,
  subject,
  onMove,
}: {
  sample?: 'tasks' | 'long' | 'empty' | 'restricted';
  order?: 'manual' | 'sorted';
  compact?: boolean;
  readOnly?: boolean;
  subject?: { readonly 'data-wb-subject': '' };
  onMove?: (move: BoardMove) => void;
}) {
  const groups = taskGroups(sample);
  const { records, move, receipt } = useExampleMoves(() => taskRecords(sample), groups);
  const draggable = !readOnly;
  const drag = useBoardDrag({
    order,
    disabled: !draggable,
    onMove: (intent) => {
      onMove?.(intent);
      move(intent);
    },
  });
  return (
    <div style={{ inlineSize: '100%', minInlineSize: 0 }}>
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
