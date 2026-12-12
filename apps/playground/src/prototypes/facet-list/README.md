# FacetList design handoff

FacetList is a vertical set of independent filter choices. Each FacetItem is a list item containing one named button with `aria-pressed`. The application supplies order, availability, count and the accepted selection. Enter, Space and click each propose one toggle. Normal Tab order visits enabled options.

## Row anatomy

Start the flexible label at the 8 px inset. Share the label, 1 em check slot and optional count column across the list. Checks stay aligned when digit counts differ. Use the small control gap inside a row and 2 px between rows. The row starts at the small control height and grows with text. The coarse-pointer target is at least 44 px high. The label wraps and can break a long word. The count takes its own space, uses tabular figures and stays visible beside the label. Zero is shown. An omitted count leaves no audible value. The accessible name stays the facet label. The count is available once as its description.

The resting row sits on the inherited material. Hover adds a neutral tint. Selection adds a neutral surface and an accent check, and hover still registers on selected rows. A separate inset focus outline remains visible with selection. A disabled row retains its accepted state and count with unavailable ink. Forced colors preserve the selected boundary and keyboard outline. Reduced motion removes the background transition.

## Inspect the design

[Counts at the edge](/?item=facet-list&tab=compositions&block=counts) changes 9 to 10 and 999 to 1,000 in the same rows. Compare a zero and an absent count at 260 px, 120% text and RTL. [The sidebar](/?item=facet-list&tab=compositions&block=sidebar) uses live counts and selection from the same model. Keep the owner response on **Keep current filters** to see a refused toggle.

[Chip count study](/?item=chip&tab=states&block=counts) uses the shipped native controls and a prototype count slot. The count follows the label at a 4 px gap, uses tabular figures and preserves the leading check, capsule size and original option text. It keeps visual space when the label shortens. The standalone checkbox and both ChipGroup selection models demonstrate unchanged submission and reset values. The group study connects its option descriptions in the fixture. The package should attach them in the shared Chip renderer while preserving existing descriptions and `textValue`.
