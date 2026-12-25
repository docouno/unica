import { NotesBoard } from '../../examples/board/notes-board.js';
import { TaskBoard } from '../../examples/board/task-board.js';
import { defineComponent } from '../../workbench/types.js';
import { choice, eventProp, toggle } from '../control-props.js';
import { boardExample } from './board-example.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { TeamBoard } from './team-board.js';
import teamSource from './team-board.tsx?raw';

export default defineComponent({
  id: 'board',
  title: 'Board',
  category: 'Data',
  status: 'UI',
  componentName: 'Board',
  summary:
    'Group cards in columns. Move between groups or choose an exact position within a group.',
  preview: {
    defaultTheme: 'frost-dark',
    fitViewport: true,
    caption:
      'Drag a task, hold it on touch, or press Space and use the arrow keys. Sorted puts the latest change first here. Manual lets you choose a position. Read-only tasks are static.',
  },
  props: {
    order: choice(
      'Behavior',
      'Choose sorted or manual placement in useBoardDrag.',
      ['sorted', 'manual'],
      'sorted',
    ),
    sample: {
      ...choice(
        'Content',
        'Try different task sets and a group that requires approval.',
        ['tasks', 'long', 'restricted', 'empty'],
        'tasks',
      ),
      demo: true,
    },
    compact: { ...toggle('Content', 'Keep only the title and available actions.'), demo: true },
    readOnly: {
      ...toggle('Behavior', 'Turn off movement.'),
      demo: true,
    },
    onMove: eventProp(
      'useBoardDrag requests a move with a stable card, group and optional insertion anchor.',
      'handleMove',
      '(move: BoardMove) => void',
    ),
  },
  code: (values) => boardExample(values),
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <TaskBoard
        key={values.sample}
        {...values}
        subject={ctx.subject}
        onMove={(move) => ctx.action('onMove')(move)}
      />
    ),
    'border-box',
  ),
  states: [
    {
      id: 'density',
      title: 'Card density',
      rows: 'compact',
      caption: 'Compare the same tasks with and without identifiers, labels and checklists.',
    },
    {
      id: 'permissions',
      title: 'Long names and access',
      rows: 'readOnly',
      fixed: { sample: 'long' },
      caption:
        'Long words wrap within the card. Compare the first row under one-line and multiline headings.',
    },
  ],
  cases: [
    {
      id: 'placement',
      title: 'Choose a position',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Place a task between the two in progress, then move it to the top of that column. Repeat with Space, arrow keys and Enter. Escape cancels a drag.',
      render: ({ ctx }) => <TaskBoard order="manual" subject={ctx.subject} />,
    },
    {
      id: 'move',
      title: 'Move to an empty column',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Move a task to Done. The whole column accepts it. Move it back into To do and the latest change appears first.',
      render: ({ ctx }) => <TaskBoard subject={ctx.subject} />,
    },
    {
      id: 'restricted',
      title: 'Approval required',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption: 'Drag over Done to see the restriction. Try In review to place the task.',
      render: ({ ctx }) => <TaskBoard sample="restricted" order="manual" subject={ctx.subject} />,
    },
    {
      id: 'narrow',
      title: 'Horizontal scrolling',
      mode: 'live',
      kind: 'content',
      width: 360,
      reset: true,
      caption:
        'Scroll sideways or swipe across the cards. With a keyboard, focus the strip and use the arrow keys.',
      render: ({ ctx }) => (
        <div style={{ inlineSize: 'min(100%, 360px)' }}>
          <TaskBoard sample="long" subject={ctx.subject} />
        </div>
      ),
    },
    {
      id: 'empty',
      title: 'Empty groups',
      mode: 'pinned',
      kind: 'surface',
      compareSurfaces: true,
      caption: 'Each group keeps its count and empty message.',
      render: withOverlaySurface(
        ({ ctx }) => <TaskBoard sample="empty" subject={ctx.subject} />,
        'border-box',
      ),
    },
    {
      id: 'open',
      title: 'Open without editing',
      mode: 'live',
      kind: 'behavior',
      caption:
        'Open a note, then dismiss the preview. The title keeps focus. There is no move command.',
      render: ({ ctx }) => (
        <NotesBoard sample="architecture" readOnly compact subject={ctx.subject} />
      ),
    },
  ],
  compositions: [
    {
      id: 'teams',
      title: 'Group by team',
      mode: 'pinned',
      caption:
        'Avatars identify teams. The first card combines two badges in its footer. Other cards omit that row.',
      code: teamSource,
      render: withOverlaySurface(({ ctx }) => <TeamBoard subject={ctx.subject} />, 'border-box'),
    },
    {
      id: 'keyboard',
      title: 'Reorder with the keyboard',
      mode: 'live',
      reset: true,
      caption:
        'Focus a task and press Space. Move between groups and positions with the arrow keys. Enter places it and Escape cancels.',
      code: boardExample({ order: 'manual' }),
      render: withOverlaySurface(
        ({ ctx }) => <TaskBoard order="manual" subject={ctx.subject} />,
        'border-box',
      ),
    },
  ],
});
