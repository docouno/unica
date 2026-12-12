import { Badge, Stack, Text } from '@docouno/unica';
import { StatTilePreview } from '../../prototypes/stat-tile/stat-tile.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { filterSidebarComposition } from '../filter-section/filter-sidebar-story.js';

export default defineComponent({
  id: 'stat-tile',
  title: 'StatTile',
  category: 'Feedback & Status',
  status: 'Proto',
  summary: 'A passive readout with a label, a formatted value and optional supporting context.',
  props: {
    label: {
      kind: 'string',
      group: 'Content',
      default: 'Documents reviewed',
      description: 'Names the value.',
    },
    value: {
      kind: 'string',
      group: 'Content',
      default: '80',
      examples: ['0', '80', '1,024'],
      description: 'Formatted number, ratio or other short metric supplied by the caller.',
    },
    total: {
      kind: 'string',
      group: 'Content',
      default: '120',
      description:
        'Optional formatted total shown beside the value. Leave empty for a single number.',
    },
    detail: {
      kind: 'slot',
      group: 'Content',
      default: 'none',
      description: 'Optional semantic marker or trend text.',
      choices: [
        { value: 'none', label: 'None', omit: true },
        {
          value: 'status',
          label: 'Status',
          code: '<Badge size="s" status="success">On track</Badge>',
        },
        {
          value: 'change',
          label: 'Change',
          code: '<Text size="caption-l">12 more this week</Text>',
        },
      ],
    },
  },
  render: withOverlaySurface(
    ({ ctx, values }) => (
      <StatTilePreview
        {...ctx.subject}
        label={values.label}
        value={values.value}
        total={values.total || undefined}
        detail={
          values.detail === 'status' ? (
            <Badge size="s" status="success">
              On track
            </Badge>
          ) : values.detail === 'change' ? (
            <Text size="caption-l" color="secondary">
              12 more this week
            </Text>
          ) : undefined
        }
      />
    ),
    'border-box',
  ),
  code: ({ label, value, total, detail }) => `import { Badge, Text } from '@docouno/unica';
import { StatTilePreview } from '../../prototypes/stat-tile/stat-tile.proto.js';

<StatTilePreview label=${JSON.stringify(label)} value=${JSON.stringify(value)}${total ? ` total=${JSON.stringify(total)}` : ''}${detail === 'status' ? ' detail={<Badge size="s" status="success">On track</Badge>}' : detail === 'change' ? ' detail={<Text size="caption-l">12 more this week</Text>}' : ''} />`,
  states: [{ id: 'context', title: 'Value and optional context', rows: 'value', cols: 'detail' }],
  compositions: [
    filterSidebarComposition,
    {
      id: 'review-summary',
      title: 'Readout and review status',
      mode: 'pinned',
      caption:
        'A fixed pair shows a formatted ratio and a real zero. Both readouts stay outside the Tab order.',
      render: withOverlaySurface(
        () => (
          <Stack gap={8} style={{ maxInlineSize: 300, marginInline: 'auto' }}>
            <StatTilePreview
              label="Reviewed this month"
              value={80}
              total={120}
              detail={
                <Text size="caption-l" color="secondary">
                  12 more than last month
                </Text>
              }
            />
            <StatTilePreview
              label="Blocked reviews"
              value={0}
              detail={
                <Badge size="s" status="success">
                  None blocked
                </Badge>
              }
            />
          </Stack>
        ),
        'border-box',
      ),
      code: `import { Badge, Stack, Text } from '@docouno/unica';
import { StatTilePreview } from '../../prototypes/stat-tile/stat-tile.proto.js';

export function ReviewSummary() {
  return (
    <Stack gap={8}>
      <StatTilePreview label="Reviewed this month" value={80} total={120}
        detail={<Text size="caption-l">12 more than last month</Text>} />
      <StatTilePreview label="Blocked reviews" value={0}
        detail={<Badge size="s" status="success">None blocked</Badge>} />
    </Stack>
  );
}`,
    },
  ],
});
