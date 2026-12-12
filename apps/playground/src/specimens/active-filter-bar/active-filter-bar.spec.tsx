import { Chip, Stack } from '@docouno/unica';
import { useRef, useState } from 'react';
import { ActiveFilterBarPreview } from '../../prototypes/active-filter-bar/active-filter-bar.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { filterSidebarComposition } from '../filter-section/filter-sidebar-story.js';

function Topic({ initial = true, ...subject }: { initial?: boolean; 'data-wb-subject'?: '' }) {
  const [selected, setSelected] = useState(initial);
  const target = useRef<HTMLInputElement>(null);
  return (
    <Stack gap={8}>
      <ActiveFilterBarPreview
        {...subject}
        items={
          selected
            ? [
                {
                  id: 'guides',
                  label: 'Reading guides',
                  removeLabel: 'Remove Reading guides filter',
                },
              ]
            : []
        }
        onRemove={() => setSelected(false)}
        onClear={() => setSelected(false)}
        emptyFocusRef={target}
      />
      <Chip ref={target} size="s" checked={selected} onCheckedChange={setSelected}>
        Reading guides
      </Chip>
    </Stack>
  );
}

export default defineComponent({
  id: 'active-filter-bar',
  title: 'ActiveFilterBar',
  category: 'Selection & Pickers',
  status: 'Proto',
  summary: 'Remove active filters individually or clear the current selection in one action.',
  props: {
    selected: {
      kind: 'boolean',
      group: 'Preview',
      default: true,
      demo: true,
      description: 'Start with an active filter. The empty bar occupies no space or Tab stop.',
    },
  },
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Topic {...ctx.subject} key={String(values.selected)} initial={values.selected} />
    ),
    'border-box',
  ),
  code: () => `import { ActiveFilterBarPreview } from '../../prototypes/active-filter-bar/active-filter-bar.proto.js';

<ActiveFilterBarPreview
  items={activeFilters}
  onRemove={removeFilter}
  onClear={clearFilters}
  emptyFocusRef={firstFilter}
/>`,
  states: [{ id: 'presence', title: 'Presence in the filter layout', rows: 'selected' }],
  compositions: [
    filterSidebarComposition,
    {
      id: 'last-filter',
      title: 'Return to a filter after removal',
      mode: 'live',
      reset: true,
      caption:
        'Use the keyboard to activate × or Clear all. Focus moves to the choice below. A pointer click leaves that choice unfocused.',
      render: withOverlaySurface(() => <Topic />, 'border-box'),
      code: `import { useRef, useState } from 'react';
import { Chip, Stack } from '@docouno/unica';
import { ActiveFilterBarPreview } from '../../prototypes/active-filter-bar/active-filter-bar.proto.js';

export function GuideFilter() {
  const target = useRef(null);
  const [selected, setSelected] = useState(true);
  return (
    <Stack gap={8}>
      <ActiveFilterBarPreview items={selected
        ? [{ id: 'guides', label: 'Reading guides', removeLabel: 'Remove Reading guides filter' }]
        : []} emptyFocusRef={target}
        onRemove={() => setSelected(false)} onClear={() => setSelected(false)} />
      <Chip ref={target} checked={selected} onCheckedChange={setSelected}>Reading guides</Chip>
    </Stack>
  );
}`,
    },
  ],
});
