# List

List renders an unordered or ordered HTML list. Use it for prose or a vertical set of records. A record can expose a main link or command alongside independent controls. Use [Listbox](listbox.md) for value selection and [Menu](menu.md) for commands in a popup.

## Prose

```tsx
import { Code, List, ListItem } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function RotationChecks() {
  return (
    <List as="ol" start={12} aria-label="Rotation checks">
      <ListItem>Run one export with the new credential.</ListItem>
      <ListItem value={18}>
        Record the results.
        <List>
          <ListItem>Include the service name and <Code>EXPORT_TOKEN</Code> expiry.</ListItem>
        </List>
      </ListItem>
    </List>
  );
}
```

The default host is `ul`. Set `as="ol"` for decimal numbering, with optional native `start`, `reversed`, and `value` on individual items. The browser owns numbering and updates it when items change. A hidden item takes no divider space. If you set `hidden="until-found"` through the DOM on a list or item, fragment reveal and the ordinal before reveal follow the browser. Unordered lists use discs at the outer level and open circles when nested. Markers hang outside the text column. Set `--list-marker-gutter` in CSS or in `style={{ '--list-marker-gutter': '12ch' }}` for wide ordinals. The minimum gutter is `2em`. With `markers={false}`, the list explicitly retains its list role. Name groups with a heading before the list and associate it through `aria-labelledby` when needed.

## Records

Start with a title. Add a description when it helps distinguish similar entries. Use media to distinguish kinds of content and omit repeated icons in a uniform list. Set `disclosure={false}` when the destination is already clear, especially alongside a trailing action. Medium-weight titles and a subtle row highlight keep the list easy to scan without a divider between every pair of items.

```tsx
import {
  Avatar, Button, Card, List, ListItem, ListItemActions, ListItemContent,
  ListItemDescription, ListItemMedia, ListItemMeta, ListItemTitle,
} from '@docouno/unica';

export function Runbooks({ currentPath, onPin }: {
  currentPath: string;
  onPin: () => void;
}) {
  return (
    <Card>
      <List aria-label="Runbooks" markers={false} size="m" dividers reserveLeading>
        <ListItem>
          <ListItemContent
            as="a"
            href="/runbooks/replication"
            aria-current={currentPath === '/runbooks/replication' ? 'page' : undefined}
            disclosure={false}
          >
            <ListItemMedia><Avatar size="s" alt="" fallback="RB" /></ListItemMedia>
            <ListItemTitle>Replication runbook</ListItemTitle>
            <ListItemDescription>Last revised yesterday</ListItemDescription>
            <ListItemMeta>14 revisions</ListItemMeta>
          </ListItemContent>
          <ListItemActions>
            <Button size="s" variant="ghost" tone="neutral" onClick={onPin}>Pin</Button>
          </ListItemActions>
        </ListItem>
      </List>
    </Card>
  );
}
```

Place one `ListItemContent` first and at most one `ListItemActions` after it. Use one of each media, title, description, and meta slot, directly in Content or in an array or fragment of its children. The same applies inside the anchor supplied to `asChild`. Put inline formatting and custom text components inside these slots. Static Content renders a `div` and can also contain flow content such as [Progress](progress.md) below the description. Inside an interactive Content use non-interactive phrasing content: place passive trailing metadata (timestamps, counts, or status badges) in `ListItemMeta` so it aligns cleanly before the fixed far-right disclosure caret, and place independent controls or menus in `ListItemActions`.

| Part | Host and props |
| --- | --- |
| `List` | `ul` by default, or `ol` with `as="ol"`. `size?: 's' \| 'm' \| 'l'`, `markers=true`, `dividers=false`, `reserveLeading=false`, corresponding native attributes, and the marker gutter style hook. Ordered lists use a decimal marker. |
| `ListItem` | Native `li`, including `value`, `hidden`, and other global attributes. |
| `ListItemContent` | Static `div`, `as="button"` with `onClick`, `as="a"` with `href`, or `asChild` with one anchor or router link. Commands and links accept `disabled` and `disclosure` (default `true` on links, `false` on commands; set `disclosure={false}` on links paired with explicit trailing controls in `ListItemActions`). |
| `ListItemMedia` | `span` for a leading icon, avatar, or spinner. Give meaningful media its own alternative text and hide decorative icons from assistive technology. |
| `ListItemTitle` | `span` for the main label. |
| `ListItemDescription` | `span` for supporting text. |
| `ListItemMeta` | `span` for passive trailing facts (timestamps, counts, or status badges) inside `ListItemContent`, right-aligned with tabular numerals before the disclosure caret. |
| `ListItemActions` | `div` for independent trailing controls or menus following `ListItemContent`. Each control owns its state, form participation, and Tab stop. |

Each part accepts a React 19 `ref` for its host element. The package exports `ListProps`, `ListSize`, and the corresponding `*Props` types for all other parts.

## Commands and router links

```tsx
import { Card, List, ListItem, ListItemContent, ListItemTitle } from '@docouno/unica';
import { Link as RouterLink } from 'react-router';

export function RecordActions({ onVerify }: { onVerify: () => void }) {
  return (
    <Card>
      <List markers={false}>
        <ListItem>
          <ListItemContent as="button" onClick={onVerify}>
            <ListItemTitle>Verify connection</ListItemTitle>
          </ListItemContent>
        </ListItem>
        <ListItem>
          <ListItemContent asChild>
            <RouterLink to="/history">
              <ListItemTitle>Rotation history</ListItemTitle>
            </RouterLink>
          </ListItemContent>
        </ListItem>
      </List>
    </Card>
  );
}
```

Commands always use `type="button"`. Enter, Space, and pointer activation follow the browser. A command in a disabled fieldset follows native disabled behavior. Forms containing a list submit and reset through their own controls and submitters.

For a router link, supply the destination on the child and forward props, children, and the ref to one real anchor with an `href`. The child's event handler runs first and may prevent the outer handler. A router adapter should preserve modified clicks, middle clicks, downloads, and links targeting other contexts. When the resolved `target` prop is `_blank`, List adds `noopener noreferrer` to `rel` and removes `opener`. A router component that chooses its target internally is responsible for a safe `rel` on its anchor. A disabled link renders as an inert anchor with a link role and `aria-disabled`. Its router child unmounts and the visible content stays readable. Disabled commands use native `disabled`. Use a description to explain unavailability when the reason matters.

Tab and Shift+Tab follow document order through the main action and then its siblings. Arrow keys retain their native behavior. Title supplies the default accessible name, and Description and Meta supplement `aria-describedby`. Explicit `aria-labelledby` or `aria-label` can set another name. When an action has a Description or Meta, also provide a Title or an explicit name. The application updates `aria-current` on links to reflect the active destination. A current link shows a subtle neutral row plate, primary rule, and chevron. Unavailable links suppress these indicators.

## Layout and feedback

The containing card, section, or overlay supplies material and outer padding. When size is omitted, prose and row labels inherit typography and the rows use M geometry.

| Size | Main label | Description | Leading column | Main action minimum |
| --- | --- | --- | --- | --- |
| S | Small control | Caption L | 24px | 30px |
| M | Body S | Caption L | 32px | 40px |
| L | Body M | Body S | 40px | 48px |

Interactive rows and their sibling static records use symmetric inline padding within the list bounds without negative-margin bleed, so a `<List dividers>` aligns cleanly on both sides inside `Card` and `CardBody` across all card and list sizes. Use `reserveLeading` to align titles across records with and without media. Dividers appear between visible direct items and mute smoothly above and below hovered, focused, pressed, or current interactive rows so rounded row plates never clash with horizontal rules. Trailing controls in `ListItemActions` wrap as a group to inline end when there is too little space beside the main area. Long identifiers wrap without a line limit.

Hover, press, and current states fill the full row width across both `ListItemContent` and sibling `ListItemActions` without nesting interactive elements. Moving from an enabled main action to a sibling control keeps the row highlighted. Each control still owns its activation and focus. Keyboard focus draws a 2px inner contour on the main action. The main target is at least 44px tall and wide on coarse pointers. Logical spacing and the chevron mirror in RTL. Reduced motion removes background and divider transitions. Forced colors retain structural dividers and use system inks for links, unavailability, focus, and current location.

## Framed records

Use `<List framed>` with `ListRecord` for related records with independent controls. The frame supplies its own markers and separators, so ordinary marker and divider settings are ignored. Each record takes a `label` plus optional `media`, `supporting`, `signal`, `meta`, `selection` and `actions` slots. A link can use `href` and `current`. Keep interactive children outside that link. Put a named Checkbox in `selection` for native selection and form reset. Use [DisclosureList](./disclosure-list.md) to mix these records with expandable rows.

## Large sets of records

Use `VirtualList` for a bounded, unordered list of independent records. Pass an immutable array, a stable nonempty key for each record and the contents of a row. The component owns the list items, the scroll viewport and measurement. The ref, class and style address the viewport. The accessible name addresses the list. Set a height for your layout or use the default of 384px capped at 60vh.

```tsx
import { ListItemContent, ListItemTitle, VirtualList } from '@docouno/unica';
import { useListDrag, type ListMove } from '@docouno/unica/dnd';

type Record = { id: string; label: string };

export function Queue({ records, reorder }: {
  records: readonly Record[];
  reorder: (move: ListMove) => void;
}) {
  const drag = useListDrag({ items: records, onMove: reorder });
  return (
    <VirtualList
      aria-label="Queue"
      items={records}
      getKey={record => record.id}
      drag={drag}
      renderItem={record => (
        <ListItemContent><ListItemTitle>{record.label}</ListItemTitle></ListItemContent>
      )}
    />
  );
}
```

Omit `drag` for a regular windowed list. `estimateSize` defaults to 48 CSS pixels. Rows can wrap, load images or grow. `fixed` uses that exact height without measuring. Use it only when all content fits at every supported text scale. `overscan` defaults to four extra rows at each end. During a move, VirtualList also keeps the source, keyboard destination and neighbours within reach of the moving row mounted, even with zero overscan. `size`, `dividers` and `reserveLeading` follow List.

The list keeps its first and last Tab stops, the focused record and its accessible neighbors mounted. By default every record is assumed to contain a Tab stop. For a mix of static, disabled and interactive records pass `isTabbable(item)` describing the stops in your content. The built-in drag handle is counted separately. Positions and set sizes reflect the whole list. Use ordinary List for native numbering, full-document search, uncontrolled editors or fields that must stay in FormData while offscreen. See [Virtualization](../concepts/virtualization.md) for custom surfaces.

## Reordering

Use one `useListDrag` per group. Provide `items` in display order with `id`, `label` and optional `disabled`. A disabled record stays in place during pickup and still defines the gaps on either side. A move proposes `{ id, beforeId }` after excluding the original item. A null anchor appends. Use `canMove` to veto an insertion and `disabled` to suspend the adapter. The application validates and persists the request, updates the order by key and announces the outcome.

Pass the adapter's callback ref to List or [DisclosureList](disclosure-list.md). Set `dragId` to the item ID on each reorderable ListRecord or CollapsibleRow. Drag the main header or hold it on touch. A click still opens the link or toggles the disclosure. Actions, selection and expanded contents remain independent. Control + Space starts a keyboard move from the header. Each nested group has its own adapter. Keep the React key on the whole record, including its details, to preserve open panels and drafts.

For a separate move control put `<DragHandle {...drag.getHandleProps(record.id)} />` in the actions instead. Drag the grip, hold it on touch, or click it and then click the upper or lower half of a record. In VirtualList, drag a passive ListItemContent directly. Its move button only appears with focus or keyboard pickup. On touch screens with no hover, tap the passive body to pick it up and tap the destination to place it. Interactive records retain a separate grip so their links and commands keep their own activation.

A pointer lifts the original row at the contact point, preserving its size, actions and open details. Neighbours move aside to show a dashed space for the record. As on a [manual board](board.md), the top edge of the moving record crosses the midpoint of the neighbour above to move up. The bottom edge crosses the midpoint of the neighbour below to move down. The grab point keeps the record under the pointer. The library computes the insertion position for mouse, pen and touch. The two sides of a gap refer to the same position. Until confirmation the underlying order and form controls stay intact. On a grip, Space or Enter picks up the record. Up and Down change its position. Enter or Space requests the move. Escape cancels and Tab leaves. A stationary hold, a cancelled gesture and returning to the same position produce no request.
