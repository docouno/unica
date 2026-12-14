# FilterSection

A named group of collection filters. The section provides a heading, space for a section-level clear action and a vertically stacked content slot. The application owns the selected IDs and decides what clearing this group means.

## Layout and feedback

When text search and choices narrow the same collection, put the search field above the chips or facets. Keep their reading and tab order in sync. The section reset clears both constraints.

The header keeps a heading column and a reserved action column. Its minimum block size is the small control height (30 CSS px at the default text scale). The heading can wrap, including long words. The action column keeps its width when Clear is hidden. Four pixels separate the header and the content. Both columns follow the writing direction. Use the inherited surface for the section and the neutral ghost action for Clear.

Use a muted uppercase caption and a small ghost × at the opposite edge. Its tooltip and accessible name identify the section, for example **Clear Document format filters**. Supply a localized action label when needed. With no available action, there is no Tab stop. Selection changes in a neighboring section preserve focus. When keyboard activation removes the focused Clear button, focus moves to the heading with a visible indicator. Pointer activation leaves the heading unfocused. A refused request keeps the button available. Delayed acceptance respects focus that has already moved elsewhere.

## Usage

Supply `title` and `children`. Pass `onClear` while a constraint is active. Omit it to reserve the same space without rendering a button. Set `clearLabel` to localize the default “Clear … filters” action. The section ref addresses the named section.

```tsx
import { FilterSection, FacetList, FacetItem } from '@docouno/unica';

<FilterSection title="Format" onClear={selected ? clear : undefined}>
  <FacetList>
    <FacetItem pressed={selected} onClick={toggle} count={12}>Notes</FacetItem>
  </FacetList>
</FilterSection>
```

## Workbench examples

[Document filter sidebar](/?item=filter-section&tab=compositions&block=sidebar) brings FilterSection, FacetList, ActiveFilterBar and StatTile together. The width and owner response controls let you compare 260 and 300 CSS px, acceptance, delay and refusal. Select or clear the two groups independently, then remove the remaining filters from the footer. Keeping the bar after the controls protects the position of the next choice when the summary wraps. The selection, facet counts and result count are live local data.

[Single availability filter](/?item=filter-section&tab=compositions&block=availability) demonstrates the section with a shipped Checkbox. Product filtering rules, networking, data and URL state belong to the consumer.
