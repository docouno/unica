import { NotesBoard } from '../../prototypes/board/notes-board.proto.js';
import { TaskBoard } from '../../prototypes/board/task-board.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { choice, eventProp, toggle } from '../control-props.js';
import { previewProps } from '../preview-code.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { TeamBoard } from './team-board.js';
import teamSource from './team-board.tsx?raw';

function example(props: string): string {
  return `import '@docouno/unica/styles.css';
import { TaskBoard } from '../../prototypes/board/task-board.proto.js';

export function Example() {
  return <TaskBoard${props} />;
}`;
}

export default defineComponent({
  id: 'board',
  title: 'Board',
  category: 'Data',
  status: 'Proto',
  summary:
    'Group cards in columns. Move between groups or choose an exact position within a group.',
  preview: {
    defaultTheme: 'frost-dark',
    fitViewport: true,
    caption:
      'Drag a task or use its menu. Sorted puts the latest change first here. Manual lets you choose a position. Read-only tasks are static.',
  },
  props: {
    order: choice(
      'Behavior',
      'Who places a moved card within the destination.',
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
      ...toggle('Behavior', 'Remove move actions and turn off dragging.'),
      demo: true,
    },
    onMove: eventProp('Inspect the card, destination and optional insertion anchor.', 'handleMove'),
  },
  code: (values) => example(previewProps(values)),
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <TaskBoard
        key={values.sample}
        {...values}
        subject={ctx.subject}
        onMove={(cardId, columnId, beforeId) =>
          ctx.action('onMove')(
            beforeId === undefined ? { cardId, columnId } : { cardId, columnId, beforeId },
          )
        }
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
        'Long words wrap clear of the menu. Compare the first row under one-line and multiline headings.',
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
        'Place a task between the two in progress, then move it to the top of that column. Try the same placement from the menu. Escape cancels a drag.',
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
      caption:
        'Drag over Done or check the menu. Both explain the restriction. Try In review to place the task.',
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
      id: 'menu',
      title: 'Reorder by menu',
      mode: 'live',
      reset: true,
      caption: 'Use the visible menu on a task to choose a group and position. Dragging is off.',
      code: example(' order="manual" menuOnly'),
      render: withOverlaySurface(
        ({ ctx }) => <TaskBoard order="manual" menuOnly subject={ctx.subject} />,
        'border-box',
      ),
    },
  ],
});
