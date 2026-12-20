import { useState } from 'react';
import { Card, CardBody, Stack, Text, Title } from '@docouno/unica';
import { AllocationBar } from '../../prototypes/allocation-bar/allocation-bar.proto.js';
import type { Allocation } from '../../prototypes/allocation-bar/allocation-bar.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';

function example(mode: string): Allocation[] {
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
const storage: Allocation[] = [
  { id: 'images', label: 'Images', series: 1, value: 72 },
  { id: 'videos', label: 'Videos', series: 2, value: 66 },
  { id: 'files', label: 'Documents', series: 4, value: 18 },
];
const hours: Allocation[] = [
  { id: 'planning', label: 'Planning', series: 2, value: 16 },
  { id: 'development', label: 'Development', series: 1, value: 94 },
  { id: 'review', label: 'Quality assurance', series: 4, value: 32 },
  { id: 'support', label: 'Customer support', series: 3, value: 14 },
];
const traffic: Allocation[] = [
  { id: 'direct', label: 'Direct', series: 1, value: 2100 },
  { id: 'search', label: 'Organic search', series: 3, value: 1500 },
  { id: 'referral', label: 'Referrals', series: 4, value: 900 },
  { id: 'other', label: 'Other', series: 5, value: 500 },
];
const visits = traffic.reduce((total, item) => total + item.value, 0);

function Preview({
  mode,
  interactive,
  onChange,
  ...subject
}: {
  mode: string;
  interactive: boolean;
  onChange?: (value: string | null) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div style={{ inlineSize: '100%', maxInlineSize: 620, marginInline: 'auto' }}>
      <AllocationBar
        {...subject}
        items={example(mode)}
        label="Token budget"
        unit="tokens"
        max={5600}
        value={interactive ? selected : undefined}
        onValueChange={
          interactive
            ? (id) => {
                setSelected(id);
                onChange?.(id);
              }
            : undefined
        }
      />
    </div>
  );
}
export default defineComponent({
  id: 'allocation-bar',
  title: 'AllocationBar',
  status: 'Proto',
  category: 'Data',
  summary: 'A capacity scale with a linked breakdown and an optional category choice.',
  props: {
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
    interactive: {
      kind: 'boolean',
      group: 'Interaction',
      default: true,
      demo: true,
      description: 'Select a category through the legend or track. Select it again to clear.',
    },
  },
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Preview
        {...ctx.subject}
        mode={values.scenario}
        interactive={values.interactive}
        onChange={ctx.action('onValueChange')}
      />
    ),
    'border-box',
  ),
  code: ({
    scenario,
    interactive,
  }) => `import { AllocationBar } from '../../prototypes/allocation-bar/allocation-bar.proto.js';
${interactive ? "import { useState } from 'react';" : ''}
export function Budget() {
  ${interactive ? 'const [value, setValue] = useState(null);' : ''}
  return <AllocationBar label="Token budget" unit="tokens" items={${JSON.stringify(example(scenario))}} max={5600} ${interactive ? 'value={value} onValueChange={setValue}' : ''}/>;
}`,
  states: [{ id: 'amounts', title: 'Availability and exceptions', rows: 'scenario' }],
  cases: [
    {
      id: 'compact',
      title: 'Small or absent categories',
      mode: 'live',
      kind: 'behavior',
      width: 280,
      caption: 'Use the legend to reach a zero or subpixel share.',
      render: () => <Preview mode="tiny" interactive />,
    },
  ],
  compositions: [
    {
      id: 'pool',
      title: 'Storage pool',
      mode: 'pinned',
      caption: 'A read-only breakdown with three shares and free space.',
      render: () => (
        <Card variant="outline">
          <CardBody>
            <AllocationBar label="Storage" unit="GB" items={storage} max={200} />
          </CardBody>
        </Card>
      ),
      code: `<Card variant="outline"><CardBody><AllocationBar label="Storage" unit="GB" items={${JSON.stringify(storage)}} max={200} /></CardBody></Card>`,
    },
    {
      id: 'team',
      title: 'Shared hours',
      mode: 'pinned',
      caption: 'Hatching marks hours billed beyond the team’s allowance.',
      render: () => (
        <Stack gap={12}>
          <AllocationBar label="Team capacity" unit="hours" max={140} items={hours} />
          <Text color="muted" size="body-s">
            Additional hours are billed separately.
          </Text>
        </Stack>
      ),
      code: `<Stack gap={12}><AllocationBar label="Team capacity" unit="hours" items={${JSON.stringify(hours)}} max={140} /><Text color="muted" size="body-s">Additional hours are billed separately.</Text></Stack>`,
    },
    {
      id: 'traffic',
      title: 'Traffic sources',
      mode: 'pinned',
      caption:
        'Each share uses all visits as the denominator. The exact count stays with its source.',
      render: () => (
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
      code: `const traffic = ${JSON.stringify(traffic)};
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
