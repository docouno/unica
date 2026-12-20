# AllocationBar

Show how a few categories share a capacity or contribute to a total. Use stable IDs and series assignments so the same category keeps its color across filters. Use Meter for a single reading and Progress for a running operation.

## Reading the scale

Lead with the total in heading-l and its limit in smaller type on the same baseline. Show the available amount and any exclusions alongside them. The summary wraps above the track on narrow screens.

The 8px track shows each positive amount in order, with up to 2px between fills. The unused end represents free capacity. Keep the proportions even for a share smaller than a pixel. If usage exceeds the limit, scale the track to the actual total, mark the limit and hatch the excess. Exclusions never extend the bar. Keep all categories in the legend, including zeros.

## Reading the legend

Start the legend at the same edge as the track. Each group takes its content width. Put the tabular figure first, then the series marker and name, then an optional detail. Group starts follow the content, independently of segment widths. Use a fine vertical rule only between neighbors on the same line. Wrap whole groups in reading order. At 240–399px, four groups form two pairs with content-sized columns. At widths below 400px, reduce the figure from body-l to heading-s and the label from body-xs to caption-l. Longer text can wrap within a group. Prefer a table for long descriptions or many categories.

- For storage, use GB and set `max` to the capacity. Keep free space visible.
- For traffic, set `max` to the sum of visits and supply a `summary` with that total. The example uses `formatValue` for the percentage, a smaller percent sign and `item.detail` for the exact count. The host chooses the denominator.
- For a budget, use `item.excluded` for amounts that did not fit. The detail becomes a warning. A supplied `item.detail` replaces its default message, so include the excluded amount when localizing it.

## Filtering by category

Omit `onValueChange` for a passive list with no tab stops. For filtering, start with an empty array of IDs in `value`. An empty selection shows all details. The host keeps the full distribution in `items` and shows matching sections in their original order. Filtering leaves the total and the scale intact.

In `multiple` mode (the default), each category toggles independently. For example, selecting Role followed by Project shows both sections. Selecting Role again leaves Project. In `single` mode, choosing another category replaces the previous selection. In both modes, deselecting the last category or pressing Escape inside the legend clears the filter.

Tab reaches each legend button, including zero and tiny shares. Click, Enter or Space toggles a category. Clicking a segment also focuses its legend button. Each button exposes its own pressed state. Only the background changes on selection. Keep the label and marker intact. In forced colors, use the system selection background and text colors. Reserve the outer ring for keyboard focus.

At rest, all segments have full intensity. During selection, hover or keyboard focus, the selected and inspected segments stay bright together. The others dim. Inspecting a group leaves the filter untouched. Emphasis fades over 120ms and changes immediately with reduced motion.

## Preview scope

Open the Session context scene to try an all-or-nothing budget. Turning off Review checklist lets Research notebook fit. The host owns the policy and the choice of which detail rows to display. The playground uses English formatting, nonnegative amounts and positive limits. The module path and types will be finalized at delivery.
