import {
  InlineField,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Button,
} from '@docouno/unica';
import { useState } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { defineComponent } from '../../workbench/types.js';
import type { PreviewProps } from '../../workbench/types.js';
import { panelWidth } from '../filter-section/filter-sidebar-controls.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { inspectorComposition } from '../split-pane/inspector-story.js';
import { MetadataFields, PropertiesStudy } from './metadata-fields.js';
import { propertyOwner } from './property-controls.js';

function SingleField({
  initial,
  availability,
  ctx,
}: PreviewProps & { initial: string; availability: string }) {
  const [value, setValue] = useState(initial);
  return (
    <div style={{ maxInlineSize: 300, marginInline: 'auto' }}>
      <InlineField
        {...ctx.subject}
        label="Collection title"
        value={value}
        readOnly={availability === 'read-only'}
        disabled={availability === 'disabled'}
        onCommit={(next) => {
          ctx.action('onCommit')(next);
          setValue(next);
        }}
      />
    </div>
  );
}

export default defineComponent({
  id: 'inline-field',
  title: 'InlineField',
  category: 'Forms',
  status: 'UI',
  summary: 'Read an existing value in place and explicitly activate its single-line editor.',
  props: {
    value: {
      kind: 'string',
      group: 'Content',
      default: 'Field research',
      examples: ['Field research', '', 'Regional field research and remote archives'],
      description: 'Last accepted value. A blank string displays an add-value prompt.',
    },
    availability: {
      kind: 'enum',
      group: 'Preview',
      default: 'editable',
      demo: true,
      description: 'Compare the editable command, passively readable text and disabled command.',
      choices: [{ value: 'editable' }, { value: 'read-only' }, { value: 'disabled' }],
    },
  },
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <SingleField
        key={values.value}
        initial={values.value}
        availability={values.availability}
        ctx={ctx}
      />
    ),
    'border-box',
  ),
  code: ({ value, availability }) => {
    const state =
      availability === 'read-only' ? ' readOnly' : availability === 'disabled' ? ' disabled' : '';
    return `import { useState } from 'react';
import { InlineField } from '@docouno/unica';

export function CollectionTitle() {
  const [value, setValue] = useState(${JSON.stringify(value)});
  return <InlineField label="Collection title" value={value} onCommit={setValue}${state} />;
}`;
  },
  states: [
    { id: 'availability', title: 'Content and availability', rows: 'availability', cols: 'value' },
  ],
  cases: [
    {
      id: 'drawer',
      title: 'Cancel inside a drawer',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'Open the inspector and edit a value. The first Escape cancels the draft and returns focus to the value. The next Escape closes the drawer.',
      render: ({ ctx }) => (
        <OverlayExampleFrame ctx={ctx} title="Document properties" height={400} modal>
          <Drawer>
            <DrawerTrigger asChild>
              <Button size="s" tone="neutral">
                Open inspector
              </Button>
            </DrawerTrigger>
            <DrawerContent side="end" size="s">
              <DrawerHeader>
                <DrawerTitle>Document properties</DrawerTitle>
                <DrawerClose aria-label="Close document properties" />
              </DrawerHeader>
              <DrawerBody>
                <MetadataFields ctx={ctx} />
              </DrawerBody>
            </DrawerContent>
          </Drawer>
        </OverlayExampleFrame>
      ),
    },
  ],
  compositions: [
    inspectorComposition,
    {
      id: 'properties',
      title: 'Edit neighboring properties',
      mode: 'live',
      reset: true,
      controls: { width: panelWidth, rejectEdit: propertyOwner },
      caption:
        'Tab to a property without opening it. Activate, type, then compare Enter, Escape, Tab and Shift+Tab. Check where the long label, description and empty value fit beside the real Select.',
      render: PropertiesStudy,
      code: `import { useState } from 'react';
import { Select, Stack, InlineField, PropertyRow } from '@docouno/unica';

export function DocumentProperties() {
  const [title, setTitle] = useState('Field research');
  return (
    <Stack className="compact-properties" gap={4}>
      <PropertyRow layout="compact" label="Title">
        {({ id, labelId }) => <InlineField id={id} label="Title" aria-labelledby={labelId}
          value={title} onCommit={setTitle} />}
      </PropertyRow>
      <PropertyRow layout="compact" label="Visibility">
        {({ id, labelId }) => <Select id={id} aria-labelledby={labelId} variant="ghost"
          size="s" width="auto" options={[{ value: 'workspace', label: 'Workspace' }]} defaultValue="workspace" />}
      </PropertyRow>
    </Stack>
  );
}`,
    },
  ],
});
