import type { Values } from '../../workbench/types.js';
import { taskGroups, taskRecords } from '../../examples/board/task-data.js';

// Emit only the imports and behaviors needed for the selected example.
export function boardExample(values: Values, menuOnly = false): string {
  const { readOnly, compact, sample } = values;
  const manual = values.order === 'manual';
  const draggable = !readOnly && !menuOnly;
  const visible = taskRecords(sample);
  const groups = taskGroups(sample);
  return `import '@docouno/unica/styles.css';
import { Board, BoardCard, BoardColumn, Badge, Icon, VisuallyHidden${readOnly ? '' : ', IconButton, Menu, MenuTrigger, MenuContent, MenuItem' + (manual ? ', MenuSub, MenuSubTrigger, MenuSubContent' : '')} } from '@docouno/unica';
import { CheckSquareIcon, LockSimpleIcon${readOnly ? '' : ', DotsThreeIcon'} } from '@phosphor-icons/react';
${draggable ? "import { useBoardDrag } from '@docouno/unica/dnd';" : ''}
${readOnly ? '' : "import { useId, useState } from 'react';"}

const groups = ${JSON.stringify(groups)};
const initial = ${JSON.stringify(visible)};

export function Example() {
  ${
    readOnly
      ? 'const tasks = initial;'
      : `
  const [tasks, setTasks] = useState(initial);
  const [receipt, setReceipt] = useState('');
  const [menuId, setMenuId] = useState(null);
  const prefix = useId();
  function move({cardId, columnId, beforeId}, focus = false) {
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
    if (focus) requestAnimationFrame(() => {
      const action = document.getElementById(prefix + cardId);
      action?.focus({preventScroll: true});
      action?.closest('article')?.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
    });
  }
  ${draggable ? "const drag = useBoardDrag({ order: '" + (manual ? 'manual' : 'sorted') + "', onMove: move });" : ''}
  function menu(task) {
    return <Menu size="s" open={menuId === task.id} onOpenChange={open => setMenuId(open ? task.id : null)}>
      <MenuTrigger asChild>
        <IconButton id={prefix + task.id} style={{ color: 'var(--fg-muted)' }} aria-label={'Move ' + task.title}
          icon={DotsThreeIcon} variant="ghost" tone="neutral" size="s" />
      </MenuTrigger>
      <MenuContent align="end">
        {menuId === task.id && groups.map(group => {
          const intent = {cardId:task.id, columnId:group.id};
          if (group.dropDisabledReason) return <MenuItem key={group.id} disabled description={group.dropDisabledReason}>{group.title}</MenuItem>;
          ${
            manual
              ? `
          const members = tasks.filter(t => t.group === group.id);
          const peers = members.filter(t => t.id !== task.id);
          if (!peers.length) return <MenuItem key={group.id} disabled={group.id === task.group}
            onClick={() => move({...intent,beforeId:null}, true)}>{group.title}</MenuItem>;
          return <MenuSub key={group.id}>
            <MenuSubTrigger>{group.title}</MenuSubTrigger>
            <MenuSubContent>
              {[...peers,null].map((peer,i) => <MenuItem key={peer?.id ?? ''}
                disabled={members[i]?.id === task.id}
                onClick={() => move({...intent,beforeId:peer?.id ?? null}, true)}>
                {!peer ? 'At the bottom' : i === 0 ? 'At the top' : 'Before ' + peer.title}
              </MenuItem>)}
            </MenuSubContent>
          </MenuSub>;`
              : `
          return <MenuItem key={group.id} disabled={group.id === task.group}
            onClick={() => move(intent, true)}>{group.title}</MenuItem>;`
          }
        })}
      </MenuContent>
    </Menu>;
  }`
  }
  return <>
    <Board aria-label="Tasks by stage"${draggable ? ' ref={drag}' : ''}>
      {groups.map(group =>
        <BoardColumn key={group.id} columnId={group.id} title={group.title} empty="No tasks"
          {...(group.dropDisabledReason ? {marker:<Icon icon={LockSimpleIcon} size="s" aria-label={group.dropDisabledReason}/>,dropDisabledReason:group.dropDisabledReason} : {status:group.status})}>
          {tasks.filter(t => t.group === group.id).map(task =>
            <BoardCard key={task.id} title={task.title}${draggable ? ' cardId={task.id}' : ''}
              ${readOnly ? '' : 'actions={menu(task)}'}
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
