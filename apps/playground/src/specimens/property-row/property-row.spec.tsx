import { PropertiesStudy } from '../inline-field/metadata-fields.js';
import { propertyOwner } from '../inline-field/property-controls.js';
import { panelWidth } from '../filter-section/filter-sidebar-controls.js';
import { Badge, Input, PropertyRow, SettingsRow, Switch, Text } from '@docouno/unica';
import { useId } from 'react';
import type { ReactElement } from 'react';
import { defineComponent } from '../../workbench/types.js';
import type { PreviewProps } from '../../workbench/types.js';
import { toggle } from '../control-props.js';
import '../shared/workspace-studies.css';

function DocumentProperties({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="workspace-study-column">
      <PropertyRow {...ctx.subject} label="Owner">
        <Text size="body-s">Research team</Text>
      </PropertyRow>
      <PropertyRow label="Review status">
        <Badge size="s" status="success">
          Approved
        </Badge>
      </PropertyRow>
    </div>
  );
}

function RevisionTitle({
  ctx,
  compact = false,
}: PreviewProps & { readonly compact?: boolean }): ReactElement {
  const title = useId();
  const help = useId();
  return (
    <div className="workspace-study-column">
      <PropertyRow
        {...ctx.subject}
        label="Revision title"
        description="Shown in the revision history."
        descriptionId={help}
        controlId={title}
        style={{ maxInlineSize: compact ? 244 : undefined }}
      >
        <Input id={title} aria-describedby={help} defaultValue="Interview brief" variant="ghost" />
      </PropertyRow>
    </div>
  );
}

function ReminderSetting({ ctx }: PreviewProps): ReactElement {
  const id = useId();
  const help = useId();
  return (
    <div className="workspace-study-column">
      <SettingsRow
        {...ctx.subject}
        label="Review reminders"
        description="Notify the owner when a review is due."
        descriptionId={help}
        controlId={id}
      >
        <Switch id={id} aria-describedby={help} defaultChecked />
      </SettingsRow>
    </div>
  );
}

export default defineComponent({
  id: 'property-row',
  title: 'Property & Settings Rows',
  category: 'Workspace',
  status: 'UI',
  componentName: 'PropertyRow',
  summary: 'A label, optional detail and a value or editor in one row.',
  props: {
    compact: { ...toggle('Geometry', 'Place the property in a 244 px column.'), demo: true },
  },
  render: ({ ctx, values }) => <RevisionTitle ctx={ctx} compact={values.compact} />,
  code: ({ compact }) => `<PropertyRow label="Revision title" controlId="revision-title"
  description="Shown in the revision history." descriptionId="revision-help"${
    compact ? ' style={{ maxInlineSize: 244 }}' : ''
  }>
  <Input id="revision-title" aria-describedby="revision-help" defaultValue="Interview brief" variant="ghost" />
</PropertyRow>`,
  cases: [
    {
      id: 'compact-properties',
      title: 'Compact properties with inline editors',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      controls: { width: panelWidth, rejectEdit: propertyOwner },
      caption:
        'Compare the shared start edge across text values and a ghost Select. Resize the study to 260 px and read the full label and description.',
      render: PropertiesStudy,
    },
    {
      id: 'values',
      title: 'Read-only values',
      kind: 'content',
      mode: 'pinned',
      caption: 'An inspector label can sit beside a value or a status.',
      render: DocumentProperties,
    },
    {
      id: 'compact',
      title: 'Editor in a narrow inspector',
      kind: 'behavior',
      mode: 'live',
      caption:
        'At 244 px the editor sits below the label and its description. Click the label to focus the field.',
      render: ({ ctx }) => <RevisionTitle ctx={ctx} compact />,
    },
  ],
  compositions: [
    {
      id: 'reminders',
      title: 'Settings row with a switch',
      mode: 'live',
      caption: 'Click Review reminders to toggle the switch through its label.',
      render: ReminderSetting,
      code: `import { useId } from 'react';
import { SettingsRow, Switch } from '@docouno/unica';

export function ReviewReminders() {
  const id = useId();
  const help = useId();
  return (
    <SettingsRow label="Review reminders" controlId={id}
      description="Notify the owner when a review is due." descriptionId={help}>
      <Switch id={id} aria-describedby={help} defaultChecked />
    </SettingsRow>
  );
}`,
    },
  ],
});
