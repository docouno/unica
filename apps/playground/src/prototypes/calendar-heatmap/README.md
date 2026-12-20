# CalendarHeatmap

Scan a period and inspect an exact day. Color encodes intensity. A thin outline identifies the selected date. The focus ring follows keyboard navigation.

## Reading the grid

Weeks run along the horizontal axis with Monday at the top. Each cell represents a calendar day. The scale stays fixed across sample durations so a single spike cannot erase the rest of the pattern. A day with zero changes keeps a quiet neutral tile and remains selectable. Positions outside the period stay blank.

## Moving and filtering

Tab enters the grid once. Up and Down move by one calendar day, Left and Right by one week in reading direction. Home and End reach the first and last dates. Focus and hover reveal the exact date and count. Enter, Space or a tap changes the selected date. Repeat to clear it. Escape dismisses the hint. The activity scene shows a rolling year and the corresponding timeline.

## Narrow screens

The available width determines how many whole weeks fit side by side. The year wraps into consecutive bands when a single row would make the dates too small. Each band repeats the month and weekday labels. Short edge fragments may omit a month label to avoid collisions. The dates, selection and keyboard focus survive resizing. The host can pair the dense overview with previous and next day controls for precise touch adjustments.

## Preview scope

The study uses consecutive UTC calendar dates, a Monday start, English labels and fixed example thresholds. The host can supply localized day descriptions, weekday and month labels, a summary and three intensity thresholds. The example activity and timeline share the same counts. There is no live data retrieval. The host chooses the period and handles filtering.
