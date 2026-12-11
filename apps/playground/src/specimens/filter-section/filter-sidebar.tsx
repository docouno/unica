import { Badge, Divider, Stack, Title } from '@docouno/unica';
import { useEffect, useRef, useState } from 'react';
import { ActiveFilterBarPreview } from '../../prototypes/active-filter-bar/active-filter-bar.proto.js';
import { FacetListPreview } from '../../prototypes/facet-list/facet-list.proto.js';
import type { Facet } from '../../prototypes/facet-list/facet-list.proto.js';
import { FilterSectionPreview } from '../../prototypes/filter-section/filter-section.proto.js';
import { StatTilePreview } from '../../prototypes/stat-tile/stat-tile.proto.js';
import type { PreviewProps } from '../../workbench/types.js';
import { filterOwner } from './filter-sidebar-controls.js';
import './filter-sidebar.css';

const formats = [
  { id: 'notes', label: 'Research notes' },
  { id: 'reports', label: 'Published reports' },
  { id: 'references', label: 'Cross-disciplinary reference material' },
  { id: 'restricted', label: 'Restricted documents', disabled: true },
] satisfies Facet[];

const stages = [
  { id: 'draft', label: 'Draft' },
  { id: 'review', label: 'In review' },
  { id: 'published', label: 'Published' },
] satisfies Facet[];

const inventory: readonly (readonly number[])[] = [
  [210, 9, 781],
  [48, 10, 124],
  [12, 0, 27],
  [0, 0, 0],
];
const number = new Intl.NumberFormat('en-US');
const allFacets = [...formats, ...stages];

function permits(ids: readonly string[], group: readonly Facet[], id: string) {
  return ids.includes(id) || !group.some((facet) => ids.includes(facet.id));
}

function matching(selected: readonly string[]): number {
  return formats.reduce((total, format, row) => {
    if (!permits(selected, formats, format.id)) {
      return total;
    }
    return stages.reduce(
      (sum, stage, col) =>
        permits(selected, stages, stage.id) ? sum + (inventory[row]?.[col] ?? 0) : sum,
      total,
    );
  }, 0);
}

function resultsFor(facet: Facet, opposite: readonly Facet[], selection: readonly string[]) {
  const otherIds = selection.filter((id) => opposite.some((item) => item.id === id));
  return { ...facet, count: number.format(matching([...otherIds, facet.id])) };
}

export function FilterSidebar({ ctx }: PreviewProps) {
  const width = Number(ctx.story?.controls.width ?? 300);
  const owner = ctx.story?.controls.owner ?? filterOwner.default;
  const [selected, setSelected] = useState<readonly string[]>(['notes', 'reports', 'review']);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstFacet = useRef<HTMLButtonElement>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  function propose(kind: string, change: (current: readonly string[]) => readonly string[]) {
    ctx.action(kind)(change(selected));
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    if (owner === 'hold') {
      timer.current = setTimeout(() => setSelected(change), 950);
    } else if (owner === 'accept') {
      setSelected(change);
    }
  }

  function toggle(id: string) {
    propose('Toggle facet', (current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  const tags = allFacets
    .filter((facet) => selected.includes(facet.id))
    .map(({ id, label }) => ({ id, label, removeLabel: `Remove ${label} filter` }));
  const shown = matching(selected);
  return (
    <aside
      aria-label="Collection filters"
      data-surface={ctx.surface}
      className={
        ctx.surface === 'overlay'
          ? 'filter-sidebar-preview unica-overlay-surface'
          : 'filter-sidebar-preview'
      }
      style={{ inlineSize: width, maxInlineSize: '100%', marginInline: 'auto' }}
    >
      <Stack gap={12}>
        <Title as="h2" size="heading-m">
          Filter documents
        </Title>
        <StatTilePreview
          label="Matching documents"
          value={`${number.format(shown)} / ${number.format(matching([]))}`}
          detail={
            shown === 0 ? (
              <Badge size="s" status="warning">
                No matches
              </Badge>
            ) : undefined
          }
        />
        <ActiveFilterBarPreview
          items={tags}
          onRemove={(id) =>
            propose('Remove filter', (current) => current.filter((value) => value !== id))
          }
          onClear={() => propose('Clear all filters', () => [])}
          emptyFocusRef={firstFacet}
        />
        <Divider />
        <FilterSectionPreview
          title="Document format"
          onClear={
            formats.some(({ id }) => selected.includes(id))
              ? () =>
                  propose('Clear formats', (current) =>
                    current.filter((id) => !formats.some((item) => item.id === id)),
                  )
              : undefined
          }
        >
          <FacetListPreview
            firstRef={firstFacet}
            items={formats.map((item) => resultsFor(item, stages, selected))}
            selected={selected}
            onToggle={toggle}
          />
        </FilterSectionPreview>
        <FilterSectionPreview
          title="Review stage"
          onClear={
            stages.some(({ id }) => selected.includes(id))
              ? () =>
                  propose('Clear stages', (current) =>
                    current.filter((id) => !stages.some((item) => item.id === id)),
                  )
              : undefined
          }
        >
          <FacetListPreview
            items={stages.map((item) => resultsFor(item, formats, selected))}
            selected={selected}
            onToggle={toggle}
          />
        </FilterSectionPreview>
      </Stack>
    </aside>
  );
}
