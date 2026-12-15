# CalendarHeatmap

Scan a period and inspect an exact day. Color encodes intensity. A center mark identifies the selected date. An outer ring follows keyboard focus.

## Reading the grid

Weeks run along the horizontal axis with Monday at the top. Each cell represents a calendar day. The scale stays fixed across all three periods so a single spike cannot erase the rest of the pattern. A small dot marks a day with zero changes. It remains selectable. Positions outside the period stay blank.

## Moving and filtering

Tab enters the grid once. Up and Down move by one calendar day, Left and Right by one week in reading direction. Home and End reach the first and last dates. Focus and hover reveal the exact date and count. Enter, Space or a tap changes the selected date. Repeat to clear it. Escape dismisses the hint. The activity scene shows the resulting timeline.

## Narrow screens

The day labels remain visible. Touch targets grow from 28px on compact phones to 44px when space permits. With a fine pointer the day height ranges from 11 to 20px. Shorter periods widen the columns while keeping the grid compact. At minimum cell size the weeks scroll horizontally. A newly opened period starts at the latest week. Resizing preserves the relative reading position.

## Preview scope

The study uses consecutive UTC calendar dates, a Monday start, English labels and fixed example thresholds. The host can supply localized day descriptions, weekday and month labels, a summary and three intensity thresholds. The example activity and timeline share the same counts. There is no live data retrieval. The host chooses the period and handles filtering.
