import { FilterSidebar } from './filter-sidebar.js';
import { panelWidth, filterOwner, filterSidebarCaption } from './filter-sidebar-controls.js';

const sidebarCode = `import { useRef, useState } from 'react';
import { Stack, FilterSection, FacetList, FacetItem, ActiveFilterBar, StatTile } from '@docouno/unica';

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
      <StatTile label="Documents" total={100}
        value={matches.length ? matches.reduce((sum, item) => sum + item.count, 0) : 100} />
      <FilterSection title="Review stage"
        onClear={selected.length ? () => setSelected([]) : undefined}>
        <FacetList>
          {facets.map(({ id, label, count }, index) => (
            <FacetItem key={id} ref={index === 0 ? first : undefined} count={count} pressed={selected.includes(id)}
              onClick={() => setSelected(selected.includes(id)
                ? selected.filter((value) => value !== id) : [...selected, id])}>{label}</FacetItem>
          ))}
        </FacetList>
      </FilterSection>
      <ActiveFilterBar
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
