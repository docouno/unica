# CalendarHeatmap

Scan a period and inspect an exact day. Color encodes intensity. A thin outline identifies the selected date. When keyboard focus reaches that date, a center mark preserves the selection inside the focus ring.

## Usage

Load the two stylesheets once, in this order. In a React Server Components app, import the component in a client module.

```tsx
import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { CalendarHeatmap } from '@docouno/unica/viz';

const days = [
  { date: '2024-02-28', count: 0 },
  { date: '2024-02-29', count: 4 },
  { date: '2024-03-01', count: 1 },
];

export function Activity() {
  return <CalendarHeatmap label="Daily changes" days={days} defaultValue="2024-02-29" />;
}
```

`CalendarHeatmapProps` requires a grid `label` and `days`. Each `CalendarHeatmapDay` has a civil date in `YYYY-MM-DD` format (years 0001–9999) and a nonnegative safe integer `count`. Supply consecutive dates in ascending order. Invalid dates, gaps, duplicates or invalid counts throw. The grid and default month and day labels use the Gregorian calendar in UTC. An empty array shows `emptyMessage` (default “No activity data”).

`thresholds` sets the inclusive lower bounds of the top three levels. Supply three strictly increasing safe integers starting at 2 or above. The default is `[2, 4, 7]`. Put a selected reading or total in `summary` alongside the scale.

Control the selection with `value` and `onValueChange(date)` or initialize local state with `defaultValue`. Use a date string or `null` for no selection. A selection outside the period has no visible mark. The `ref` targets the outer div. The grid respects disabled fieldsets, contributes no form data and keeps its selection across form resets.

`locale` overrides the provider locale for default dates and counts (fallback `en-US`). For localized or domain-specific copy, give each day a full `description` including the date and count. It supplies both the button name and the hint. Provide seven short `weekdays` starting with Monday and a `formatMonth(date)` callback for short month labels. The default copy describes changes in English.

## Reading the grid

Weeks run along the horizontal axis with Monday at the top. Each cell represents one calendar day. A measured zero keeps a quiet neutral tile and remains selectable. Positions outside the period stay blank. Without a series, show a short message and omit the grid.

Keep the five levels fixed across comparable periods. The activity examples use 0, 1, 2–3, 4–6 and 7 or more changes. A single import spike leaves the rest of the scale intact. The deployments example pairs its own day descriptions with thresholds of 2, 3 and 4. In forced colors, borders and a solid fill distinguish the levels.

## Moving and filtering

Tab enters the grid once at the selected day, the last inspected day or the latest date, in that order. Up and Down move by one calendar day, Left and Right by one week in reading direction. Stop at period boundaries. Home and End reach the first and last dates. Focus and hover reveal the exact date and count. Escape dismisses the hint. Enter, Space or a tap changes the selected date. Repeat to clear it. Intensity and selection update immediately.

## Layout and touch

Reserve 32px for short weekday labels. Short periods stop growing at a 22px day pitch. When a single row would leave less than 10px per day, distribute whole weeks across consecutive bands. Repeat the month and weekday guides. The dates, selection and keyboard focus survive resizing.

Before the first measurement, the grid shows a single month guide. Once mounted, it anchors each name to its first week in the band. It measures the labels and can shift a long name toward the weekday gutter while it still covers that week. It omits labels that would collide. Use short names to keep more months visible.

The grid is a dense overview. Keep the selected date and value visible outside the tooltip. The Workspace activity scene pairs a rolling year with a timeline and larger Previous day and Next day buttons for precise touch adjustments after a tap. Clear date restores the recent feed.
