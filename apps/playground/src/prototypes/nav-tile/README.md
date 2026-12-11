# NavTileGroup and NavTile design

A named navigation landmark contains a list of destination links. Each tile has one native anchor for the entire target. Its title is the accessible name and its optional second line describes the destination. A visible count includes its unit, even at zero. Supply a passive decorative icon. The application marks a matching destination with aria-current="page" and may leave all destinations unmarked.

Tracks fit the group's own width. Each track needs 13rem where space permits, with an 8px gap, so two fit at 26.5rem. A tile is at least 60px tall and grows for wrapping. Its 24px icon lane centers a 20px glyph alongside the title line. Insets are 12px with a 12px gap between icon and copy, and a 2px rhythm between the title and detail. The medium control radius follows the theme.

The current destination uses a 3px neutral rail at inline-start, with the hover fill. Hover preserves the rail and focus adds a separate 2px outline with a 2px offset. Forced colors use LinkText for the rail and Highlight for focus. No movement accompanies hover or current changes.

Like the existing linked ListItemContent, this design separates the anchor name and description and preserves the anchor as its only focus stop. The tile adds a width-adaptive grid and a fixed icon lane for this overview pattern. The Notifications example delegates its anchor to a local destination component. All examples keep native hrefs. The implementation must preserve native gestures through delegated router anchors without adopting routing or activation state.
