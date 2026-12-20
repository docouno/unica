# Board design study

Use Board when readers compare groups or move records between them. Use Table when the main task is comparing values down a field. In **Release Readiness**, switch views after a move to see the same records in both. **Architecture Notes** embeds the board in an article.

The examples use local data. Reset a live study or reload to restore its records. Names and callbacks below describe the prototype. The library API is still open.

## Anatomy

| Part        | Required                           | Optional content                                                                                       |
| ----------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Board       | Accessible name and ordered groups | A move menu, optionally paired with dragging. Read-only boards can omit both.                          |
| BoardColumn | Stable identity and title          | A status dot or a custom marker, cards and a short empty message. The count follows the visible cards. |
| BoardCard   | Wrapping title                     | Context above, an independent action at the top trailing corner and a wrapping footer.                 |

In **Group by team**, an avatar replaces the status dot and the unassigned group has no marker. Keep a group's shared information in its heading. A card may contain only a title. Use context to distinguish similar titles and the footer for details that help choose a record. The consumer supplies labels, dates, people and checklist progress.

The application owns the toolbar. Folio renders the Board and Table tabs, total note count and Fields menu outside Board. A different application can replace that entire row or leave it out. Each column still counts its own visible cards.

The prototype accepts React content in `title`, `context`, `actions` and `footer`. Compose a footer from badges or pass your own label component. The product chooses the meaning of each label, and the theme supplies the badge colors. See **Group by team** for the complete example.

```jsx
<BoardCard
  title="Keep the cart after sign-in"
  footer={
    <>
      <Badge size="s" status="info">
        Checkout
      </Badge>
      <Badge size="s" status="warning">
        Needs estimate
      </Badge>
    </>
  }
/>
```

The card may be passive, movable or openable. A passive card has no hover highlight or tab stop. In **Open without editing**, the title opens a drawer and closing it returns focus to the title. In the Folio scenes the same title action coexists with a separate move menu. The rest of the card extends the title hit area. Keep context and footer passive. An action reserves its full hit area even when hidden. If the menu is the only command it stays visible. With an openable title, a fine pointer reveals it on hover, focus within the card or while expanded. Touch keeps it visible.

## Reading and navigation

- Columns share the height of the tallest stack and the document owns vertical scrolling. Equal tracks start at 220px with a 12px gap. When all columns fit, headings stay at the top during scrolling. In a horizontally scrolling strip they move with the content.
- At a container width of 500px or less, multiple columns use 88% of the width up to 310px. A sliver of the next column invites scrolling. Start at the first occupied group, or the first group when all are empty.
- When columns overflow, leave 8px between the columns and the native horizontal scrollbar. Scroll freely with a trackpad, scrollbar or swipe. Tab focuses the named strip for arrow-key scrolling. In RTL the first column starts on the right. When all columns fit, omit both the gap and the strip tab stop.
- Headings start at 42px and grow together for long labels. Reserve room for the marker and count. The stack has 7px side and bottom insets, 4px above the first card for its focus ring and 6px between cards. Cards use 10px vertical and 11px horizontal padding with 8px between occupied rows. Missing rows leave no gap.
- Soft and Frost use concentric 16px and 8px corners at default geometry. Pixel keeps square corners. Cards inherit surface, edge and shadow from the theme, including overlay context. Keyboard focus outlines the openable card or the individual menu button. Hover and target edges change over 100ms. Reduced motion removes transitions, and forced colors retain the target outline and dashed slot.

## Moving a card

Try the same tasks in **Move to an empty column** and **Choose a position**. The whole column accepts a move, including the heading and space below a short stack. In the gutter the nearer column wins.

- **Sorted** changes the group. The source dims and a quiet outline marks the destination column. The consumer decides placement. These examples show the latest change first. The current group is unavailable in the menu.
- **Manual** opens a dashed gap the height of the source. Pick a position before a neighbour or at the end, including within the same column. The menu offers the top, intermediate positions and bottom, skipping the second step for an empty group. The current position is disabled.
- **Approval required** shows a consumer restriction. A lock marks Done. Hovering there with a lifted task shows the reason beside the copy without offering a slot. The disabled menu choice gives the same reason. Releasing there leaves the task in place.

Keep the default arrow over movable card surfaces. The lifted copy and destination indicate a drag. Move a mouse or pen about 5px to lift from the card surface. The menu button never starts a drag. The copy keeps the original size and grip point. Hold near a side to reveal more groups. In manual order, pausing near a vertical edge also scrolls the page. If the slot is above the viewport, a hint identifies the group and position. Escape, Tab, pointer cancellation, release outside the board and return to the original place leave the records unchanged.

With a keyboard or touch, use the menu to reach the same destinations without holding a pointer. Touch scrolling stays native. Escape backs out of the menu. A successful menu move reveals the card and focuses its action. A pointer drop keeps the reading position. Both announce the result once. Try **Reorder by menu** with dragging off.

## Handoff

The Playground event log reports a card ID and destination ID. Manual placement also reports the next card's stable ID after excluding the source, or a null anchor to append. A sorted move omits the anchor. The application owns group rules, order, persistence and the final result. On rejection keep the accepted order, clear the preview and explain the refusal once. If a keyboard move filters the card out, focus the visible group heading, then a neighbour or the board if the group disappeared.

The examples accept local changes immediately. They do not simulate server failures. The shared drag engine, direct keyboard pickup, finger dragging, virtualization and persistent ranks are outside this preview. A board can be read and operated by menu independently of the drag engine.
