# CalendarHeatmap

Scan a period and inspect an exact day. Color encodes intensity. A center mark identifies the selected date. An outer ring follows keyboard focus.

## Reading the grid

Weeks run along the horizontal axis with Monday at the top. Each cell represents a calendar day. The scale stays fixed across all three periods so a single spike cannot erase the rest of the pattern. A dash marks a day with zero changes. It remains selectable. Positions outside the period stay blank.

## Moving and filtering

Tab enters the grid once. Up and Down move by one calendar day, Left and Right by one week in reading direction. Home and End reach the first and last dates. Focus and hover reveal the exact date and count. Enter, Space or a tap changes the selected date. Repeat to clear it. Escape dismisses the hint. The activity scene shows the resulting timeline.

## Narrow screens

The day labels remain visible. Touch-primary devices use 44px day buttons. Fine pointers use 11 to 24px cells. At minimum cell size the weeks scroll horizontally. A newly opened period starts at the latest week. Resizing preserves the relative reading position.

## Preview scope

The study uses consecutive UTC calendar dates, a Monday start, English labels and fixed example thresholds. Its generated activity and timeline share the same counts. There is no live data retrieval. The host chooses the period and handles filtering.
