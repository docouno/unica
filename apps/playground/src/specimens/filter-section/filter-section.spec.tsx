import { Checkbox, Stack } from '@docouno/unica';
import { useState } from 'react';
import { FilterSectionPreview } from '../../prototypes/filter-section/filter-section.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { filterSidebarComposition } from './filter-sidebar-story.js';

function Availability({
  title = 'Availability',
  initial = false,
  ...subject
}: {
  title?: string;
  initial?: boolean;
  'data-wb-subject'?: '';
}) {
  const [checked, setChecked] = useState(initial);
  return (
    <FilterSectionPreview
      {...subject}
      title={title}
      onClear={checked ? () => setChecked(false) : undefined}
    >
      <Checkbox label="In stock" checked={checked} onCheckedChange={setChecked} />
    </FilterSectionPreview>
  );
}

export default defineComponent({
  id: 'filter-section',
  title: 'FilterSection',
  category: 'Selection & Pickers',
  status: 'Proto',
  summary: 'A named filter section with space reserved for its own clear action.',
  props: {
    title: {
      kind: 'string',
      group: 'Content',
      default: 'Availability',
      examples: ['Availability', 'International shipping availability'],
      description: 'Visible section name, also used to identify the clear action.',
    },
    hasSelection: {
      kind: 'boolean',
      group: 'Preview',
      default: false,
      demo: true,
      description: 'Start with the filter selected and the clear action present.',
    },
  },
  states: [{ id: 'header', title: 'Header and clear action', rows: 'title', cols: 'hasSelection' }],
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Availability
        {...ctx.subject}
        title={values.title}
        key={String(values.hasSelection)}
        initial={values.hasSelection}
      />
    ),
    'border-box',
  ),
  code: ({ title }) => `import { Checkbox } from '@docouno/unica';
import { FilterSectionPreview } from '../../prototypes/filter-section/filter-section.proto.js';

<FilterSectionPreview title=${JSON.stringify(title)} onClear={selected ? clear : undefined}>
  <Checkbox label="In stock" checked={selected} onCheckedChange={setSelected} />
</FilterSectionPreview>`,
  compositions: [
    filterSidebarComposition,
    {
      id: 'availability',
      title: 'A single availability filter',
      mode: 'live',
      reset: true,
      caption:
        'Toggle the checkbox to reveal the reset action. Activate it with the keyboard and follow focus to the section heading.',
      render: withOverlaySurface(
        () => (
          <Stack gap={8}>
            <Availability />
            <Availability title="Delivery" />
          </Stack>
        ),
        'border-box',
      ),
      code: `import { useState } from 'react';
import { Checkbox } from '@docouno/unica';
import { FilterSectionPreview } from '../../prototypes/filter-section/filter-section.proto.js';

export function AvailabilityFilter() {
  const [checked, setChecked] = useState(false);
  return (
    <FilterSectionPreview title="Availability" onClear={checked ? () => setChecked(false) : undefined}>
      <Checkbox label="In stock" checked={checked} onCheckedChange={setChecked} />
    </FilterSectionPreview>
  );
}`,
    },
  ],
});
