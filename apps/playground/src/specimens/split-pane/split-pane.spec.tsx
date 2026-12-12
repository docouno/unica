import { Badge, Stack, Text } from '@docouno/unica';
import { SplitPanePreview } from '../../prototypes/split-pane/split-pane.proto.js';
import { defineComponent } from '../../workbench/types.js';
import type { PreviewProps } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { inspectorComposition } from './inspector-story.js';
import './split-pane.examples.css';

const records = [
  'Regional archives',
  'Interview notes',
  'Photographs',
  'Field recordings',
  'Working papers',
  'Reference documents',
  'Research summaries',
  'Publication checklist',
  'Review notes',
];

function Records({ label, suffix }: { label: string; suffix: string }) {
  return (
    <Stack gap={8} style={{ padding: 12 }}>
      <Text as="p" size="body-s" weight="semibold">
        {label}
      </Text>
      <ul className="split-pane-example-list" role="list">
        {records.map((record) => (
          <li key={record}>
            <Text size="body-xs">
              {record}
              {suffix}
            </Text>
          </li>
        ))}
      </ul>
      <div>
        <Badge size="s">End of {label.toLowerCase()}</Badge>
      </div>
    </Stack>
  );
}

function Comparison({
  ctx,
  axis = 'horizontal',
  frameWidth = 540,
}: PreviewProps & {
  axis?: 'horizontal' | 'vertical';
  frameWidth?: number;
}) {
  const width = Number(ctx.story?.controls.frameWidth ?? frameWidth);
  return (
    <div
      className="split-pane-example-frame"
      style={{ maxInlineSize: width, marginInline: 'auto' }}
    >
      <SplitPanePreview
        {...ctx.subject}
        axis={axis}
        firstLabel="Current collection"
        secondLabel="Earlier collection"
        defaultSize={axis === 'horizontal' ? 206 : 132}
        firstMin={128}
        secondMin={112}
        onResizeEnd={(value, detail) => ctx.action('Finish resizing')({ value, ...detail })}
        first={<Records label="Current collection" suffix="" />}
        second={<Records label="Earlier collection" suffix=" · previous edition" />}
      />
    </div>
  );
}

function comparisonCode(axis: 'horizontal' | 'vertical', width: string) {
  return `import { SplitPanePreview } from '../../prototypes/split-pane/split-pane.proto.js';

export function CollectionComparison({ current, earlier }) {
  return (
    <div style={{ display: 'grid', blockSize: 292, maxInlineSize: ${width} }}>
      <SplitPanePreview axis="${axis}" first={current} second={earlier}
        firstLabel="Current collection" secondLabel="Earlier collection"
        defaultSize={${axis === 'horizontal' ? 206 : 132}} firstMin={128} secondMin={112} />
    </div>
  );
}`;
}

export default defineComponent({
  id: 'split-pane',
  title: 'SplitPane',
  category: 'Layout',
  status: 'Proto',
  summary: 'Two separately scrolling panes share one pointer- and keyboard-resizable boundary.',
  props: {
    axis: {
      kind: 'enum',
      group: 'Layout',
      default: 'horizontal',
      description: 'Arrange the panes side by side or one above the other.',
      choices: [
        { value: 'horizontal', label: 'Side by side' },
        { value: 'vertical', label: 'Stacked' },
      ],
    },
    width: {
      kind: 'enum',
      group: 'Preview',
      default: '540',
      demo: true,
      description:
        'Constrain the container itself. The smallest width compresses both horizontal pane minima.',
      choices: [{ value: '220' }, { value: '360' }, { value: '540' }],
    },
  },
  render: withOverlaySurface(
    ({ ctx, values }) => (
      <Comparison
        key={values.axis}
        ctx={ctx}
        axis={values.axis}
        frameWidth={Number(values.width)}
      />
    ),
    'border-box',
  ),
  code: ({ axis, width }) => comparisonCode(axis, width),
  states: [
    { id: 'axis-and-width', title: 'Axis and available space', rows: 'axis', cols: 'width' },
  ],
  cases: [
    {
      id: 'narrowing',
      title: 'Range changes with the container',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      controls: {
        frameWidth: {
          kind: 'enum',
          label: 'Container width',
          choices: ['220', '360', '540'],
          default: '540',
        },
      },
      caption:
        'Set a preferred size, narrow the container to 220 px, and expand it again. The separator reports the displayed range while space is constrained.',
      render: withOverlaySurface(Comparison, 'border-box'),
    },
  ],
  compositions: [
    inspectorComposition,
    {
      id: 'collections',
      title: 'Compare two collections',
      mode: 'live',
      reset: true,
      caption:
        'Use pointer drag, the corresponding arrow keys, Home and End. Enter or double-click resets the divider. Scroll each collection to its last record.',
      render: withOverlaySurface(Comparison, 'border-box'),
      code: comparisonCode('horizontal', '540'),
    },
  ],
});
