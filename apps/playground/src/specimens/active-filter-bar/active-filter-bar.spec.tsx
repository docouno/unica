import { ActiveFilterBar, Chip, Stack } from '@docouno/unica';
import { useRef, useState } from 'react';
import { previewText } from '../preview-code.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { filterSidebarComposition } from '../filter-section/filter-sidebar-story.js';

function Topic({
  initial = true,
  groupLabel,
  clearLabel,
  onClear,
  onRemove,
  ...subject
}: {
  initial?: boolean;
  groupLabel?: string;
  clearLabel?: string;
  onClear?: () => void;
  onRemove?: (id: string) => void;
  'data-wb-subject'?: '';
}) {
  const [selected, setSelected] = useState(initial);
  const target = useRef<HTMLInputElement>(null);
  return (
    <Stack gap={8}>
      <ActiveFilterBar
        {...subject}
        groupLabel={groupLabel || undefined}
        clearLabel={clearLabel || undefined}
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
        onRemove={(id) => {
          setSelected(false);
          onRemove?.(id);
        }}
        onClear={() => {
          setSelected(false);
          onClear?.();
        }}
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
  status: 'UI',
  summary: 'Remove active filters individually or clear the current selection in one action.',
  props: {
    items: {
      kind: 'slot',
      group: 'Content',
      default: 'guides',
      choices: [{ value: 'guides', label: 'Reading guides', code: 'activeFilters' }],
      publicType: 'readonly TagGroupItem[]',
      description: 'Controlled list of active filters. Pass an empty array after clearing.',
    },
    emptyFocusRef: {
      kind: 'action',
      group: 'References',
      code: 'firstFilter',
      publicType: 'RefObject<HTMLElement | null>',
      description: 'Where focus returns after the last keyboard removal.',
    },
    onClear: {
      kind: 'action',
      group: 'Interaction',
      code: 'clearFilters',
      publicType: '() => void',
      description: 'Request clearing all filters.',
    },
    onRemove: {
      kind: 'action',
      group: 'Interaction',
      code: 'removeFilter',
      publicType: '(id: string) => void',
      description: 'Request removal by stable ID.',
    },
    clearLabel: {
      kind: 'string',
      group: 'Accessibility',
      default: 'Clear all',
      description: 'Action text for clearing the selection.',
    },
    groupLabel: {
      kind: 'string',
      group: 'Accessibility',
      default: 'Active filters',
      description: 'Accessible name for the group of removable filters.',
    },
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
      <Topic
        {...ctx.subject}
        groupLabel={values.groupLabel}
        clearLabel={values.clearLabel}
        onClear={ctx.action('onClear')}
        onRemove={ctx.action('onRemove')}
        key={String(values.selected)}
        initial={values.selected}
      />
    ),
    'border-box',
  ),
  code: ({ clearLabel, groupLabel }) => `import { ActiveFilterBar } from '@docouno/unica';

<ActiveFilterBar
  items={activeFilters}${clearLabel && clearLabel !== 'Clear all' ? ' clearLabel=' + previewText(clearLabel) : ''}${groupLabel && groupLabel !== 'Active filters' ? ' groupLabel=' + previewText(groupLabel) : ''}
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
import { Chip, Stack, ActiveFilterBar } from '@docouno/unica';

export function GuideFilter() {
  const target = useRef(null);
  const [selected, setSelected] = useState(true);
  return (
    <Stack gap={8}>
      <ActiveFilterBar items={selected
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
