# AllocationBar

Show how a few categories share a capacity or contribute to a total. Use stable IDs and series assignments so the same category keeps its color across filters. Use Meter for a single reading and Progress for a running operation.

## Usage

Load the two stylesheets once, in this order. In a React Server Components app, import the component in a client module.

```tsx
import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { AllocationBar } from '@docouno/unica/viz';

const storage = [
  { id: 'media', label: 'Media', value: 72, series: 2 },
  { id: 'files', label: 'Documents', value: 18, series: 4 },
] as const;

export function Capacity({ filter }: { filter: (ids: string[]) => void }) {
  return (
    <AllocationBar
      label="Storage"
      items={storage}
      max={200}
      unit="GB"
      selectionMode="multiple"
      onValueChange={filter}
    />
  );
}
```

`AllocationBarProps` accepts a `ref` to the root div. Supply a descriptive `label`, a positive finite `max` and an array of `AllocationItem` records. Each needs a unique nonblank `id`, a `label`, a nonnegative `value` and a `series` from 1 to 6. Optional `excluded` amounts must also be nonnegative. Invalid IDs, amounts, totals or limits throw. Keep all quantities in the same `unit`.

The default `selectionMode="none"` has a passive legend. Choose `single` or `multiple` and provide `onValueChange(ids)` to enable filtering. Use `defaultValue` for the initial IDs or `value` to control every update. Both modes use arrays. Unknown and duplicate IDs are ignored. Single selection uses the first known ID. Buttons respect a disabled fieldset. The filter neither submits a form value nor resets with a form. Control it in the parent when a form should reset it.

Use `locale` to override the provider locale (fallback `en-US`). The optional `messages` object accepts `limit(amount, unit)`, `available(amount)`, `overLimit(amount)` and `excluded(amount)` functions with formatted strings. Supply a `summary` to replace the heading and balance. `formatValue(amount, item)` customizes each figure. Keep its content readable and free of interactive children.

## Reading the scale

Lead with the total in heading-l and its limit in smaller type on the same baseline. Show the available amount and any exclusions alongside them. The summary wraps above the track on narrow screens.

Totals, exclusions and the balance use decimal sums. The default formatter keeps the more precise result of 21 significant digits or 20 fractional digits. Computed fractions can leave a rounding residue. Both totals absorb it before comparison with the limit only when it is too small to change either the sum or one unit at JavaScript number precision.

The 8px track shows each positive amount in order, with up to 2px between fills. The unused end represents free capacity. Keep the proportions even for a share smaller than a pixel. If usage exceeds the limit, scale the track to the actual total, mark the limit and hatch the excess. Exclusions never extend the bar. Keep all categories in the legend, including zeros.

## Reading the legend

Start the legend at the same edge as the track. Each group takes its content width. Put the tabular figure first, then the series marker and name, then an optional detail. Group starts follow the content, independently of segment widths. Use a fine vertical rule only between neighbors on the same line. Wrap whole groups in reading order. At 240–399px, four groups form two pairs with content-sized columns. At widths below 400px, reduce the figure from body-l to heading-s and the label from body-xs to caption-l. Longer text can wrap within a group. Prefer a table for long descriptions or many categories.

- For storage, use GB and set `max` to the capacity. Keep free space visible.
- For traffic, set `max` to the sum of visits and supply a `summary` with that total. The example uses `formatValue` for the percentage, a smaller percent sign and `item.detail` for the exact count. The host chooses the denominator.
- For a budget, use `item.excluded` for amounts that did not fit. The detail becomes a warning. A supplied `item.detail` replaces its default message, so include the excluded amount when localizing it.

## Filtering by category

For a controlled filter, initialize `value` to an empty array of IDs. An empty selection shows all details. The host keeps the full distribution in `items` and shows matching sections in their original order. Filtering leaves the total and the scale intact.

In `multiple` mode, each category toggles independently. For example, selecting Role followed by Project shows both sections. Selecting Role again leaves Project. In `single` mode, choosing another category replaces the previous selection. In both modes, deselecting the last category or pressing Escape inside the legend clears the filter.

Tab reaches each legend button, including zero and tiny shares. Click, Enter or Space toggles a category. Clicking a segment also focuses its legend button. Each button exposes its own pressed state. Selection strengthens the background, label and optional detail together. Figures, series markers and warning colors stay unchanged. In forced colors, use the system selection background and text colors. Reserve the outer ring for keyboard focus.

Keep IDs stable when reordering categories. Focus follows the same category through a move. When that category disappears, focus advances to a surviving neighbor in the previous order.

At rest, all segments have full intensity. During selection, hover or keyboard focus, the selected and inspected segments stay bright together. The others dim. Inspecting a group leaves the filter untouched. Emphasis fades over 120ms and changes immediately with reduced motion.

Hovering a segment or its legend entry changes only the background of an unselected group, even when another group is selected. Only enabled buttons and their segments use the pointer cursor. Passive and disabled groups use the default arrow.

Separators and gaps are neutral. Crossing a gap keeps the previous preview until the pointer reaches another entry. Pausing in a gap for 150ms clears the preview. Leaving the legend clears it immediately. Clicking a separator never changes the selection.

The legend uses two neutral layers over the current surface. Hover uses 7% of the primary foreground. Selection keeps a stronger 13% layer, including while hovered. These subtle fills alone fall below the 3:1 contrast threshold for a state indicator. When users need to confirm an active filter, also show the filtered categories in the results.
