import { choice } from '../control-props.js';
import {
  Button,
  Link,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
  Title,
} from '@docouno/unica';
import {
  SettingsGroup,
  SettingsSection,
} from '../../prototypes/settings-section/settings-section.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { ContactDialog, ContactFields, PreferencesRows } from './settings.examples.js';

export default defineComponent({
  id: 'settings-section',
  title: 'SettingsSection & SettingsGroup',
  componentName: 'SettingsSection',
  category: 'Layout',
  status: 'Proto',
  summary: 'Section headings, one framed group of rows, and inline field grids.',
  form: 'inline',
  props: {
    title: {
      kind: 'string',
      group: 'Section',
      default: 'Notifications',
      description: 'Visible section heading.',
    },
    description: {
      kind: 'string',
      group: 'Section',
      default: 'Choose which summaries your team receives.',
      description: 'Optional section description.',
    },
    action: {
      kind: 'boolean',
      group: 'Preview',
      default: false,
      demo: true,
      description: 'Show a section action.',
    },
    layout: choice(
      'Group',
      'Framed rows or an unframed grid of independent fields.',
      ['rows', 'fields'],
      'rows',
    ),
  },
  render: ({ ctx, values }) => (
    <SettingsSection
      {...ctx.subject}
      title={values.title}
      description={values.description}
      action={
        values.action && (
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
  code: (v) => `import { FormField, Input, Link, SettingsRow } from '@docouno/unica';
import { SettingsGroup, SettingsSection } from './settings-section.proto.js';

<SettingsSection title={${JSON.stringify(v.title)}}${v.description ? ' description={' + JSON.stringify(v.description) + '}' : ''}${v.action ? ' action={<Link href="?item=settings-section&tab=states&block=dialog">Edit delivery</Link>}' : ''}>
  ${
    v.layout === 'fields'
      ? '<SettingsGroup layout="fields"><FormField label="Display name" controlId="name"><Input id="name" name="display-name" /></FormField></SettingsGroup>'
      : '<SettingsGroup><SettingsRow label="Retention">30 days</SettingsRow></SettingsGroup>'
  }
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
        <div className="settings-proto-standalone">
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
      code: '<SettingsSection title="Workspace access" description="Review workspace permissions." action={<Button asChild><a href="?item=07-invite-access-modal">Manage access</a></Button>}><Table aria-label="Workspace access"><TableHeader><TableRow><TableHead>Group</TableHead><TableHead>Access</TableHead></TableRow></TableHeader><TableBody><TableRow><TableCell>Documentation</TableCell><TableCell>Publish</TableCell></TableRow></TableBody></Table></SettingsSection>',
    },
    {
      id: 'fields',
      title: 'Unframed fields on a settings page',
      mode: 'live',
      caption: 'Compare this form width with the narrow dialog at the same viewport width.',
      render: ({ ctx }) => (
        <SettingsSection {...ctx.subject} title="Report delivery">
          <form {...ctx.form} className="settings-proto-form" onSubmit={(e) => e.preventDefault()}>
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
      code: '<SettingsSection title="Report delivery"><form><SettingsGroup layout="fields"><FormField label="Display name" controlId="name"><Input id="name" name="display-name" /></FormField><FormField label="Delivery channel" controlId="channel"><Select id="channel" name="channel" options={[{ value: "email", label: "Email" }, { value: "inbox", label: "Workspace inbox" }]} defaultValue="email" /></FormField></SettingsGroup><Button type="reset">Reset fields</Button></form></SettingsSection>',
    },
  ],
});
