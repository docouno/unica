import { useState } from 'react';
import { Card, CardBody, Stack, Text, Title } from '@docouno/unica';
import { AllocationBar } from '@docouno/unica/viz';
import type { AllocationItem } from '@docouno/unica/viz';
import { defineComponent } from '../../workbench/types.js';
import { eventProp } from '../control-props.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';

function example(mode: string): AllocationItem[] {
  return [
    { id: 'role', label: 'Role', series: 4, value: mode === 'tiny' ? 8 : 1440 },
    { id: 'project', label: 'Project', series: 1, value: mode === 'over' ? 3480 : 2240 },
    {
      id: 'personal',
      label: 'Personal',
      series: 3,
      value: mode === 'tiny' ? 0 : 1120,
      excluded: mode === 'excluded' ? 1000 : 0,
    },
  ];
}
const storage: AllocationItem[] = [
  { id: 'images', label: 'Images', series: 1, value: 72 },
  { id: 'videos', label: 'Videos', series: 2, value: 66 },
  { id: 'files', label: 'Documents', series: 4, value: 18 },
];
const hours: AllocationItem[] = [
  { id: 'planning', label: 'Planning', series: 2, value: 16 },
  { id: 'development', label: 'Development', series: 1, value: 94 },
  { id: 'review', label: 'Quality assurance', series: 4, value: 32 },
  { id: 'support', label: 'Customer support', series: 3, value: 14 },
];
const traffic: AllocationItem[] = [
  { id: 'direct', label: 'Direct', series: 1, value: 2100 },
  { id: 'search', label: 'Organic search', series: 3, value: 1500 },
  { id: 'referral', label: 'Referrals', series: 4, value: 900 },
  { id: 'other', label: 'Other', series: 5, value: 500 },
];
const visits = traffic.reduce((total, item) => total + item.value, 0);

function Preview({
  mode,
  selectionMode,
  initial = [],
  onChange,
  ...subject
}: {
  mode: string;
  selectionMode: 'none' | 'single' | 'multiple';
  initial?: string[];
  onChange?: (value: string[]) => void;
}) {
  const [selected, setSelected] = useState(initial);
  return (
    <div style={{ inlineSize: '100%', maxInlineSize: 620, marginInline: 'auto' }}>
      <AllocationBar
        {...subject}
        items={example(mode)}
        label="Token budget"
        unit="tokens"
        max={5600}
        {...(selectionMode === 'none'
          ? {}
          : {
              selectionMode,
              value: selected,
              onValueChange: (ids: string[]) => {
                setSelected(ids);
                onChange?.(ids);
              },
            })}
      />
    </div>
  );
}
export default defineComponent({
  id: 'allocation-bar',
  title: 'AllocationBar',
  status: 'UI',
  category: 'Data',
  summary: 'Show a breakdown and optionally filter by one or more categories.',
  props: {
    onValueChange: eventProp(
      'Receives selected category IDs when filtering is enabled.',
      '(ids) => console.log(ids)',
      '(ids: string[]) => void',
    ),
    scenario: {
      kind: 'enum',
      group: 'Content',
      demo: true,
      default: 'excluded',
      description:
        'Inspect available capacity, skipped input, actual excess and very small shares.',
      choices: [
        { value: 'available' },
        { value: 'excluded' },
        { value: 'over', label: 'Over limit' },
        { value: 'tiny', label: 'Tiny and empty' },
      ],
    },
    selectionMode: {
      kind: 'enum',
      group: 'Interaction',
      default: 'multiple',
      description: 'The demo enables multiple selection. Omit this prop for a passive list.',
      choices: [
        { value: 'none', label: 'Read only' },
        { value: 'single', label: 'Single' },
        { value: 'multiple', label: 'Multiple' },
      ],
    },
  },
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Preview
        {...ctx.subject}
        key={values.selectionMode}
        mode={values.scenario}
        selectionMode={values.selectionMode}
        onChange={ctx.action('onValueChange')}
      />
    ),
    'border-box',
  ),
  code: ({ scenario, selectionMode }) => `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { AllocationBar } from '@docouno/unica/viz';
${selectionMode === 'none' ? '' : "import { useState } from 'react';"}
export function Budget() {
  ${selectionMode === 'none' ? '' : 'const [value, setValue] = useState([]);'}
  return <AllocationBar label="Token budget" unit="tokens" items={${JSON.stringify(example(scenario))}} max={5600} ${selectionMode === 'none' ? '' : `selectionMode="${selectionMode}" value={value} onValueChange={setValue}`}/>;
}`,
  states: [{ id: 'amounts', title: 'Availability and exceptions', rows: 'scenario' }],
  cases: [
    {
      id: 'multiple',
      title: 'Several categories selected',
      mode: 'live',
      kind: 'behavior',
      caption: 'Toggle a group or its segment independently. Escape clears all selections.',
      render: withOverlaySurface(
        () => <Preview mode="available" selectionMode="multiple" initial={['role', 'project']} />,
        'border-box',
      ),
    },
    {
      id: 'compact',
      title: 'Small or absent categories',
      mode: 'live',
      kind: 'behavior',
      width: 280,
      caption: 'Use the legend to reach a zero or subpixel share.',
      render: withOverlaySurface(
        () => <Preview mode="tiny" selectionMode="multiple" />,
        'border-box',
      ),
    },
  ],
  compositions: [
    {
      id: 'pool',
      title: 'Storage pool',
      mode: 'pinned',
      caption: 'A read-only breakdown with three shares and free space.',
      render: withOverlaySurface(
        () => (
          <Card variant="outline">
            <CardBody>
              <AllocationBar label="Storage" unit="GB" items={storage} max={200} />
            </CardBody>
          </Card>
        ),
        'border-box',
      ),
      code: `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import {Card, CardBody} from '@docouno/unica';
import {AllocationBar} from '@docouno/unica/viz';
<Card variant="outline"><CardBody><AllocationBar label="Storage" unit="GB" items={${JSON.stringify(storage)}} max={200} /></CardBody></Card>`,
    },
    {
      id: 'team',
      title: 'Shared hours',
      mode: 'pinned',
      caption: 'Hatching marks hours billed beyond the team’s allowance.',
      render: withOverlaySurface(
        () => (
          <Stack gap={12}>
            <AllocationBar label="Team capacity" unit="hours" max={140} items={hours} />
            <Text color="muted" size="body-s">
              <bdi>Additional hours are billed separately.</bdi>
            </Text>
          </Stack>
        ),
        'border-box',
      ),
      code: `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import {Stack, Text} from '@docouno/unica';
import {AllocationBar} from '@docouno/unica/viz';
<Stack gap={12}><AllocationBar label="Team capacity" unit="hours" items={${JSON.stringify(hours)}} max={140} /><Text color="muted" size="body-s"><bdi>Additional hours are billed separately.</bdi></Text></Stack>`,
    },
    {
      id: 'traffic',
      title: 'Traffic sources',
      mode: 'pinned',
      caption:
        'Each share uses all visits as the denominator. The exact count stays with its source.',
      render: withOverlaySurface(
        () => (
          <AllocationBar
            label="Traffic sources"
            summary={
              <Stack gap={4}>
                <Text weight="medium" size="body-s" color="secondary">
                  Visits by source
                </Text>
                <Title as="h3" size="heading-l">
                  {visits.toLocaleString('en-US')}
                </Title>
              </Stack>
            }
            items={traffic.map((item) => ({ ...item, detail: item.value.toLocaleString('en-US') }))}
            max={visits}
            formatValue={(count) => (
              <>
                {Math.round((count / visits) * 100)}
                <small>%</small>
              </>
            )}
          />
        ),
        'border-box',
      ),
      code: `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import {Stack, Text, Title} from '@docouno/unica';
import {AllocationBar} from '@docouno/unica/viz';
const traffic = ${JSON.stringify(traffic)};
const visits = traffic.reduce((total, item) => total + item.value, 0);

<AllocationBar
  label="Traffic sources"
  summary={
    <Stack gap={4}>
      <Text weight="medium" size="body-s" color="secondary">Visits by source</Text>
      <Title as="h3" size="heading-l">{visits.toLocaleString('en-US')}</Title>
    </Stack>
  }
  items={traffic.map((item) => ({ ...item, detail: item.value.toLocaleString('en-US') }))}
  max={visits}
  formatValue={(count) => <>{Math.round(count / visits * 100)}<small>%</small></>}
/>`,
    },
  ],
});
