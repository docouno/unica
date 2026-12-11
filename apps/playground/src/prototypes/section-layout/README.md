# SectionLayout design

Place local navigation first in the DOM, then the content. Both remain mounted when the layout changes. The navigation supplies its own landmark and name. The surrounding app owns main, current routes, and any global Navigation sheet.

At 42rem of available inline size, a 10–12rem navigation column sits at inline-start with a 24px gap to the flexible content. Below that width, navigation takes a full row above the content with the same gap. Removing the navigation leaves one full-width column. The layout responds to the measured section width inside either shell mode.

Use in-flow navigation in both document and contained shells. The ordinary scroll owner can expose every link and field regardless of available height. In a short region sticky positioning can hold a long rail against the top while its last links remain below the viewport. The States scroll case includes a sticky trial for comparison. The production design uses in-flow navigation without a separate rail scrollbar. The CSS reflow is immediate and preserves the active node and any entered values.

The width case lets you resize just the composition while the outer preview stays wide. In the scroll case you can compare tall and short viewports, then tab from local navigation into the form. Local links are same-document destinations.
