# Timeline

Timeline presents a sequence of events in the order supplied by the surrounding application. A revision history can show the latest change first. An activity record can start with the earliest event. The list preserves that order for both sighted readers and assistive technology even if two timestamps match or a timestamp is unavailable.

## API

`Timeline` takes ordered children and an `ol` ref. `TimelineItem` requires `title` and accepts `time`, `status`, `markerLabel` and details as children. The item ref targets its `li`. `TimelineAction` accepts native button props, including `aria-pressed` and a button ref. The application owns the inspected event.

```tsx
import { Timeline, TimelineAction, TimelineItem } from '@docouno/unica';

<Timeline aria-label="Revisions">
  <TimelineItem time={<time dateTime="2026-02-13">13 Feb</time>}
    title={<TimelineAction onClick={inspect}>Revision 7</TimelineAction>}>
    Added recovery steps.
  </TimelineItem>
</Timeline>
```

## Choosing a sequence

Use Timeline for a record of events. Each entry can be inspected independently. Selecting a revision for comparison leaves the order and meaning of every other revision intact.

Use [Stepper](./stepper.md) for a process with a current stage and optional return to completed stages. A live task plan has a different owner. The executor can update several steps, block one, or retry a task. Keep that state on the tasks and expose actions only where the user can take them. Ordered lists, markers and connector geometry can be shared wherever the anatomy matches. A shared current-step index would lose simultaneous states.

## Anatomy and actions

Each event has a title and optional time and details. A known timestamp can use native `time[datetime]` with the application's formatted label. Relative labels such as “Yesterday” and events without a recorded time also fit. Put the visible outcome in the title or details, as in “Delivery failed.” A decorative dot reinforces a stated outcome. When a marker carries independent meaning, give it a localized name. Keep the primary outcome visible when colors are unavailable.

For routine events, omit `status` and `markerLabel`. Decorative neutral dots sit one border step above the connector. Named markers and explicit non-neutral statuses keep their usual [StatusDot](./status-dot.md) colors.

The axis begins at the first marker and ends at the last. A single event has a marker, and an empty sequence leaves the area free for the application's own empty state. A marker sits in a 16 px logical-start column and centers on the title's first line. An 8 px gap separates the axis from the event content, and passive events are spaced by 16 px. The one-pixel connector follows the heights of the events including multiline details and expands with disclosed details. RTL mirrors the axis and label layout. The title fills the space beside the time. Without a time it spans the content column, so an action in the title can use the full row width. Narrow layouts wrap the time and body text. The surface comes from the surrounding card, page or overlay.

For an event with one primary action, place a `TimelineAction` in the title. Put the complete passive summary inside the button. Put separate links, inputs and commands in details. A sequence with actions leaves 4 px between events and 8 px above and below each summary. The button extends 8 px beyond the text on both inline sides. Hover, press and the inset keyboard ring cover that entire target. A coarse pointer gets at least 44 px of target height. The application can communicate an independent toggle with `aria-pressed`, as in Choose versions to compare. Pressed toggles keep a uniform inset contour through hover and press. Forced colors underline the pressed label. For a one-shot action omit that attribute.

The timeline itself has no keyboard stops. Links, buttons and disclosure controls inside an event keep their own names, focus indicators and DOM order. The retry composition queues an event locally, and revision history uses the shipped disclosure to reveal a changed setting. The empty case is a pinned rendering. Sorting, date formatting, data loading and business actions belong to the application.
