# ActiveFilterBar

A wrapping summary of the applied filters, with the shipped TagGroup removal behavior and a separate neutral ghost **Clear all** action. Use one collection of applied IDs to render the bar and the originating controls. Only accepted changes update the bar.

Put this summary next to the results or after the filter choices. Keep its width close to the content and let the parent own placement. The group and clear action wrap with 8 px horizontal and 4 px vertical gaps. The group contains individually named remove actions, such as **Remove In review filter**. Clear all issues a single request to clear the collection. As long as remove targets remain, TagGroup owns their focus. It skips unavailable targets and moves to the next or previous action. Empty content occupies no visual space or keyboard stop.

Keep the bar mounted so it can observe an accepted transition to empty. After keyboard removal of the final item or keyboard activation of Clear all, send focus to the supplied persistent target, usually the first filter. Pointer removal leaves the target alone. If focus moved outside during the wait, respect that destination. A rejected request leaves the previous collection and actions intact.

[Document filter sidebar](/?item=active-filter-bar&tab=compositions&block=sidebar) starts with three filters, includes two separate section resets and has an owner response control. [Return to a filter after removal](/?item=active-filter-bar&tab=compositions&block=last-filter) isolates the final focus transfer. Both are live.

Use `groupLabel` to localize the accessible name of the filter group and `clearLabel` for the visible clear action. Their defaults are “Active filters” and “Clear all”.
