# StatTile design handoff

A passive metric with a label, prominent formatted value and optional supporting text or semantic marker. Applications provide localization, formatting, totals and denominators. A ratio, a large number and zero use the same structure. Use tabular figures for comparable numbers. Keep the metric understandable without its color cue.

Use 12 px padding, the small surface radius, a subtle fill and a fine border. Put the heading-sized value above the muted caption with a 2 px gap. The optional total follows the value in smaller muted type on the same baseline. Preserve the label before the value in the definition list. The supporting slot aligns to the baseline when it fits and can wrap underneath. Long text can break inside narrow tiles. Zero is a value. The tile has no Tab stop.

[Review summary](/?item=stat-tile&tab=compositions&block=review-summary) pins two readouts, with a text trend and a shipped status marker. [Document filter sidebar](/?item=stat-tile&tab=compositions&block=sidebar) has a live result total derived from the accepted filters. Announce result changes from the surrounding workflow when required.
