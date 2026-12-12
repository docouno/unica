import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { BoundedListing, configSource, ExpandQuery, RetryCommand } from './code-block.examples.js';
import { longSource } from './query-source.js';

export default defineComponent({
  id: 'code-block',
  title: 'CodeBlock',
  category: 'Typography',
  status: 'Proto',
  summary:
    'Present a source listing with a stable header, code scroll area and optional line numbers.',
  props: {
    source: {
      kind: 'enum',
      group: 'Content',
      label: 'Source sample',
      demo: true,
      choices: [
        { value: configSource, label: 'Indented configuration' },
        { value: configSource + '\n', label: 'With final newline' },
        { value: 'interval = "15m"', label: 'Single setting' },
      ],
      default: configSource,
      description: 'Choose a complete source sample, including its original tabs and line breaks.',
    },
    language: {
      kind: 'string',
      group: 'Content',
      default: 'TOML · sync configuration',
      examples: ['', 'TOML · sync configuration'],
      description: 'Visible language or file label.',
    },
    lineNumbers: {
      kind: 'boolean',
      group: 'Content',
      default: false,
      description: 'Show a decorative gutter with one-based line numbers.',
    },
    copy: {
      kind: 'boolean',
      group: 'Actions',
      default: true,
      description: 'Show an action that copies the entire source.',
    },
  },
  code: ({ source, language, copy, lineNumbers }) =>
    `import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';

<CodeBlock source={${JSON.stringify(source)}}${language ? ` language={${JSON.stringify(language)}}` : ''}${copy ? '' : ' copy={false}'}${lineNumbers ? ' lineNumbers' : ''} />`,
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <div style={{ inlineSize: 'min(100%, 36rem)' }}>
        <CodeBlock {...ctx.subject} {...values} />
      </div>
    ),
    'border-box',
  ),
  states: [
    {
      id: 'chrome',
      title: 'Header and line numbers',
      rows: 'lineNumbers',
      cols: 'copy',
      caption: 'Compare the gutter and copy action with the same source.',
    },
    {
      id: 'language',
      title: 'Optional language label',
      rows: 'language',
      cols: 'copy',
      caption: 'The header takes space only when it has a label or an action.',
    },
  ],
  cases: [
    {
      id: 'bounded',
      title: 'Selectable, highlighted query',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Tab from Copy code to the query. Use the arrow keys to scroll, or select across two lines to copy an excerpt.',
      controls: {
        syntax: { kind: 'boolean', label: 'Syntax decoration', default: true },
      },
      render: withOverlaySurface(BoundedListing, 'border-box'),
    },
    {
      id: 'empty',
      title: 'Empty source',
      kind: 'content',
      mode: 'live',
      caption:
        'The empty listing has a single line of space and its copy action writes an empty string.',
      render: withOverlaySurface(
        ({ ctx }) => <CodeBlock {...ctx.subject} source="" />,
        'border-box',
      ),
    },
  ],
  compositions: [
    {
      id: 'retry-command',
      title: 'Recovery command',
      mode: 'live',
      caption: 'A warning explains the action, followed by a command the reader can copy.',
      code: `import { Alert, AlertDescription, AlertTitle } from '@docouno/unica';
import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';

<>
  <Alert size="s" status="warning" role="none">
    <AlertTitle>Archive transfer paused</AlertTitle>
    <AlertDescription><bdi>Check that the archive directory is writable before retrying.</bdi></AlertDescription>
  </Alert>
  <CodeBlock
    language="Shell"
    source="archive sync --resume --target ./exports"
    scrollLabel="Archive retry command"
    copyLabel="Copy retry command"
    copyMessages={{ success: 'Command copied', error: 'Could not copy the command' }}
  />
</>`,
      render: withOverlaySurface(RetryCommand, 'border-box'),
    },
    {
      id: 'expand-query',
      title: 'Query in a disclosure',
      mode: 'live',
      caption: 'A details section keeps the source available on demand.',
      code: `import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@docouno/unica';
import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';

<Collapsible size="s" defaultOpen>
  <CollapsibleTrigger>Show the source query</CollapsibleTrigger>
  <CollapsibleContent>
    <CodeBlock language="SQL" source={${JSON.stringify(longSource)}} lineNumbers />
  </CollapsibleContent>
</Collapsible>`,
      render: withOverlaySurface(ExpandQuery, 'border-box'),
    },
  ],
});
