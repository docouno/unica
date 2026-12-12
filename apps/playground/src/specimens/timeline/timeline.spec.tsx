import { defineComponent } from '../../workbench/types.js';
import type { PropSchema } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { CompareVersions } from './compare-versions.example.js';
import compareVersionsSource from './compare-versions.example.tsx?raw';
import { DeliveryLog } from './delivery-log.example.js';
import deliveryLogSource from './delivery-log.example.tsx?raw';
import { RevisionHistory } from './revision-history.example.js';
import revisionHistorySource from './revision-history.example.tsx?raw';
import { EmptyHistory, EventOrder, TimelinePlayground } from './timeline.examples.js';

const timelineProps = {
  count: {
    kind: 'enum',
    group: 'Content',
    label: 'Events',
    default: 'sequence',
    description: 'Compare a single event and a sequence with varying detail lengths.',
    choices: [
      { value: 'single', label: 'Single event' },
      { value: 'sequence', label: 'Sequence' },
    ],
    demo: true,
  },
  showTime: {
    kind: 'boolean',
    group: 'Content',
    label: 'Time labels',
    default: true,
    description: 'Show the time labels supplied by the example.',
    demo: true,
  },
  showDetails: {
    kind: 'boolean',
    group: 'Content',
    label: 'Event details',
    default: true,
    description: 'Show the longer explanation on the first event.',
    demo: true,
  },
} as const satisfies PropSchema;

export default defineComponent({
  id: 'timeline',
  title: 'Timeline',
  category: 'Data',
  status: 'Proto',
  summary: 'Show a sequence of events with time labels, outcomes and details.',
  props: timelineProps,
  code: ({ count, showTime, showDetails }) =>
    `import { Text } from '@docouno/unica';
import { Timeline, TimelineItem } from '../../prototypes/timeline/timeline.proto.js';

<Timeline aria-label="Archive history">
  <TimelineItem title="Archive verified" status="success"${showTime ? ' time={<time dateTime="2026-03-19T09:32:00Z">09:32</time>}' : ''}>${
    showDetails
      ? '\n    <Text size="body-s" color="secondary"><bdi>All 48 documents passed verification and the archive can be downloaded.</bdi></Text>\n  '
      : ''
  }</TimelineItem>${
    count === 'sequence'
      ? `\n  <TimelineItem title="Archive generated"${showTime ? ' time={<time dateTime="2026-03-19T09:28:00Z">09:28</time>}' : ''} />\n  <TimelineItem title="Export requested"${showTime ? ' time="Earlier today"' : ''} />`
      : ''
  }
</Timeline>`,
  render: withOverlaySurface(
    ({ ctx, values }) => <TimelinePlayground ctx={ctx} {...values} />,
    'border-box',
  ),
  states: [
    {
      id: 'sequence',
      title: 'Sequence and event details',
      rows: 'count',
      cols: 'showDetails',
      caption:
        'Compare the marker and line against a single event and a sequence of different row heights.',
    },
  ],
  cases: [
    {
      id: 'order',
      title: 'Equal and missing times',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Swap the first two events to check that the reading order follows the supplied sequence, including when both times match.',
      controls: {
        reverse: { kind: 'boolean', label: 'Swap the first two events', default: false },
      },
      render: withOverlaySurface(EventOrder, 'border-box'),
    },
    {
      id: 'empty',
      title: 'Empty history',
      kind: 'content',
      mode: 'pinned',
      caption: 'The application supplies the empty message and the timeline leaves no axis.',
      render: withOverlaySurface(EmptyHistory, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'compare-versions',
      title: 'Choose versions to compare',
      mode: 'live',
      caption:
        'Toggle any version with the keyboard or pointer. The example owns the set of pressed buttons.',
      code: compareVersionsSource,
      render: withOverlaySurface(
        ({ ctx }) => <CompareVersions subject={ctx.subject} />,
        'border-box',
      ),
    },
    {
      id: 'revision-history',
      title: 'Document revisions',
      mode: 'live',
      caption: 'Expand the changed setting to see the connector grow with the event details.',
      code: revisionHistorySource,
      render: withOverlaySurface(
        ({ ctx }) => <RevisionHistory subject={ctx.subject} />,
        'border-box',
      ),
    },
    {
      id: 'delivery-log',
      title: 'Delivery history with a retry',
      mode: 'live',
      caption: 'Queue another attempt or download the report from the failed event.',
      code: deliveryLogSource,
      render: withOverlaySurface(({ ctx }) => <DeliveryLog subject={ctx.subject} />, 'border-box'),
    },
  ],
});
