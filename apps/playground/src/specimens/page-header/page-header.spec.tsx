import { Badge, Button, Icon, Link, Text } from '@docouno/unica';
import { BooksIcon, ExportIcon, PlusIcon } from '@phosphor-icons/react/ssr';
import { PageHeader } from '../../prototypes/page-header/page-header.proto.js';
import { defineComponent } from '../../workbench/types.js';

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
  status: 'Proto',
  summary: 'A page heading with optional supporting content and trailing actions.',
  form: 'inline',
  props: {
    title: {
      kind: 'string',
      group: 'Heading',
      default: 'Engineering runbooks',
      examples: ['Engineering runbooks', longTitle],
      description: 'Visible page heading.',
    },
    description: {
      kind: 'string',
      group: 'Heading',
      default: subtitle,
      description: 'Supporting text under the heading.',
    },
    eyebrow: {
      kind: 'string',
      group: 'Heading',
      default: 'Knowledge base',
      description: 'Optional context above the heading.',
    },
    meta: {
      kind: 'boolean',
      group: 'Preview',
      default: true,
      demo: true,
      description: 'Show metadata.',
    },
    actions: {
      kind: 'boolean',
      group: 'Preview',
      default: true,
      demo: true,
      description: 'Show trailing actions.',
    },
  },
  render: ({ ctx, values }) => (
    <PageHeader
      {...ctx.subject}
      title={values.title}
      description={values.description}
      eyebrow={values.eyebrow}
      meta={values.meta && <Meta />}
      actions={values.actions && <Actions />}
    />
  ),
  code: (v) =>
    `import { Button, Text } from '@docouno/unica';
import { PageHeader } from './page-header.proto.js';

<PageHeader title={${JSON.stringify(v.title)}}${v.eyebrow ? ' eyebrow={' + JSON.stringify(v.eyebrow) + '}' : ''}${v.description ? ' description={' + JSON.stringify(v.description) + '}' : ''}${v.meta ? ' meta={<Text as="span">28 runbooks</Text>}' : ''}${v.actions ? ' actions={<Button asChild><a href="?item=05-rich-editor">New document</a></Button>}' : ''} />`,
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
      code: '<PageHeader title="Platform Engineering" mark={<Icon icon={BooksIcon} usage="slot" size="l" />} status={<Badge status="success" dot>Synced 2m ago</Badge>} />',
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
      code: '<PageHeader title="Runbook archive" meta={<><Text as="span">28 runbooks</Text><Text as="span">Updated this week</Text></>} actions={<Link href="?item=03-document-collection">Browse runbooks</Link>} />',
    },
  ],
});
