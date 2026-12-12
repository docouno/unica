import { FilterSidebar } from './filter-sidebar.js';
import { panelWidth, filterOwner, filterSidebarCaption } from './filter-sidebar-controls.js';

const sidebarCode = `import { useRef, useState } from 'react';
import { Stack } from '@docouno/unica';
import { FilterSectionPreview } from '../../prototypes/filter-section/filter-section.proto.js';
import { FacetListPreview } from '../../prototypes/facet-list/facet-list.proto.js';
import { ActiveFilterBarPreview } from '../../prototypes/active-filter-bar/active-filter-bar.proto.js';
import { StatTilePreview } from '../../prototypes/stat-tile/stat-tile.proto.js';

const facets = [
  { id: 'draft', label: 'Draft', count: 10 },
  { id: 'published', label: 'Published', count: 90 },
];

export function DocumentFilters() {
  const [selected, setSelected] = useState([]);
  const first = useRef(null);
  const matches = facets.filter(({ id }) => selected.includes(id));

  return (
    <Stack gap={12}>
      <StatTilePreview label="Documents" total={100}
        value={matches.length ? matches.reduce((sum, item) => sum + item.count, 0) : 100} />
      <FilterSectionPreview title="Review stage"
        onClear={selected.length ? () => setSelected([]) : undefined}>
        <FacetListPreview firstRef={first} items={facets} selected={selected}
          onToggle={(id) => setSelected(selected.includes(id)
            ? selected.filter((value) => value !== id) : [...selected, id])} />
      </FilterSectionPreview>
      <ActiveFilterBarPreview
        items={matches.map(({ id, label }) => ({ id, label, removeLabel: 'Remove ' + label }))}
        onRemove={(id) => setSelected(selected.filter((value) => value !== id))}
        onClear={() => setSelected([])}
        emptyFocusRef={first}
      />
    </Stack>
  );
}`;

export const filterSidebarComposition = {
  id: 'sidebar',
  title: 'Document filter sidebar',
  mode: 'live',
  controls: { width: panelWidth, owner: filterOwner },
  reset: true,
  caption: filterSidebarCaption,
  code: sidebarCode,
  render: FilterSidebar,
} as const;
