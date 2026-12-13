import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  AlertTriage,
  DisclosureLifecycle,
  RowPlayground,
  SourceCheck,
} from './disclosure-list.examples.js';

import { NestedChecks } from './nested-checks.example.js';
import nestedChecksSource from './nested-checks.example.tsx?raw';

export default defineComponent({
  id: 'disclosure-list',
  title: 'DisclosureList & CollapsibleRow',
  componentName: 'DisclosureList',
  category: 'Data',
  status: 'Proto',
  summary: 'Framed records with independent selection, expansion and record actions.',
  form: 'inline',
  props: {
    defaultOpen: {
      kind: 'boolean',
      group: 'Disclosure',
      default: false,
      demo: true,
      description: 'Start with the archive details expanded.',
    },
    disabled: {
      kind: 'boolean',
      group: 'Disclosure',
      default: false,
      demo: true,
      description: 'Disable only the disclosure trigger.',
    },
    selectable: {
      kind: 'boolean',
      group: 'Selection',
      default: true,
      demo: true,
      description: 'Include a separate checkbox for the archive.',
    },
    selected: {
      kind: 'boolean',
      group: 'Selection',
      default: false,
      demo: true,
      description: 'Start with the archive checkbox checked.',
    },
    onOpenChange: {
      kind: 'action',
      group: 'Disclosure',
      demo: true,
      code: 'handleOpenChange',
      description: 'Log the archive row’s proposed expanded state.',
    },
  },
  constraints: [
    {
      kind: 'ignored',
      when: { selectable: false },
      affects: [{ key: 'selected', value: true }],
      reason: 'Selection has no effect when the checkbox is absent.',
    },
  ],
  code: ({ defaultOpen, disabled, selectable, selected }) =>
    `import { Badge, Checkbox, Text } from '@docouno/unica';
import { CollapsibleRow, DisclosureList, RecordFrameItem } from '../../prototypes/disclosure-list/disclosure-list.proto.js';

<DisclosureList aria-label="Archive checks">
  <CollapsibleRow
    label="Audit archive"${defaultOpen ? '\n    defaultOpen' : ''}${disabled ? '\n    disabled' : ''}${selectable ? `\n    selection={<Checkbox aria-label="Select Audit archive"${selected ? ' defaultChecked' : ''} />}` : ''}
    meta={<Badge size="s" status="${disabled ? 'neutral' : 'success'}">${disabled ? 'Details locked' : 'Ready'}</Badge>}
  >
    <Text size="body-s" color="secondary">
      <bdi>The latest checksum matched the archive manifest.</bdi>
    </Text>
  </CollapsibleRow>
  <RecordFrameItem label="Retention period" meta="30 days" />
</DisclosureList>`,
  render: withOverlaySurface(RowPlayground, 'border-box'),
  states: [
    {
      id: 'selection',
      title: 'Selection and expansion',
      rows: 'defaultOpen',
      cols: 'selected',
      caption:
        'Compare the checked plate and expanded caret independently. A passive record shares the same frame and divider.',
    },
    {
      id: 'availability',
      title: 'Trigger availability',
      rows: 'defaultOpen',
      cols: 'disabled',
      caption: 'An unavailable trigger leaves the checkbox and already open details available.',
    },
  ],
  cases: [
    {
      id: 'records',
      title: 'Selection, focus and a retained draft',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      controls: {
        accept: { kind: 'boolean', label: 'Accept disclosure changes', default: true },
        lockTrigger: { kind: 'boolean', label: 'Lock the archive trigger', default: false },
      },
      actions: [
        { id: 'open-first', label: 'Open Audit archive' },
        { id: 'close-first', label: 'Close Audit archive' },
        { id: 'reverse', label: 'Reverse rows' },
      ],
      caption:
        'Select and pin records independently. Edit the Delivery note, then press Escape in the field to close the archive and return focus. Review selection reads the form, including the closed draft. Reset form restores fields and selection while preserving expansion.',
      render: withOverlaySurface(DisclosureLifecycle, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'nested-checks',
      title: 'Nested checks and source files',
      mode: 'live',
      caption:
        'Expand checks independently. Compare static files with expandable checks. Try the source link, the bundle menu and the pin without toggling their rows.',
      code: nestedChecksSource,
      render: withOverlaySurface(({ ctx }) => <NestedChecks subject={ctx.subject} />, 'border-box'),
    },
    {
      id: 'source-check',
      title: 'Technical evidence',
      mode: 'live',
      caption:
        'Reveal a command next to its verification schedule. The code remains separately focusable and copyable.',
      code: `import { Text } from '@docouno/unica';
import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';
import { CollapsibleRow, DisclosureList } from '../../prototypes/disclosure-list/disclosure-list.proto.js';

<DisclosureList aria-label="Archive evidence">
  <CollapsibleRow label="Checksum command" defaultOpen meta="SHA-256">
    <CodeBlock language="Shell" source="sha256sum --check audit-archive.sha256" />
  </CollapsibleRow>
  <CollapsibleRow label="Verification schedule" meta="Daily">
    <Text size="body-s" color="secondary"><bdi>Scheduled for 01:00 UTC.</bdi></Text>
  </CollapsibleRow>
</DisclosureList>`,
      render: withOverlaySurface(SourceCheck, 'border-box'),
    },
    {
      id: 'alert-triage',
      title: 'Status and an independent destination',
      mode: 'live',
      caption:
        'Open the observation for its details or follow the guide. The status stays visible in either state.',
      code: `import { Badge, Button, Card, CardBody, Stack, Text, Title } from '@docouno/unica';
import { CollapsibleRow, DisclosureList } from '../../prototypes/disclosure-list/disclosure-list.proto.js';

<Card>
  <CardBody>
    <Stack gap={12}>
      <Title as="h3" size="body-m">Delivery observations</Title>
      <DisclosureList aria-label="Delivery observations">
        <CollapsibleRow
          label="Delayed replica"
          meta={<Badge status="warning" size="s">Investigate</Badge>}
          actions={<Button asChild variant="ghost" tone="neutral"><a href="/?item=collapsible">Guide</a></Button>}
          defaultOpen
        >
          <Text size="body-s" color="secondary">
            <bdi>The reporting replica is six minutes behind the primary.</bdi>
          </Text>
        </CollapsibleRow>
        <CollapsibleRow label="Scheduled export" meta={<Badge status="success" size="s">Ready</Badge>}>
          <Text size="body-s" color="secondary"><bdi>The export queue has capacity.</bdi></Text>
        </CollapsibleRow>
      </DisclosureList>
    </Stack>
  </CardBody>
</Card>`,
      render: withOverlaySurface(AlertTriage, 'border-box'),
    },
  ],
});
