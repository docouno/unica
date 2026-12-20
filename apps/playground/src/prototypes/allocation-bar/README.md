# AllocationBar

Show how categories share a capacity or contribute to a total. Use stable IDs and series assignments so the same category keeps its color across filters.

## Reading the scale

Each segment has its proportional width, even below one percent. The eight-pixel track keeps its height during selection. The spare end of the track represents available capacity. If actual usage exceeds the limit, the scale expands to the used total and hatches the excess beyond the limit. Excluded amounts never extend the bar.

## Reading the legend

Each column keeps its series marker, name and figure together before any interaction. Figures share a baseline when labels wrap. An optional third line adds context. All three lines move together when columns wrap. Keep labels short and prefer a table for many categories or long descriptions.

- For storage, pass amounts in GB and set `max` to the capacity. The header shows the total used and the free space. The legend shows each amount.
- For traffic, set `max` to the sum of visits and supply a `summary` with that total. Use `formatValue` to show each share of all visits and `item.detail` to retain the exact count. The host chooses the denominator.
- For a budget, use `item.excluded` for amounts that did not fit. The third line becomes a warning. A supplied `item.detail` replaces its default message, so include the excluded amount when localizing it.

## Selecting a category

Omit `onValueChange` for a passive list with no tab stops. For filtering, pass the active ID as `value` and start with `null` to show all categories. The host filters its detail view and keeps the full distribution in `items`. Selecting a segment or its legend button emits the ID. Selecting it again or pressing Escape inside the legend emits `null`. Tab reaches each button, and Enter or Space toggles it. Hover links labels and segments without applying a filter. Zero-width values remain accessible through the legend.

## Preview scope

Open the Session context scene to try an all-or-nothing budget. Turning off Review checklist lets Research notebook fit. The host owns the policy and the choice of which detail rows to display. The playground uses English formatting and fixed data sets. The module path and types will be finalized at delivery.
