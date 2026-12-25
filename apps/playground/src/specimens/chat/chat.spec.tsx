import { Link } from '@docouno/unica';
import { defineComponent } from '../../workbench/types.js';
import { ExampleSurface } from '../shared/example-surface.js';
import {
  ConversationStudy,
  FullPageChat,
  NotebookStudy,
  ReviewDetails,
  ReviewPlan,
} from './chat.examples.js';

const studyImport = "import { ConversationStudy } from './chat.examples.js';";

export default defineComponent({
  id: 'chat',
  title: 'Chat',
  category: 'Surfaces & Structure',
  componentName: 'ChatComposer',
  status: 'Proto',
  summary:
    'A transcript, authored messages and a multiline composer with optional context and tools.',
  form: 'inline',
  props: {
    initialContext: {
      kind: 'boolean',
      group: 'Anatomy',
      demo: true,
      default: true,
      label: 'Page context',
      description: 'Start with the current page above the editor.',
    },
  },
  render: ({ ctx, values }) => (
    <ExampleSurface surface={ctx.surface}>
      <div {...ctx.subject}>
        <ConversationStudy standalone {...values} formMarker={ctx.form} />
      </div>
    </ExampleSurface>
  ),
  code: ({ initialContext }) =>
    `${studyImport}\n\n<ConversationStudy standalone initialContext={${initialContext}} />`,
  states: [
    {
      id: 'anatomy',
      title: 'Composer anatomy',
      rows: 'initialContext',
      caption:
        'The current page appears above the draft when selected. The editor and its tools keep their positions relative to each other.',
    },
  ],
  cases: [
    {
      id: 'plan',
      title: 'Plan in progress',
      kind: 'content',
      mode: 'pinned',
      caption:
        'The first task is complete. Another is underway and the last has not started. Expand or collapse the same list.',
      render: ({ ctx }) => (
        <ExampleSurface surface={ctx.surface}>
          <ReviewPlan run={{ status: 'working', elapsed: 2000, started: 0, matches: false }} />
        </ExampleSurface>
      ),
    },
    {
      id: 'details',
      title: 'Review a plan before starting',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption: 'Inspect the proposed steps, start the local review, then stop or run it again.',
      render: ({ ctx }) => (
        <ExampleSurface surface={ctx.surface}>
          <ReviewDetails />
        </ExampleSurface>
      ),
    },
    {
      id: 'reply',
      title: 'Multiline reply',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption: 'Enter inserts a line. Send or Ctrl/⌘ + Enter adds the draft to the local thread.',
      render: ({ ctx }) => (
        <ExampleSurface surface={ctx.surface}>
          <ConversationStudy standalone notebook={false} />
        </ExampleSurface>
      ),
    },
  ],
  compositions: [
    {
      id: 'full-page',
      title: 'Full-page chat',
      mode: 'live',
      reset: true,
      caption:
        'An assistant conversation with a scrollable history and a fixed place to write. The current page is available as context.',
      render: ({ ctx }) => (
        <ExampleSurface surface={ctx.surface}>
          <div className="chat-page-link">
            <Link size="body-s" external target="_blank" href={`./chat.html?theme=${ctx.theme.id}`}>
              Open full-page chat
            </Link>
          </div>
          <FullPageChat />
        </ExampleSurface>
      ),
      code: "import { FullPageChat } from './chat.examples.js';\n\n<FullPageChat />",
    },
    {
      id: 'notebook',
      title: 'Notebook side panel',
      mode: 'live',
      reset: true,
      controls: {
        placement: {
          kind: 'enum',
          label: 'Placement',
          choices: [
            { value: 'page', label: 'Chat page' },
            { value: 'panel', label: 'Side panel' },
          ],
          default: 'panel',
        },
      },
      caption:
        'Replay the sample review with Retry response. Expand the source in the first reply, then apply the edit to the checklist. Placement moves the conversation between a page and a side panel.',
      render: ({ ctx }) => (
        <ExampleSurface surface={ctx.surface}>
          <NotebookStudy panel={ctx.story?.controls.placement === 'panel'} />
        </ExampleSurface>
      ),
      code: "import { NotebookStudy } from './chat.examples.js';\n\n<NotebookStudy />",
    },
    {
      id: 'team',
      title: 'A compact team thread',
      mode: 'live',
      reset: true,
      caption:
        'Add a page or drop files into a reply. This team uses the same composer as the notebook.',
      render: ({ ctx }) => (
        <ExampleSurface surface={ctx.surface}>
          <ConversationStudy notebook={false} />
        </ExampleSurface>
      ),
      code: `${studyImport}\n\n<ConversationStudy notebook={false} />`,
    },
  ],
});
