import { Stack, Text } from '@docouno/unica';
import { Meter } from '@docouno/unica/viz';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';

export default defineComponent({
  id: 'meter',
  title: 'Meter',
  status: 'UI',
  category: 'Data',
  summary: 'A compact weight or reading against a known limit.',
  props: {
    value: {
      kind: 'number',
      publicType: 'number | null',
      default: 32,
      examples: [0, 32, 100, 125],
      group: 'Content',
      description: 'Amount in the same units as the limit.',
    },
    max: { kind: 'number', default: 100, group: 'Content', description: 'Positive upper bound.' },
    series: {
      kind: 'enum',
      publicType: '1 | 2 | 3 | 4 | 5 | 6',
      default: '1',
      choices: [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n) })),
      group: 'Role',
      description: 'Stable color of the measured category.',
    },
    excluded: {
      kind: 'boolean',
      default: false,
      group: 'State',
      description: 'Show requested weight outside the total.',
    },
  },
  render: withOverlaySurface(({ values, ctx }) => (
    <Meter
      {...ctx.subject}
      label="Storage"
      value={values.value}
      max={values.max}
      unit="GB"
      series={Number(values.series) as 1 | 2 | 3 | 4 | 5 | 6}
      excluded={values.excluded}
    />
  )),
  code: ({ value, max, series, excluded }) => `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { Meter } from '@docouno/unica/viz';
<Meter label="Storage" unit="GB" value={${value}} max={${max}} series={${series}} excluded={${excluded}} />`,
  states: [{ id: 'limits', title: 'Reading and inclusion', rows: 'value', cols: 'excluded' }],
  cases: [
    {
      id: 'unavailable',
      title: 'Unknown capacity',
      mode: 'pinned',
      kind: 'content',
      caption: 'A missing limit leaves a dash. Zero usage still has a scale.',
      render: withOverlaySurface(
        () => (
          <Stack gap={8}>
            <Meter label="Known capacity" value={0} max={100} unit="GB" />
            <Meter label="Unknown capacity" value={0} max={0} unit="GB" />
          </Stack>
        ),
        'border-box',
      ),
    },
    {
      id: 'narrow',
      title: 'Long value in a narrow row',
      mode: 'pinned',
      kind: 'content',
      width: 200,
      caption: 'The value and exclusion notice stay readable when the track wraps.',
      render: withOverlaySurface(
        () => <Meter label="Source" value={12600} max={16000} excluded unit="tokens" />,
        'border-box',
      ),
    },
  ],
  compositions: [
    {
      id: 'storage',
      title: 'Storage by source',
      mode: 'pinned',
      caption: 'Compare weights at a common scale of 100 GB.',
      render: withOverlaySurface(
        () => (
          <Stack gap={8}>
            <Text size="body-s">Images</Text>
            <Meter label="Images" value={38} unit="GB" max={100} />
            <Text size="body-s">Audio</Text>
            <Meter label="Audio" value={12} unit="GB" max={100} series={4} />
          </Stack>
        ),
        'border-box',
      ),
      code: `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import {Stack, Text} from '@docouno/unica';
import {Meter} from '@docouno/unica/viz';
<Stack gap={8}>
        <Text size="body-s">Images</Text><Meter label="Images" value={38} unit="GB" max={100} />
        <Text size="body-s">Audio</Text><Meter label="Audio" value={12} unit="GB" max={100} series={4} />
      </Stack>`,
    },
    {
      id: 'quota',
      title: 'Query allowance',
      mode: 'pinned',
      caption: 'Keep an overage legible beside the label.',
      render: withOverlaySurface(
        () => (
          <Stack gap={4}>
            <Text size="body-s">Monthly queries</Text>
            <Meter label="Monthly queries" value={1250} max={1000} series={2} />
          </Stack>
        ),
        'border-box',
      ),
      code: `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import {Stack, Text} from '@docouno/unica';
import {Meter} from '@docouno/unica/viz';
<Stack gap={4}><Text size="body-s">Monthly queries</Text><Meter label="Monthly queries" value={1250} max={1000} series={2} /></Stack>`,
    },
  ],
});
