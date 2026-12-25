import type { Values } from '../../workbench/types.js';
import { taskGroups, taskRecords } from '../../examples/board/task-data.js';

// Emit only the imports and behaviors needed for the selected example.
export function boardExample(values: Values): string {
  const { readOnly, compact, sample } = values;
  const manual = values.order === 'manual';
  const draggable = !readOnly;
  const visible = taskRecords(sample);
  const groups = taskGroups(sample);
  return `import '@docouno/unica/styles.css';
import { Board, BoardCard, BoardColumn, Badge, Icon, VisuallyHidden } from '@docouno/unica';
import { CheckSquareIcon, LockSimpleIcon } from '@phosphor-icons/react';
${draggable ? "import { useBoardDrag } from '@docouno/unica/dnd';" : ''}
${readOnly ? '' : "import { useState } from 'react';"}

const groups = ${JSON.stringify(groups)};
const initial = ${JSON.stringify(visible)};

export function Example() {
  ${
    readOnly
      ? 'const tasks = initial;'
      : `
  const [tasks, setTasks] = useState(initial);
  const [receipt, setReceipt] = useState('');
  function move({cardId, columnId, beforeId}) {
    const group = groups.find(g => g.id === columnId);
    const task = tasks.find(t => t.id === cardId);
    if (!task || !group || group.dropDisabledReason) return;
    const rest = tasks.filter(t => t.id !== cardId);
    const index = beforeId === undefined ? 0 : beforeId === null ? rest.length :
      rest.findIndex(t => t.id === beforeId && t.group === columnId);
    if (index < 0) return;
    rest.splice(index, 0, {...task, group: columnId});
    setTasks(rest);
    const position = rest.filter(t => t.group === columnId).findIndex(t => t.id === cardId) + 1;
    setReceipt(task.title + ' moved to ' + group.title + ', position ' + position);
  }
  ${draggable ? "const drag = useBoardDrag({ order: '" + (manual ? 'manual' : 'sorted') + "', onMove: move });" : ''}
`
  }
  return <>
    <Board aria-label="Tasks by stage"${draggable ? ' ref={drag}' : ''}>
      {groups.map(group =>
        <BoardColumn key={group.id} columnId={group.id} title={group.title} empty="No tasks"
          {...(group.dropDisabledReason ? {marker:<Icon icon={LockSimpleIcon} size="s" aria-label={group.dropDisabledReason}/>,dropDisabledReason:group.dropDisabledReason} : {status:group.status})}>
          {tasks.filter(t => t.group === group.id).map(task =>
            <BoardCard key={task.id} title={task.title}${draggable ? ' cardId={task.id}' : ''}
              ${
                compact
                  ? ''
                  : `context={task.id} footer={(task.label || task.checklist) && <>
                {task.label && <Badge size="s">{task.label}</Badge>}
                {task.checklist && <span style={{marginInlineStart:'auto'}}>
                  <Icon icon={CheckSquareIcon} size="s" usage="slot" /> <VisuallyHidden>Checklist</VisuallyHidden><bdi>{task.checklist}</bdi>
                </span>}
              </>}`
              }
            />
          )}
        </BoardColumn>
      )}
    </Board>
    ${readOnly ? '' : '<VisuallyHidden role="status">{receipt}</VisuallyHidden>'}
  </>;
}`;
}
