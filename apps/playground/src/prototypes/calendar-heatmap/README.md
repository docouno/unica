# CalendarHeatmap

Scan a period and inspect an exact day. Color encodes intensity. A thin outline identifies the selected date. When keyboard focus reaches that date, a center mark preserves the selection inside the focus ring.

## Reading the grid

Weeks run along the horizontal axis with Monday at the top. Each cell represents one calendar day. A measured zero keeps a quiet neutral tile and remains selectable. Positions outside the period stay blank. Without a series, show a short message and omit the grid.

Keep the five levels fixed across comparable periods. The activity examples use 0, 1, 2–3, 4–6 and 7 or more changes. A single import spike leaves the rest of the scale intact. The deployments example pairs its own day descriptions with thresholds of 2, 3 and 4. In forced colors, borders and a solid fill distinguish the levels.

## Moving and filtering

Tab enters the grid once at the selected day, the last inspected day or the latest date, in that order. Up and Down move by one calendar day, Left and Right by one week in reading direction. Stop at period boundaries. Home and End reach the first and last dates. Focus and hover reveal the exact date and count. Escape dismisses the hint. Enter, Space or a tap changes the selected date. Repeat to clear it. Intensity and selection update immediately.

## Layout and touch

Reserve 32px for short weekday labels. Short periods stop growing at a 22px day pitch. When a single row would leave less than 10px per day, distribute whole weeks across consecutive bands. Repeat the month and weekday guides. Align trailing month labels to the band edge when needed and omit short fragments if labels would collide. The dates, selection and keyboard focus survive resizing.

The grid is a dense overview. Keep the selected date and value visible outside the tooltip. The Workspace activity scene pairs a rolling year with a timeline and larger Previous day and Next day buttons for precise touch adjustments after a tap. Clear date restores the recent feed.

## Preview scope

The examples use consecutive UTC dates, a Monday start and English labels. The host chooses the period, provides localized descriptions and short axis labels, and owns filtering. Calendar navigation outside the period and data retrieval belong to the host. The public interface and assistive technology verification remain open for delivery.
