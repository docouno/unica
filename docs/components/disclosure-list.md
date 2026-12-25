# DisclosureList & CollapsibleRow

Use a framed record list for related facts, work items, or verification checks. A row can show its facts immediately or reveal details in place. The frame uses the material of its host surface and shares its geometry with the ordinary [List](./list.md) frame.

## API

`DisclosureList` uses the [framed list](./list.md) with `ul` or `as="ol"`. `branches` connects direct nested records and `alignActions` reserves a trailing column. The list ref targets the list element. `CollapsibleRow` and `ListRecord` forward refs to native list items and share `label`, `media`, `supporting`, `signal`, `meta`, `selection` and `actions`. A row's `children` supply the retained panel. Use `defaultOpen` for an initial state or `open` and `onOpenChange` for controlled state. `disabled` affects only the disclosure.

```tsx
import { Checkbox, CollapsibleRow, DisclosureList, ListRecord } from '@docouno/unica';

<DisclosureList aria-label="Checks">
  <CollapsibleRow label="Archive" selection={<Checkbox name="review" aria-label="Select archive" />}>
    A verified copy is available.
  </CollapsibleRow>
  <ListRecord label="Retention" meta="30 days" />
</DisclosureList>
```

## Anatomy

The frame owns one outline and the hairlines between visible groups. A row can have a leading checkbox, an identifying icon or status, a name, a short outcome, comparable metadata, supporting text and independent actions. A static item shares the same reading order. Give it a link when the whole item navigates. Keep a static fact quiet when there is nothing to open.

The name, passive outcome and metadata share the disclosure button. The name labels the button, and the remaining facts and supporting text describe it. Use phrasing content inside the summary. Place a supporting link beside the trigger in the DOM. A precise pointer over the link raises its contrast and removes the underline. Preserve the underline for keyboard focus and forced colors. The rest of the description belongs to the disclosure target. On touch the link occupies a separate strip with a minimum 44 px target. Put independent commands in the actions slot.

A single hover fill covers the entire header of an expandable or linked record, including the space around its actions. It stays in place over a supporting link, a trailing action and an open sibling menu. Each action keeps its own target and feedback. Entering a child row leaves the parent fill. The press and keyboard ring belong to the relevant control. Selection adds an accent plate across the record. A checked box, the expanded caret and the current link each convey a different state. A disabled trigger leaves the adjacent controls available.

## Geometry

Inset the separators between parent rows by 16 px on both sides. Leave 4 px inside the frame around each header. Include the 1 px frame border when [deriving the inner radius](../concepts/geometry-and-layout.md). For a 10 px frame the header radius is 5 px. The compact action uses the 4 px minimum radius after subtracting its own inset. Pixel keeps all three radii at zero. A flat list can wrap several actions together. For a group with one compact command per parent, reserve one shared column at that level. Center a small icon button in the first 40 px square, or a 44 px touch target in 52 px. A long label wraps below its own first line. Align supporting text and a wrapped outcome with the name after the caret and optional status icon. Descendants and their content share the end of the parent trigger. Groups without this column retain the available width.

A nested `DisclosureList` shares the frame and can receive branch guides when it is the only direct child in the expanded panel. A list beside a field or another content block keeps its own frame. Wrap free text in a paragraph when mixing it with a list. Indent each level by the leading inset, caret and gap combined, normally 36 px or 28 px below 30 rem. Keep nested labels and terminal content on the same axis. The vertical guide uses the frame border color and starts just below the caret. The guide stays fixed during hover, press and menu interactions. Only the section inside the header fades into its fill, following the same timing in both directions. The segment below stays visible. Each visible child gets a short curved branch ending before its highlight. Stop the vertical guide at the last child's first line, even when that row opens. These are independent disclosures. Use [TreeView](tree-view.md) for hierarchical navigation with arrow keys. With branch guides, leave 12 px below a nested group and 16 px below ordinary details. Nested groups with aligned actions share the parent action column. Guides are decorative. Keep native lists, independent buttons and ordinary Tab order.

Below 34 rem the name in a grouped summary gets its own line. The outcome and metadata can wrap independently below it. A flat list with just one short fact can keep it beside the name. Mirror logical positions in RTL. Use theme radii in Soft, Frost and Pixel. Preserve the frame, focus, selection and disclosure in system colors. Height and caret motion follow the shipped disclosure recipe and respond to reduced motion.

## Interaction

Enter or Space toggles a focused disclosure. Each row has its own expansion state, and any number of rows can remain open. A consumer may commit or decline a proposed expansion, or set it directly. Keep each row keyed to its record so reordering preserves its details and draft. A row checkbox owns selection independently of expansion. A checkbox in the panel belongs to its own form field. Clicking or activating a sibling action runs that command once.

Tab follows document order through the checkbox, trigger, supporting link, actions and open body. When a panel closes with focus inside, return focus to the available trigger or the row body if the trigger is unavailable. Focus already outside stays there. By default the closed panel stays mounted and inert. For expensive details, set `lazyMount` on `CollapsibleRow` to defer mounting until the first expansion. After that the same content remains mounted through subsequent collapses. Leave it off when fields must submit before the user first opens a row. Named successful fields still contribute to native form submission, including draft input in a closed panel. A form reset restores those fields and the row checkboxes while keeping the current expansion. Toggle and action buttons use `type="button"`.

## Priority and order

For [reorderable records](list.md#reordering), attach the ref from `useListDrag` to DisclosureList and pass each item's stable ID as `dragId` to CollapsibleRow or ListRecord. A drag starts on the main header. The entire visible record, including open details, determines when its leading edge crosses the middle of a neighbour. Clicks and unmodified keyboard activation retain their normal behavior. Control + Space picks up the record, arrows change its position, Enter confirms and Escape cancels. Omit `dragId` for a read-only list.

Use a separate adapter and order for each nested list. An open group travels with its visible children. The list reserves space for the entire group and preserves its nested order. Moving a child only changes the order within its own group.

## Examples

Playground and States use the real List and Collapsible components for native hierarchy, focus, motion, and form behavior. The selection, focus and retained draft case adds a local owner that can decline requests, close or reopen the archive, and reorder stable records. Pressing Escape within its Delivery note asks that example's owner to close the row. The same field and the row checkboxes take part in the example's review and reset form actions. The List specimen's Selectable record frame shows the same structure with ordinary records and a current link. Nested checks and source files shows the grouped layout, a sibling link and menu, a simple pin action, static files and a copyable command. Consumers supply the data, icons, destinations and outcomes.
