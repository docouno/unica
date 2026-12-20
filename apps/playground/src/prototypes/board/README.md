# Board design study

Try **Release Readiness** as a workspace and **Architecture Notes** inside an article. Both use local data. The live **Choose a position** example demonstrates manual order. Reload a scene or reset an example to restore its records.

## What belongs on a card

Start with the title. Add information only if it helps a reader choose a record without opening it.

| BoardCard content  | Position            | Example consumer choice                            |
| ------------------ | ------------------- | -------------------------------------------------- |
| `title` (required) | Main text, wraps    | Note title                                         |
| `context`          | Above the title     | Short area label that distinguishes similar titles |
| `actions`          | Top trailing corner | One menu, independent of opening the title         |
| `footer`           | Below the title     | Review date, owner or an optional path             |

Omitted regions take no space. Keep the column's status in its heading. Avoid repeating a folder shared by the whole view on every card. The consumer supplies content, field visibility and menu commands. The board has no vocabulary for paths, dates, people or priority. `onOpen` makes the title a button. A read-only view can still open records.

## Moving a card

`Board` lays out ordered columns and owns horizontal navigation. `BoardColumn` labels each group and renders its count and empty state. All columns share the document's vertical scroll and accept drops across their full height. Try the gap between groups and the space below the only card in a short group.

- **Sorted** (default). The whole destination group is the target. `onMove(cardId, columnId)` leaves placement to the consumer's sort. In the notes example a status change makes the note the latest edit. Dropping back into the same group does nothing.
- **Manual**. A full-size gap marks the result between neighbours, including within one group. `onMove(cardId, columnId, beforeId)` names the following card by stable ID. A null anchor appends, including to an empty group. Returning to the original position does nothing. The consumer keeps and applies the order.

Lift with a mouse or pen. The preview keeps the source size and grip point. Escape or release outside the board to cancel. Compare the preview with the result after moving a tall card into a group of short ones. Check the first and last positions, an empty group and the region below the fold.

The card menu gives keyboard and touch users the same outcomes. In manual order choose a group and then a position. Empty destinations need no second choice. Touch scrolling stays native. In **Architecture Notes**, scroll sideways with a trackpad or swipe, or focus the strip and use the arrow keys. The article keeps its single vertical scroll. A standalone workspace can opt into a column picker and step buttons by supplying `navigation` when space is limited.

This is a prototype. The shared drag engine, virtualization, durable ranking, conflict handling and the published package API are separate design decisions.
