# PageHeader design

Use PageHeader at the start of page content. The page supplies the heading level. The ordinary page uses h1 with the heading-l recipe. A nested heading can use the same visual size at a different semantic level. The app shell owns its navigation and toolbar.

Reading order is eyebrow, heading with a separately announced status, description, metadata, then actions. A decorative mark sits beside the title and is hidden from assistive technology. Missing slots consume no space. The title wraps without truncation. Controls keep their own focus and interaction, and the header adds no tab stop.

The copy has a preferred width of 22rem and takes the remaining space. Actions sit at inline-end and move to a new line when their intrinsic width, the preferred copy width, and the 24px column gap no longer fit. Actions wrap within their own row with an 8px gap. Inline-end placement follows RTL. The copy has an 8px vertical rhythm, metadata uses a 16px column gap, and wrapped regions use a 12px row gap. The next content block owns page spacing.

See the narrow case for long copy and two live destinations. The four Folio consumers show status, metrics, and simpler headers with the same layout. The prototype shows slot geometry and accessible order. The library JSX and ref contract are decided during implementation.
