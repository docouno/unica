import { NotesBoard } from '../../prototypes/board/notes-board.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { choice, toggle } from '../control-props.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';

function example(props: string, embedded = false): string {
  const view = `<NotesBoard ${props} />`;
  return `import '@docouno/unica/styles.css';
import { NotesBoard } from '../../prototypes/board/notes-board.proto.js';

export function Example() {
  return ${embedded ? `<div style={{ inlineSize: '100%', maxWidth: 720 }}>${view}</div>` : view};
}`;
}

export default defineComponent({
  id: 'board',
  title: 'Board',
  category: 'Data',
  status: 'Proto',
  summary:
    'Compare automatic sorting with manual placement. Move a card by dragging it or using its menu.',
  preview: {
    defaultTheme: 'frost-dark',
    fitViewport: true,
    caption:
      'Select a title to preview the note. Use its menu to change the status. The latest edit appears first.',
  },
  props: {
    sample: {
      ...choice(
        'Content',
        'Choose a collection of notes.',
        ['release', 'architecture', 'empty', 'long'],
        'architecture',
      ),
      demo: true,
    },
    compact: { ...toggle('Content', 'Keep only the title and available actions.'), demo: true },
    readOnly: {
      ...toggle('Behavior', 'Allow opening a note without changing its status.'),
      demo: true,
    },
  },
  code: (values) =>
    example(
      'sample="' +
        values.sample +
        '" compact={' +
        values.compact +
        '} readOnly={' +
        values.readOnly +
        '}',
    ),
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <NotesBoard
        key={values.sample}
        sample={values.sample}
        compact={values.compact}
        readOnly={values.readOnly}
        subject={ctx.subject}
      />
    ),
    'border-box',
  ),
  states: [
    {
      id: 'density',
      title: 'Card density',
      rows: 'compact',
      caption: 'Compare title-only cards with the same records showing their area and owner.',
    },
    {
      id: 'permissions',
      title: 'Read access',
      rows: 'readOnly',
      fixed: { sample: 'long' },
      caption:
        'Read-only cards keep their title action. A long filename must wrap without covering the menu.',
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
        'Place a card between two neighbours, then move it to the top of that column. Try the same placement from the menu. Escape restores the original order.',
      render: ({ ctx }) => <NotesBoard manual subject={ctx.subject} />,
    },
    {
      id: 'move',
      title: 'Move to an empty column',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Move a draft to Deprecated using its menu, then open it. Check the counts and keyboard focus after the move. Reset restores the sample.',
      render: ({ ctx }) => <NotesBoard sample="architecture" subject={ctx.subject} />,
    },
    {
      id: 'narrow',
      title: 'Narrow column navigation',
      mode: 'live',
      kind: 'content',
      width: 360,
      caption: 'Jump to a status or scroll horizontally. The next column peeks into view.',
      render: ({ ctx }) => (
        <div style={{ inlineSize: 'min(100%, 360px)' }}>
          <NotesBoard sample="long" subject={ctx.subject} />
        </div>
      ),
    },
    {
      id: 'empty',
      title: 'Empty groups',
      mode: 'pinned',
      kind: 'surface',
      compareSurfaces: true,
      caption: 'Each status keeps a count and a quiet empty state.',
      render: withOverlaySurface(
        ({ ctx }) => <NotesBoard sample="empty" subject={ctx.subject} />,
        'border-box',
      ),
    },
  ],
  compositions: [
    {
      id: 'release',
      title: 'Release checklist',
      mode: 'live',
      reset: true,
      caption:
        'Change a status, then switch to Table. Both views share local edits and the visible fields.',
      code: example('views'),
      render: ({ ctx }) => <NotesBoard views subject={ctx.subject} />,
    },
    {
      id: 'embedded',
      title: 'In a specification',
      mode: 'live',
      reset: true,
      caption: 'Scroll sideways in a narrow article. Open a title for details.',
      code: example('sample="architecture" readOnly compact embedded', true),
      render: ({ ctx }) => (
        <div style={{ inlineSize: '100%', maxWidth: 720 }}>
          <NotesBoard sample="architecture" readOnly compact embedded subject={ctx.subject} />
        </div>
      ),
    },
  ],
});
