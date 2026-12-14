import { FilterSection, Checkbox, Stack } from '@docouno/unica';
import { useState } from 'react';
import { previewText } from '../preview-code.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { filterSidebarComposition } from './filter-sidebar-story.js';

function Availability({
  title = 'Availability',
  initial = false,
  onClear,
  clearLabel,
  ...subject
}: {
  title?: string;
  initial?: boolean;
  onClear?: () => void;
  clearLabel?: string;
  'data-wb-subject'?: '';
}) {
  const [checked, setChecked] = useState(initial);
  return (
    <FilterSection
      {...subject}
      title={title}
      clearLabel={clearLabel || undefined}
      onClear={
        checked
          ? () => {
              setChecked(false);
              onClear?.();
            }
          : undefined
      }
    >
      <Checkbox label="In stock" checked={checked} onCheckedChange={setChecked} />
    </FilterSection>
  );
}

export default defineComponent({
  id: 'filter-section',
  title: 'FilterSection',
  category: 'Selection & Pickers',
  status: 'UI',
  summary: 'A named filter section with space reserved for its own clear action.',
  props: {
    title: {
      kind: 'string',
      group: 'Content',
      default: 'Availability',
      examples: ['Availability', 'International shipping availability'],
      description: 'Visible section name, also used to identify the clear action.',
    },
    onClear: {
      kind: 'action',
      group: 'Interaction',
      publicType: '() => void',
      description: 'Supply only when the section can be cleared.',
      code: 'clear',
    },
    clearLabel: {
      kind: 'string',
      group: 'Accessibility',
      default: '',
      description: 'Accessible name and tooltip for the reset button. Leave empty for the default.',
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
        clearLabel={values.clearLabel}
        onClear={ctx.action('onClear')}
        key={String(values.hasSelection)}
        initial={values.hasSelection}
      />
    ),
    'border-box',
  ),
  code: ({ title, clearLabel }) => `import { Checkbox, FilterSection } from '@docouno/unica';

<FilterSection title=${previewText(title)}${clearLabel ? ' clearLabel=' + previewText(clearLabel) : ''} onClear={selected ? clear : undefined}>
  <Checkbox label="In stock" checked={selected} onCheckedChange={setSelected} />
</FilterSection>`,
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
import { Checkbox, FilterSection } from '@docouno/unica';

export function AvailabilityFilter() {
  const [checked, setChecked] = useState(false);
  return (
    <FilterSection title="Availability" onClear={checked ? () => setChecked(false) : undefined}>
      <Checkbox label="In stock" checked={checked} onCheckedChange={setChecked} />
    </FilterSection>
  );
}`,
    },
  ],
});
