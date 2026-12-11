import { Text } from '@docouno/unica';
import type { BadgeStatus } from '@docouno/unica';
import { StatusDot } from '../../prototypes/status-dot/status-dot.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { choice, toggle } from '../control-props.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  DeliveryResults,
  FeedPresence,
  InlineAvailability,
  deliveryResultsCode,
  inlineAvailabilityCode,
} from './status-dot.examples.js';

const statuses = [
  'neutral',
  'accent',
  'info',
  'success',
  'warning',
  'danger',
] as const satisfies readonly BadgeStatus[];

export default defineComponent({
  id: 'status-dot',
  title: 'StatusDot',
  category: 'Feedback & Status',
  status: 'Proto',
  summary: 'Give an inline state a compact filled or outlined mark.',
  props: {
    status: choice('Semantics', 'Sets the shared semantic tone.', statuses, 'neutral'),
    active: toggle(
      'Semantics',
      'Shows a solid mark when active and an outline when inactive.',
      true,
    ),
    label: {
      kind: 'string',
      group: 'Accessibility',
      default: '',
      description: 'Names a standalone mark. Leave empty when adjacent text supplies the meaning.',
    },
  },
  code: ({ label, active }, attributes) =>
    `import { Text } from '@docouno/unica';
import { StatusDot } from '../../prototypes/status-dot/status-dot.proto.js';

<Text as="span" size="body-s">
  <StatusDot${attributes} />{'\\u00a0'}${label.trim() ? 'Service' : active ? 'Active' : 'Inactive'}
</Text>`,
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Text size="body-s" as="span">
        <StatusDot {...ctx.subject} {...values} />
        {'\u00a0'}
        {values.label.trim() ? 'Service' : values.active ? 'Active' : 'Inactive'}
      </Text>
    ),
    'border-box',
  ),
  states: [
    {
      id: 'status',
      title: 'Semantic tones and fill',
      rows: 'status',
      cols: 'active',
      caption: 'Compare the same fill geometry in each semantic tone.',
    },
  ],
  cases: [
    {
      id: 'presence',
      title: 'Standalone presence marks',
      kind: 'surface',
      mode: 'pinned',
      compareSurfaces: true,
      caption:
        'The filled shape means receiving and the ring means paused. Each shape has its own accessible name.',
      render: withOverlaySurface(FeedPresence, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'delivery-results',
      title: 'Delivery results in a list',
      mode: 'pinned',
      caption:
        'Delivered and Failed stay distinct when both dots are filled and color is unavailable.',
      code: deliveryResultsCode,
      render: withOverlaySurface(DeliveryResults, 'border-box'),
    },
    {
      id: 'inline-availability',
      title: 'Status beside a link',
      mode: 'live',
      caption: 'The outline follows the status word. Tab reaches the schedule link.',
      code: inlineAvailabilityCode,
      render: withOverlaySurface(InlineAvailability, 'border-box'),
    },
  ],
});
