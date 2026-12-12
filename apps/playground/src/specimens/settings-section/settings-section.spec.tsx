import {
  Button,
  Link,
  SettingsGroup,
  SettingsSection,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
  Title,
} from '@docouno/unica';
import { defineComponent } from '../../workbench/types.js';
import { choice } from '../control-props.js';
import { previewProps } from '../preview-code.js';
import { ContactDialog, ContactFields, PreferencesRows } from './settings.examples.js';

const rows = `<SettingsGroup>
  <SettingsRow label="Weekly digest" controlId="digest" description="Send an email summary for subscribed projects." descriptionId="digest-description">
    <Switch id="digest" aria-describedby="digest-description" defaultChecked />
  </SettingsRow>
  <SettingsRow label="Delivery time" controlId="delivery-time">
    <Input size="s" id="delivery-time" name="delivery-time" defaultValue="09:00" />
  </SettingsRow>
  <SettingsRow label="Retention" description="Set by your workspace administrator.">
    <Text size="body-s" color="secondary">30 days</Text>
  </SettingsRow>
</SettingsGroup>`;

const fields = `<SettingsGroup layout="fields">
  <FormField label="Display name" controlId="name" description="Shown on shared reports." required>
    <Input id="name" name="display-name" defaultValue="Release team" width="full" required />
  </FormField>
  <FormField label="Delivery channel" controlId="channel" description="Where summaries arrive.">
    <Select id="channel" name="channel" width="full" defaultValue="email"
      options={[{ value: "email", label: "Email" }, { value: "inbox", label: "Workspace inbox" }]} />
  </FormField>
</SettingsGroup>`;

export default defineComponent({
  id: 'settings-section',
  title: 'SettingsSection & SettingsGroup',
  componentName: 'SettingsSection',
  category: 'Layout',
  status: 'UI',
  summary: 'Section headings, one framed group of rows, and inline field grids.',
  props: {
    title: {
      kind: 'string',
      publicType: 'ReactNode',
      group: 'Section',
      default: 'Notifications',
      description: 'Visible section heading.',
    },
    level: choice(
      'Section',
      'Set the semantic level of the section heading.',
      ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      'h2',
    ),
    description: {
      kind: 'string',
      publicType: 'ReactNode',
      group: 'Section',
      default: 'Choose which summaries your team receives.',
      description: 'Optional section description.',
    },
    action: {
      kind: 'slot',
      group: 'Section',
      default: 'none',
      choices: [{ value: 'none' }, { value: 'edit', label: 'Edit delivery' }],
      description: 'An optional action beside the section heading.',
    },
    layout: choice(
      'Group',
      'SettingsGroup arranges its children as framed rows or an unframed grid of fields.',
      ['rows', 'fields'],
      'rows',
    ),
  },
  render: ({ ctx, values }) => (
    <SettingsSection
      {...ctx.subject}
      title={values.title}
      level={values.level}
      description={values.description}
      action={
        values.action === 'edit' && (
          <Link href="?item=settings-section&tab=states&block=dialog">Edit delivery</Link>
        )
      }
    >
      {values.layout === 'fields' ? (
        <ContactFields />
      ) : (
        <SettingsGroup>
          <PreferencesRows />
        </SettingsGroup>
      )}
    </SettingsSection>
  ),
  code: ({ title, level, description, action, layout }) =>
    `import { FormField, Input, Link, Select, SettingsGroup, SettingsRow, SettingsSection, Switch, Text } from '@docouno/unica';

<SettingsSection${previewProps({ title, level, description }, { level: 'h2', description: '' })}
  ${action === 'edit' ? 'action={<Link href="?item=settings-section&tab=states&block=dialog">Edit delivery</Link>}' : ''}>
  ${layout === 'fields' ? fields : rows}
</SettingsSection>`,
  states: [{ id: 'layouts', title: 'Group arrangements', rows: 'layout', cols: 'action' }],
  cases: [
    {
      id: 'dividers',
      title: 'Dividers follow visible rows',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Remove or hide a row. The next visible pair shares one divider and the group keeps a single border.',
      controls: {
        missing: {
          kind: 'enum',
          label: 'Row visibility',
          default: 'none',
          choices: [
            { value: 'none', label: 'All rows' },
            { value: 'first', label: 'Remove first' },
            { value: 'middle', label: 'Remove middle' },
            { value: 'hidden-first', label: 'Hide first' },
            { value: 'hidden-middle', label: 'Hide middle' },
            { value: 'null', label: 'Middle renders null' },
          ],
        },
      },
      render: ({ ctx }) => (
        <SettingsGroup {...ctx.subject}>
          <PreferencesRows missing={ctx.story?.controls.missing} />
        </SettingsGroup>
      ),
    },
    {
      id: 'dialog',
      title: 'Independent fields in a portaled dialog',
      kind: 'behavior',
      mode: 'live',
      caption:
        'At a wide preview width, switch dialog widths while editing a draft. Open the channel list, then press Escape twice. Reopen the form to try Save and Reset.',
      overlayStage: true,
      reset: true,
      controls: { wide: { kind: 'boolean', label: 'Wide dialog', default: false } },
      render: ({ ctx }) => (
        <ContactDialog ctx={ctx} wide={ctx.story?.controls.wide === true} initialOpen />
      ),
    },
  ],
  compositions: [
    {
      id: 'table',
      title: 'A standalone section above a table',
      mode: 'live',
      caption: 'The heading and action adapt while the table supplies its own frame.',
      controls: { action: { kind: 'boolean', label: 'Show action', default: true } },
      render: ({ ctx }) => (
        <div className="settings-study-standalone">
          <Title as="h1" size="heading-l">
            Workspace settings
          </Title>
          <SettingsSection
            {...ctx.subject}
            title="Workspace access"
            description="Review which groups can share, publish, and manage documents across your workspace."
            action={
              ctx.story?.controls.action !== false && (
                <Button asChild size="s" variant="secondary" tone="neutral">
                  <a href="?item=07-invite-access-modal">Manage access</a>
                </Button>
              )
            }
          >
            <Table aria-label="Workspace access">
              <TableHeader>
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead>Access</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>Documentation</TableCell>
                  <TableCell>Publish</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </SettingsSection>
        </div>
      ),
      code: '<SettingsSection title="Workspace access" description="Review which groups can share, publish, and manage documents across your workspace." action={<Button asChild size="s" variant="secondary" tone="neutral"><a href="?item=07-invite-access-modal">Manage access</a></Button>}><Table aria-label="Workspace access"><TableHeader><TableRow><TableHead>Group</TableHead><TableHead>Access</TableHead></TableRow></TableHeader><TableBody><TableRow><TableCell>Documentation</TableCell><TableCell>Publish</TableCell></TableRow></TableBody></Table></SettingsSection>',
    },
    {
      id: 'fields',
      title: 'Unframed fields on a settings page',
      mode: 'live',
      caption: 'Compare this form width with the narrow dialog at the same viewport width.',
      render: ({ ctx }) => (
        <SettingsSection {...ctx.subject} title="Report delivery">
          <form {...ctx.form} className="settings-study-form" onSubmit={(e) => e.preventDefault()}>
            <ContactFields />
            <div>
              <Button type="reset" variant="secondary" tone="neutral">
                Reset fields
              </Button>
            </div>
          </form>
          <Text size="caption-l" color="secondary">
            Delivery preferences apply to new reports.
          </Text>
        </SettingsSection>
      ),
      code: `<SettingsSection title="Report delivery">
        <form onSubmit={(event) => event.preventDefault()} style={{ display: 'grid', gap: 16 }}>
          ${fields}
          <div><Button type="reset" variant="secondary" tone="neutral">Reset fields</Button></div>
        </form>
        <Text size="caption-l" color="secondary">Delivery preferences apply to new reports.</Text>
      </SettingsSection>`,
    },
  ],
});
