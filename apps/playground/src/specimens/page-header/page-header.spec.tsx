import { Badge, Button, Icon, Link, PageHeader, Text } from '@docouno/unica';
import { BooksIcon, ExportIcon, PlusIcon } from '@phosphor-icons/react/ssr';
import { defineComponent } from '../../workbench/types.js';
import { choice } from '../control-props.js';
import { previewProps } from '../preview-code.js';

const longTitle = 'Infrastructure reliability and incident response documentation';
const subtitle = 'Review service ownership, escalation paths, and recovery procedures.';

function Meta() {
  return (
    <>
      <Text as="span" size="caption-l" color="secondary">
        28 runbooks
      </Text>
      <Text as="span" size="caption-l" color="secondary">
        Core Infrastructure
      </Text>
    </>
  );
}

function Actions() {
  return (
    <>
      <Button asChild size="s" tone="neutral" variant="secondary" iconLeft={ExportIcon}>
        <a href="?item=03-document-collection">Browse exports</a>
      </Button>
      <Button asChild size="s" iconLeft={PlusIcon}>
        <a href="?item=05-rich-editor">New document</a>
      </Button>
    </>
  );
}

export default defineComponent({
  id: 'page-header',
  title: 'PageHeader',
  category: 'Layout',
  status: 'UI',
  summary: 'A page heading with optional supporting content and trailing actions.',
  props: {
    title: {
      kind: 'string',
      publicType: 'ReactNode',
      group: 'Heading',
      default: 'Engineering runbooks',
      examples: ['Engineering runbooks', longTitle],
      description: 'Visible page heading.',
    },
    level: choice(
      'Heading',
      'Set the semantic heading level independently of its size.',
      ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      'h1',
    ),
    description: {
      kind: 'string',
      publicType: 'ReactNode',
      group: 'Heading',
      default: subtitle,
      description: 'Supporting text under the heading.',
    },
    eyebrow: {
      kind: 'string',
      publicType: 'ReactNode',
      group: 'Heading',
      default: 'Knowledge base',
      description: 'Optional context above the heading.',
    },
    mark: {
      kind: 'slot',
      group: 'Heading',
      default: 'none',
      description: 'Decorative artwork beside the title.',
      choices: [{ value: 'none' }, { value: 'books', label: 'Books icon' }],
    },
    status: {
      kind: 'slot',
      group: 'Heading',
      default: 'none',
      description: 'Status alongside the heading, outside its accessible name.',
      choices: [{ value: 'none' }, { value: 'synced', label: 'Sync badge' }],
    },
    meta: {
      kind: 'slot',
      group: 'Content',
      default: 'records',
      description: 'Metadata below the description.',
      choices: [{ value: 'none' }, { value: 'records', label: 'Count and owner' }],
    },
    actions: {
      kind: 'slot',
      group: 'Content',
      default: 'links',
      description: 'Trailing actions that wrap below the copy when space runs out.',
      choices: [{ value: 'none' }, { value: 'links', label: 'Two links' }],
    },
  },
  component: PageHeader,
  slotRenderers: {
    mark: { books: <Icon icon={BooksIcon} size="l" usage="slot" /> },
    status: {
      synced: (
        <Badge size="s" status="success" dot>
          Synced 2m ago
        </Badge>
      ),
    },
    meta: { records: <Meta /> },
    actions: { links: <Actions /> },
  },
  code: ({ title, level, eyebrow, description, mark, status, meta, actions }) =>
    `import { Badge, Button, Icon, PageHeader, Text } from '@docouno/unica';
import { BooksIcon, ExportIcon, PlusIcon } from '@phosphor-icons/react/ssr';

<PageHeader${previewProps({ title, level, eyebrow, description }, { level: 'h1', eyebrow: '', description: '' })}
  ${mark === 'books' ? 'mark={<Icon icon={BooksIcon} size="l" usage="slot" />}' : ''}
  ${status === 'synced' ? 'status={<Badge size="s" status="success" dot>Synced 2m ago</Badge>}' : ''}
  ${
    meta === 'records'
      ? `meta={<>
        <Text as="span" size="caption-l" color="secondary">28 runbooks</Text>
        <Text as="span" size="caption-l" color="secondary">Core Infrastructure</Text>
      </>}`
      : ''
  }
  ${
    actions === 'links'
      ? `actions={<>
        <Button asChild size="s" tone="neutral" variant="secondary" iconLeft={ExportIcon}>
          <a href="?item=03-document-collection">Browse exports</a>
        </Button>
        <Button asChild size="s" iconLeft={PlusIcon}>
          <a href="?item=05-rich-editor">New document</a>
        </Button>
      </>}`
      : ''
  }
/>`,
  states: [
    {
      id: 'slots',
      title: 'Metadata and actions',
      rows: 'meta',
      cols: 'actions',
      fixed: { description: '', eyebrow: '' },
    },
  ],
  cases: [
    {
      id: 'narrow',
      title: 'Long heading in a narrow content column',
      kind: 'content',
      mode: 'live',
      width: 390,
      caption:
        'Tab through both destinations. Metadata wraps within the copy and the actions move below it.',
      render: ({ ctx }) => (
        <PageHeader
          {...ctx.subject}
          title={longTitle}
          eyebrow="Knowledge base"
          description={subtitle}
          meta={<Meta />}
          actions={<Actions />}
        />
      ),
    },
  ],
  compositions: [
    {
      id: 'status',
      title: 'A status beside the page title',
      mode: 'pinned',
      caption:
        'The mark is decorative. The status has its own text after the heading and can wrap.',
      render: ({ ctx }) => (
        <PageHeader
          {...ctx.subject}
          title="Platform Engineering"
          mark={<Icon icon={BooksIcon} size="l" usage="slot" />}
          status={
            <Badge size="s" status="success" dot>
              Synced 2m ago
            </Badge>
          }
          description="Architecture decisions and runbooks owned by Core Infrastructure."
        />
      ),
      code: '<PageHeader title="Platform Engineering" mark={<Icon icon={BooksIcon} usage="slot" size="l" />} status={<Badge size="s" status="success" dot>Synced 2m ago</Badge>} description="Architecture decisions and runbooks owned by Core Infrastructure." />',
    },
    {
      id: 'records',
      title: 'Metadata and a destination',
      mode: 'live',
      render: ({ ctx }) => (
        <PageHeader
          {...ctx.subject}
          title="Runbook archive"
          meta={
            <>
              <Text as="span" size="caption-l">
                28 runbooks
              </Text>
              <Text as="span" size="caption-l">
                Updated this week
              </Text>
            </>
          }
          actions={<Link href="?item=03-document-collection">Browse runbooks</Link>}
        />
      ),
      code: '<PageHeader title="Runbook archive" meta={<><Text as="span" size="caption-l">28 runbooks</Text><Text as="span" size="caption-l">Updated this week</Text></>} actions={<Link href="?item=03-document-collection">Browse runbooks</Link>} />',
    },
  ],
});
