import { FacetList, FacetItem, Divider, Stack, Text } from '@docouno/unica';
import { useState } from 'react';
import type { Facet } from '../facet-list/facet.js';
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
    <FacetList {...subject} aria-label="Formats">
      {items.map(({ id, label, count, disabled }) => (
        <FacetItem
          key={id}
          pressed={selected.includes(id)}
          count={count}
          disabled={disabled}
          onClick={() =>
            setSelected((current) =>
              current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
            )
          }
        >
          {label}
        </FacetItem>
      ))}
    </FacetList>
  );
}

export default defineComponent({
  id: 'facet-list',
  title: 'FacetList',
  componentName: 'FacetList',
  category: 'Selection & Pickers',
  status: 'UI',
  summary: 'Compact filter rows with a stable name, pressed state and a count at inline-end.',
  props: {
    children: {
      kind: 'slot',
      group: 'Content',
      publicType: 'ReactNode',
      default: 'formats',
      choices: [{ value: 'formats', label: 'Format options', code: 'formatOptions' }],
      description:
        'Render one FacetItem per option. Give each a pressed value, optional count and click handler.',
    },
    label: {
      demo: true,
      kind: 'string',
      group: 'Content',
      default: 'References',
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
      demo: true,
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
  code: ({ label, count, disabled }) => `import { FacetList, FacetItem } from '@docouno/unica';

<FacetList aria-label="Formats">
  <FacetItem pressed={selected.includes('reference')}${count === 'absent' ? '' : ` count={${JSON.stringify(count)}}`}${disabled ? ' disabled' : ''} onClick={() => toggleFacet('reference')}>{${JSON.stringify(label)}}</FacetItem>
</FacetList>`,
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
import { FacetList, FacetItem } from '@docouno/unica';

export function FormatFacets() {
  const [selected, setSelected] = useState([]);
  const items = [
    { id: 'notes', label: 'Interview notes', count: 10 },
    { id: 'reference', label: 'Cross-disciplinary reference material', count: '1,000' },
    { id: 'archive', label: 'Archive', count: 0 },
  ];
  return <FacetList aria-label="Collection formats">
    {items.map(({ id, label, count }) => <FacetItem key={id} count={count} pressed={selected.includes(id)}
      onClick={() => setSelected(selected.includes(id)
        ? selected.filter((item) => item !== id) : [...selected, id])}>{label}</FacetItem>)}
  </FacetList>;
}`,
    },
  ],
});
