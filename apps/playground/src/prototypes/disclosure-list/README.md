# DisclosureList & CollapsibleRow

Use a framed record list for related facts, work items, or verification checks. A row can show its facts immediately or reveal details in place. The frame uses the material of its host surface and shares its geometry with the ordinary [List](../../../../../docs/components/list.md) frame preview.

## Anatomy

The frame has one small surface radius, one outline, and a hairline between visible records. The row header has an optional leading checkbox, the main title or disclosure trigger, optional passive metadata, and trailing actions. A labelled checkbox controls selection. A disclosure button controls the panel and carries a caret. A static title and a current link also fit the frame. For a disclosure, place the title and passive metadata inside one button. The title names the button and the metadata describes it. Hover, press and keyboard focus cover the same area even after expansion. Use phrasing content such as text, an icon, or a status badge inside this summary. Let supporting text inherit its color so it follows hover and press. Status badges keep their semantic colors. Place actionable chips, links and commands in the adjacent actions slot.

Selection adds a soft accent plate across the record. The checkbox supplies the visible check mark in all palettes. A current link keeps its own location marker. Hover, press, and the inset keyboard ring belong to the relevant control. The expanded caret and visible body communicate expansion even when the record is unselected. A disabled trigger uses the standard unavailable text treatment while other controls remain available. The outer frame keeps focus contours visible at both ends.

The header uses standard row geometry with an 8 px horizontal rail. Metadata wraps within the flexible trigger. Independent actions can move to a new line at the logical end. The body spans the record with a 12 px inner gutter. Its divider falls after the body. The geometry mirrors in RTL and uses theme radii in Soft, Frost, and Pixel. System colors preserve the structural outline, visible focus, checkbox state, and disclosure caret. Height and caret motion follow the shipped disclosure recipe and respond to reduced motion.

A direct child DisclosureList inside a panel shares the outer frame. It keeps row dividers, uses small controls and indents by one caret and gap. A child group needs no vertical rail. For terminal content choose the appropriate primitive, such as a List with ListItemMedia and ListItemTitle, or a CodeBlock. Nested checks and source files shows the reusable layout. Consumers supply the entry type, icon, accessible name, link destination and data.

## Interaction

Enter or Space toggles a focused disclosure. Each row has its own expansion state, and any number of rows can remain open. A consumer may commit or decline a proposed expansion, or set it directly. Keep each row keyed to its record so reordering preserves its details and draft. A row checkbox owns selection independently of expansion. A checkbox in the panel belongs to its own form field. Clicking or activating a sibling action runs that command once.

Tab follows document order through the checkbox, trigger, actions, and open body. When a panel closes with focus inside, return focus to the available trigger or the row body if the trigger is unavailable. Focus already outside stays there. The closed panel stays mounted and becomes inert. Named successful fields still contribute to native form submission, including draft input in a closed panel. A form reset restores those fields and the row checkboxes while keeping the current expansion. Toggle and action buttons use `type="button"`.

## Workbench

Playground and States use the real List and Collapsible components for native hierarchy, focus, motion, and form behavior. The selection, focus and retained draft case adds a local owner that can decline requests, close or reopen the archive, and reorder stable records. Pressing Escape within its Delivery note asks that example's owner to close the row. The same field and the row checkboxes take part in the example's review and reset form actions. The List specimen's Selectable record frame preview shows the same structure with ordinary records and a current link. Library implementation will settle the public slots and place the frame geometry in List.
