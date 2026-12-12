# FilterSection design handoff

A named group of collection filters. The section provides a heading, space for a section-level clear action and a vertically stacked content slot. The application owns the selected IDs and decides what clearing this group means.

## Layout and feedback

The header keeps a heading column and a reserved action column. Its minimum block size is the small control height (30 CSS px at the default text scale). The heading can wrap, including long words. The action column keeps its width when Clear is hidden. Four pixels separate the header and the content. Both columns follow the writing direction. Use the inherited surface for the section and the neutral ghost action for Clear.

Use a muted uppercase caption and a small ghost × at the opposite edge. Its tooltip and accessible name identify the section, for example **Clear Document format filters**. Supply a localized action label when needed. With no available action, there is no Tab stop. Selection changes in a neighboring section preserve focus. When keyboard activation removes the focused Clear button, focus moves to the heading with a visible indicator. Pointer activation leaves the heading unfocused. A refused request keeps the button available. Delayed acceptance respects focus that has already moved elsewhere.

## Inspect the design

[Document filter sidebar](/?item=filter-section&tab=compositions&block=sidebar) brings FilterSection, FacetList, ActiveFilterBar and StatTile together. The width and owner response controls let you compare 260 and 300 CSS px, acceptance, delay and refusal. Select or clear the two groups independently, then remove the remaining filters from the footer. Keeping the bar after the controls protects the position of the next choice when the summary wraps. The selection, facet counts and result count are live local data.

[Single availability filter](/?item=filter-section&tab=compositions&block=availability) demonstrates the section with a shipped Checkbox. Product filtering rules, networking, data and URL state belong to the consumer.
