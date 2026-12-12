import { Text } from '@docouno/unica';
import { HighlightText } from '../../prototypes/highlight-text/highlight-text.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  ActiveCommand,
  LiteralMatches,
  SearchExcerpt,
  UnicodeMatches,
  activeCommandCode,
  searchExcerptCode,
} from './highlight-text.examples.js';

export default defineComponent({
  id: 'highlight-text',
  title: 'HighlightText',
  category: 'Typography',
  status: 'Proto',
  summary: 'Mark literal search matches inside existing text.',
  props: {
    text: {
      kind: 'string',
      group: 'Content',
      default: 'Review the release notes',
      description: 'Displays the source text with its original characters and casing.',
    },
    query: {
      kind: 'string',
      group: 'Search',
      default: 'release',
      examples: ['release', 'notes', 'policy', ''],
      description: 'Finds case-insensitive, literal matches. An empty query shows plain text.',
    },
  },
  code: ({ text, query }) =>
    `import { HighlightText } from '../../prototypes/highlight-text/highlight-text.proto.js';

<HighlightText dir="auto" text={${JSON.stringify(text)}} query={${JSON.stringify(query)}} />`,
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Text as="p" size="body-m" style={{ maxInlineSize: '38ch', overflowWrap: 'anywhere' }}>
        <HighlightText {...ctx.subject} dir="auto" {...values} />
      </Text>
    ),
    'border-box',
  ),
  states: [
    {
      id: 'query',
      title: 'Matching, missing and empty queries',
      rows: 'query',
    },
  ],
  cases: [
    {
      id: 'literal',
      title: 'Literal punctuation and casing',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Change the query to compare letter and bracket matches. Angle brackets stay visible.',
      controls: {
        query: {
          kind: 'enum',
          label: 'Query',
          choices: ['a', '[', { value: 'clear', label: 'Empty' }],
          default: 'a',
        },
      },
      reset: true,
      render: withOverlaySurface(LiteralMatches, 'border-box'),
    },
    {
      id: 'unicode',
      title: 'Unicode matching',
      kind: 'content',
      mode: 'pinned',
      caption:
        'From top to bottom, no match, a match after the dotted capital, and the first non-overlapping match.',
      render: withOverlaySurface(UnicodeMatches, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'active-command',
      title: 'Matches in an active command',
      surface: 'overlay',
      overlayStage: true,
      mode: 'live',
      caption:
        'Use Up and Down to move the active row. Change the query to see how matches follow the input.',
      code: activeCommandCode,
      render: ActiveCommand,
    },
    {
      id: 'search-excerpt',
      title: 'Result excerpt',
      mode: 'pinned',
      caption: 'Two matches share the text baseline and wrap naturally with the excerpt.',
      code: searchExcerptCode,
      render: withOverlaySurface(SearchExcerpt, 'border-box'),
    },
  ],
});
