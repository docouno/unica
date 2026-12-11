import { Divider, Stack, Text } from '@docouno/unica';
import { useState } from 'react';
import { FacetListPreview } from '../../prototypes/facet-list/facet-list.proto.js';
import type { Facet } from '../../prototypes/facet-list/facet-list.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { filterSidebarComposition } from '../filter-section/filter-sidebar-story.js';
import { panelWidth } from '../filter-section/filter-sidebar-controls.js';

function Facets({
  initial = false,
  items,
  ...subject
}: {
  initial?: boolean;
  items: readonly Facet[];
  'data-wb-subject'?: '';
}) {
  const [selected, setSelected] = useState<readonly string[]>(initial ? ['reference'] : []);
  return (
    <FacetListPreview
      {...subject}
      aria-label="Formats"
      items={items}
      selected={selected}
      onToggle={(id) =>
        setSelected((current) =>
          current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
        )
      }
    />
  );
}

export default defineComponent({
  id: 'facet-list',
  title: 'FacetList',
  componentName: 'FacetList',
  category: 'Selection & Pickers',
  status: 'Proto',
  summary: 'Compact filter rows with a stable name, pressed state and a count at inline-end.',
  props: {
    label: {
      kind: 'string',
      group: 'Content',
      default: 'Cross-disciplinary reference material',
      description: 'Name of the facet option.',
    },
    count: {
      kind: 'enum',
      group: 'Content',
      default: '1,000',
      choices: [
        { value: 'absent', label: 'No count' },
        { value: '0' },
        { value: '9' },
        { value: '10' },
        { value: '999' },
        { value: '1,000' },
      ],
      description: 'An optional, already formatted count.',
      demo: true,
    },
    selected: {
      kind: 'boolean',
      group: 'Preview',
      default: false,
      description: 'Start with the reference facet pressed.',
      demo: true,
    },
    disabled: {
      kind: 'boolean',
      group: 'Availability',
      default: false,
      description: 'Show the reference facet without making it actionable.',
    },
  },
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Facets
        {...ctx.subject}
        key={String(values.selected)}
        initial={values.selected}
        items={[
          { id: 'notes', label: 'Notes', count: 10 },
          {
            id: 'reference',
            label: values.label,
            disabled: values.disabled,
            ...(values.count === 'absent' ? {} : { count: values.count }),
          },
          { id: 'archive', label: 'Archive', count: 0 },
        ]}
      />
    ),
    'border-box',
  ),
  code: ({
    label,
    count,
    disabled,
  }) => `import { FacetListPreview } from '../../prototypes/facet-list/facet-list.proto.js';

<FacetListPreview
  items={[{ id: 'reference', label: ${JSON.stringify(label)}${count === 'absent' ? '' : `, count: ${JSON.stringify(count)}`}${disabled ? ', disabled: true' : ''} }]}
  selected={selected}
  onToggle={toggleFacet}
/>`,
  states: [
    { id: 'availability', title: 'Selection and availability', rows: 'selected', cols: 'disabled' },
    { id: 'counts', title: 'Optional and changing counts', rows: 'count' },
  ],
  compositions: [
    filterSidebarComposition,
    {
      id: 'counts',
      title: 'Counts at the edge of a narrow panel',
      mode: 'live',
      reset: true,
      controls: {
        width: { ...panelWidth, default: '260' },
        more: { kind: 'boolean', label: 'Increase counts', default: true },
      },
      caption:
        'Compare 9 → 10 and 999 → 1,000 alongside a zero and an omitted count. Try 260 px, 120% text and RTL together.',
      render: ({ ctx }) => {
        const more = ctx.story?.controls.more !== false;
        return (
          <Stack
            gap={4}
            data-surface={ctx.surface}
            className={ctx.surface === 'overlay' ? 'unica-overlay-surface' : undefined}
            style={{
              position: 'relative',
              padding: 12,
              inlineSize: Number(ctx.story?.controls.width ?? 260),
              maxInlineSize: '100%',
              marginInline: 'auto',
            }}
          >
            <Text as="p" size="body-s" weight="semibold">
              Collection formats
            </Text>
            <Divider />
            <Facets
              initial
              items={[
                { id: 'notes', label: 'Interview notes', count: more ? 10 : 9 },
                {
                  id: 'reference',
                  label: 'Cross-disciplinary reference material',
                  count: more ? '1,000' : 999,
                },
                { id: 'archive', label: 'Archive', count: 0 },
                { id: 'uncategorized', label: 'Uncategorized' },
              ]}
            />
          </Stack>
        );
      },
      code: `import { useState } from 'react';
import { FacetListPreview } from '../../prototypes/facet-list/facet-list.proto.js';

export function FormatFacets() {
  const [selected, setSelected] = useState([]);
  const items = [
    { id: 'notes', label: 'Interview notes', count: 10 },
    { id: 'reference', label: 'Cross-disciplinary reference material', count: '1,000' },
    { id: 'archive', label: 'Archive', count: 0 },
  ];
  return <FacetListPreview aria-label="Collection formats" items={items} selected={selected}
    onToggle={(id) => setSelected(selected.includes(id)
      ? selected.filter((item) => item !== id) : [...selected, id])} />;
}`,
    },
  ],
});
