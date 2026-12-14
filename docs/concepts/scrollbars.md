# Native Scrollbars

The [Scrollbar reference](../components/scrollbar.md) covers the `.unica-scrollbar` utility, auto-hide visibility, and keyboard setup.

The track and corner are transparent. Each scroll owner mixes its local `--fg-primary` with transparency. Themes supply internal preset opacity recipes for rest, thumb hover or direct keyboard focus, and thumb drag through `--_scrollbar-thumb-opacity`, `--_scrollbar-thumb-hover-opacity`, and `--_scrollbar-thumb-active-opacity`.

| Preset | Rest | Hover / focus | Drag |
| --- | --- | --- | --- |
| Soft Dark / Light | 22% | 36% | 48% |
| Frost Dark | 16% | 30% | 42% |
| Frost Light | 18% | 32% | 44% |
| Pixel Dark / Light | 40% | 56% | 68% |

Thumb state changes are immediate. Increased contrast raises the resting thumb to 70% and uses the full foreground for interaction. Forced colors restore system geometry and color.

On desktop and keyboard-only Chromium/WebKit, native scrollbar parts follow `--radius-full` with rounded ends in Soft and Frost and square ends in Pixel. Every `.unica-scrollbar` owner uses a single compact 10 px gutter with a 4 px visible thumb and a 24 px minimum thumb length on both axes. Transparent 3 px borders preserve the full 10 px native hit area. Explicit dimensions reserve a classic gutter when scrolling is needed, including on desktop systems that normally use overlay scrollbars. See this behavior in [Chrome's scrollbar guide](https://developer.chrome.com/docs/css-ui/scrollbar-styling).

Touch-primary browsers and Firefox retain standard native geometry with `scrollbar-width: thin`. Firefox controls the shape of the thumb ends. Unsupported standard properties retain system behavior, including system color on touch Safari before 26.2. The browser owns the scroll viewport and interaction.

Apply the recipe to the real scroll owner. In [Popover](../components/popover.md#placement-and-material), Body scrolls in the normal layout and the whole panel scrolls when there is too little room for the header and actions. Keep decorative layers within the bounds and leave space for focus rings inside clipped content. The owner sets its own overflow and can reserve a stable gutter where content width needs it.

## Choice lists

An overflowing list of actions or options needs a persistent cue while the user is deciding. Menu, Listbox, Select options, the shared Combobox and Autocomplete rail, CommandPalette results and the DocumentTabs picker use `data-unica-scrollbar="always"` on the native scroll owner. This overrides provider auto-hide only for that element. The platform may still hide an overlay scrollbar. Reading regions and general-purpose popovers follow their surrounding preference.

Split a framed list’s normal inline inset evenly outside and inside its scrollport. A compact 4 px inset gives 2 px on each side of the native track. An 8 px inset gives 4 px on each side. The desktop thumb’s transparent borders add 3 px on either side, leaving equal visible gaps of 5 px or 7 px. The panel or a nested list can supply its share of the inset. Mirror the layout in RTL. Use automatic overflow so a list that fits reserves no track.

## Reading regions and panels

HoverCard reading areas inset the native scroll owner 4 px inside the border on all four sides. The thumb clears the inline rim and the outer corners. HoverCard adds 12 px of inner padding to preserve its 16 px content inset. The scroll owner's radius subtracts both the 1 px border and 4 px inset from the outer radius, clamped to zero. The same spacing applies in RTL and to system scrollbar fallbacks.

Modal and Drawer inset the scrolling body 4 px from the inline boundaries and the adjacent header and footer. The body compensates for this inset in its inline padding. The scrollbar recipe follows the scroll owner when a short window switches to whole-panel scrolling.

Horizontal panel tabs keep the inline scroll owner and use in-row chevrons at overflowing edges. The strip has a single visual row with the selection rule and chevrons. Soft and Frost fade the tabs into the clear area beside a chevron. Pixel clips the row at the straight edge of that area. See [Tabs](../components/tabs.md#distribution-and-overflow). The open-document strip also hides its horizontal scrollbar and keeps its native scroll viewport. Its all-documents button opens a list of destinations. The AppShell canvas scrolls independently in contained mode, while document mode lets the page scroll. [AppShell scrolling](../components/app-shell.md#geometry-and-scrolling) · [DocumentTabs](../components/document-tabs.md)

Authored scrollbar parts use the default arrow cursor. Content cursors and native resize cursors remain independent. Track clicks and thumb dragging stay native.

Keyboard focus belongs to the region or its controls. Moving the pointer onto the content leaves the indicator at rest. Resting contrast varies with the theme and surface.

The expanded Toast queue keeps the dock outside the scrolling list. The list reserves 12 px for card shadows and extends by the space occupied by the browser's scrollbar. A single toast enables overflow scrolling and `.unica-scrollbar` only when the viewport cannot fit its height.

[WebKit added native width support in Safari 18.2](https://webkit.org/blog/16301/webkit-features-in-safari-18-2/) and [native color support in Safari 26.2](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/).
