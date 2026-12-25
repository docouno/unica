# Board

Use a board to compare groups of records or move a record between groups. Use [Table](table.md) to compare values down a field. View tabs, totals, field visibility and persistence belong to the application.

```tsx
import '@docouno/unica/styles.css';
import { Badge, Board, BoardCard, BoardColumn } from '@docouno/unica';

export function TeamQueue() {
  return (
    <Board aria-label="Requests by team">
      <BoardColumn columnId="web" title="Web" status="info">
        <BoardCard
          title="Keep the cart after sign-in"
          footer={
            <>
              <Badge size="s" status="info">Checkout</Badge>
              <Badge size="s" status="warning">Needs estimate</Badge>
            </>
          }
        />
        <BoardCard title="Update delivery estimates" />
      </BoardColumn>
      <BoardColumn columnId="unassigned" title="Unassigned" empty="All requests have an owner" />
    </Board>
  );
}
```

## Composition

Pass columns as direct children of Board. Pass the visible cards as direct children of each column. Arrays, fragments and conditional children are supported. Filter records before rendering to keep the count and insertion positions accurate. Give mapped elements stable React keys.

| Part | Props | Contract |
| --- | --- | --- |
| Board | `aria-label` or `aria-labelledby` | Required name for the group. Native div attributes and ref go to the horizontal scroll owner. |
| BoardColumn | `columnId: string`, `title: string` | Required stable group ID and visible heading. The section ref points to the named group. |
| BoardColumn | `headingLevel?: 1 … 6`, `empty?: ReactNode` | Default heading level 3. Empty groups keep their title and count. |
| BoardColumn | `status?: StatusDotStatus` or `marker?: ReactNode` | Use a status dot, a custom marker such as an avatar, or neither. Convey important distinctions in text. |
| BoardColumn | `dropDisabledReason?: string` | A nonempty reason blocks incoming drops. Show the restriction in the marker. |
| BoardCard | `title: ReactNode`, `cardId?: string` | Required title. Supply an ID to opt a card into movement. The ref points to the article. |
| BoardCard | `context?`, `footer?`, `actions?` | React content above, below and at the trailing edge of the first row. Missing rows leave no gap. |
| BoardCard | `onOpen?: MouseEventHandler<HTMLButtonElement>` | Turns the title into a button with a hit area extending over the card, excluding the actions. |

Keep context and footer passive. Use a short label, owner, date, progress or any combination that helps distinguish records. Badge colors follow the theme. A custom label can use a product palette. Use phrasing content in the title. Keep a linked title separate from `onOpen`. On movable cards the link covers its own text so the rest of the surface can start a drag. For extra actions, put an independently named [Menu](menu.md) trigger in `actions`. A sole action stays visible. With an openable title, a fine pointer reveals actions on hover, focus within the card or while expanded. Actions stay visible on touch devices, including those with a mouse attached.

Without the movement adapter a passive card has no additional tab stop. In this mode with `onOpen`, Enter and Space activate the native button. The button uses `type="button"` and respects disabled fieldsets. Board contributes no form values and resetting a form leaves application data unchanged. Give custom action buttons an explicit type.

## Scrolling and focus

The outer page owns vertical scrolling. Columns share the height of the tallest stack. At widths up to 500px a row of multiple columns starts on the first occupied group and leaves a glimpse of the next. Wider containers divide space evenly with a 220px minimum. When all columns fit, headings stay at the top as the page scrolls.

When columns overflow, scroll freely with a trackpad, scrollbar or swipe. Tab focuses the named strip for arrow-key scrolling. In RTL the first group starts on the right. The strip reserves 8px above the scrollbar only while overflowing.

## Optional movement

The main entry supports reading, opening and application commands independently of dragging. Import `useBoardDrag` from the separate `@docouno/unica/dnd` entry for pointer and keyboard movement. Pass the returned callback ref to one Board. The hook requests a change. The application owns the records and decides when to render an accepted result.

```tsx
import { Board, BoardCard, BoardColumn } from '@docouno/unica';
import { useBoardDrag, type BoardMove } from '@docouno/unica/dnd';

type Task = { id: string; title: string; group: string };

export function TaskQueue({ tasks, onMove }: {
  tasks: readonly Task[];
  onMove: (move: BoardMove) => void;
}) {
  const ref = useBoardDrag({ order: 'manual', onMove });
  return (
    <Board ref={ref} aria-label="Task queue">
      {['Ready', 'Active'].map(group => (
        <BoardColumn key={group} columnId={group} title={group} empty="No tasks">
          {tasks.filter(task => task.group === group).map(task => (
            <BoardCard key={task.id} cardId={task.id} title={task.title} />
          ))}
        </BoardColumn>
      ))}
    </Board>
  );
}
```

| BoardDragOptions | Behavior |
| --- | --- |
| `order?: 'sorted' \| 'manual'` | Sorted by default. Sorted highlights a group. Manual shows a gap the height of the source. |
| `disabled?: boolean` | Disable movement and cancel an active gesture. Configure opening and menu commands independently. |
| `onMove: (move: BoardMove) => void` | Called once for a valid change. Validate permissions and membership again before saving. |

Use unique nonempty column IDs and unique card IDs across the board. Sorted moves send `{ cardId, columnId }` and let the application sort the result. Unkeyed cards in sorted groups remain static. Manual moves also send `beforeId`, the ID of the next card after excluding the source, or `null` to append. Reordering within a group is supported. Every card in manual mode needs an ID, including possible neighbours. Missing or ambiguous keys prevent an unsafe insertion.

With a mouse or pen, move about 5px from a card surface to lift it. The pointer remains an arrow and stays at the original grab point. The copy keeps the card's text, labels and layout. Its actions are hidden. Hold near a side to reveal more groups. In manual mode pausing at a vertical edge also scrolls the surrounding page.

The pointer chooses the column, including the space below its last card. In manual mode the moving card's edges control the gap. Drag up until the top edge crosses the middle of the card above, or down until the bottom edge crosses the middle of the card below. This works from any grab point. When entering another column, the top edge sets the initial position. If the gap makes the board taller, that space stays available until the gesture ends. Point at the heading to move to the start.

A blocked target shows its reason beside the copy. Escape, Tab, pointer cancellation, an invalidated collection, releasing outside and returning to the same position leave the data unchanged. A successful pointer drop preserves the reading position.

### Equivalent commands

On a touch screen, a tap opens an interactive card. Swipe immediately to scroll. Hold for 380 ms to lift the card slightly above your finger, slide to the target and release. A stationary hold or a second contact cancels without opening or moving the card.

Focus a movable card or its title and press Space. Enter on an idle title still opens the record. Use Left and Right to change columns in visual order. In manual order, Up and Down change the insertion position. Press Enter or Space to submit, Escape to cancel or Tab to leave. The adapter announces pickup, the target and cancellation. It follows the card by key after a keyboard move while focus remains with it.

The application owns the accepted order and announces success or failure once. If filtering removes the card, choose a meaningful focus fallback such as the destination heading. For people who cannot drag, provide equivalent single-pointer editing of the group and, for manual order, the position. Keyboard movement alone does not meet that requirement. Board does not create a menu or duplicate the cards in a selector.
