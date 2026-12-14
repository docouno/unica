# StickyActionBar

`StickyActionBar` renders a named region with the summary in `children` and the application's controls in `actions`. `ref` points to its `div`. Its default name is “Unsaved changes”. Localize it with `<UnicaProvider messages={{ stickyActionBar: { label: 'Modifications non enregistrées' } }}>`. An authored `aria-labelledby` or `aria-label` takes precedence under the native ARIA naming rules.

Use `state="clean"` (default), `dirty`, `saving`, or `error`. Put one live status in the summary for changes that need announcing. The bar sits 16px above the canvas edge. A bounded canvas reserves space for the actual bar height as text wraps. If the bar and focused editor cannot fit together, the bar returns to normal flow so the user can reach both.

Mount the bar near the end of the form's content. Save is a native `type="submit"` button, using `form={formId}` if it sits outside the form. The application owns the draft, last acknowledged data, pending request, and result. Guard against duplicate submissions while saving, preserve edits for a retry, and restore the last acknowledged values on discard. If completion removes the focused action, return focus to the last edited field or the canvas.

Place the bar within the [AppShellStage](app-shell.md) canvas when the canvas owns scrolling. The application can keep the clean status visible or remove the bar after saving.
