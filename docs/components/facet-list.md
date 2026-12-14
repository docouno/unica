# FacetList

FacetList is a vertical set of independent filter choices. Each FacetItem is a list item containing one named button with `aria-pressed`. The application supplies order, availability, count and the accepted selection. Enter, Space and click each propose one toggle. Normal Tab order visits enabled options.

## Row anatomy

Start the flexible label at the 8 px inset. Share the label, 1 em check slot and optional count column across the list. Checks stay aligned when digit counts differ. Use the small control gap inside a row and 2 px between rows. The row starts at the small control height and grows with text. The coarse-pointer target is at least 44 px high. The label wraps and can break a long word. The count takes its own space, uses tabular figures and stays visible beside the label. Zero is shown. An omitted count leaves no audible value. The accessible name stays the facet label. The count is available once as its description.

The resting row sits on the inherited material. Hover adds a neutral tint. Selection adds a neutral surface and an accent check, and hover still registers on selected rows. A separate inset focus outline remains visible with selection. A disabled row retains its accepted state and count with unavailable ink. Forced colors preserve the selected boundary and keyboard outline. Reduced motion removes the background transition.

## Usage

Pass `FacetItem` children to `FacetList`. The list accepts a ref and native list attributes. Each item takes a required `pressed` boolean and a label as children. The ref, `disabled`, `onClick` and other button attributes go to the button. `count` accepts a string or number. Wrap the list in a [FilterSection](filter-section.md) for a shared reset.

```tsx
import { FacetItem, FacetList } from '@docouno/unica';

<FacetList aria-label="Format">
  {formats.map(({ id, label, count }) => (
    <FacetItem key={id} pressed={selected.includes(id)} count={count}
      onClick={() => toggle(id)}>{label}</FacetItem>
  ))}
</FacetList>
```

## Workbench examples

[Counts at the edge](/?item=facet-list&tab=compositions&block=counts) changes 9 to 10 and 999 to 1,000 in the same rows. Compare a zero and an absent count at 260 px, 120% text and RTL. [The sidebar](/?item=facet-list&tab=compositions&block=sidebar) uses live counts and selection from the same model. Keep the owner response on **Keep current filters** to see a refused toggle.
