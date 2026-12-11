# CodeBlock

Readers can inspect, select and copy a source listing in a document, an editor preview or a technical detail panel. Use inline Code for a literal inside a sentence.

The low-emphasis surface has one border and the small surface radius. The optional header contains a wrapping monospace language or file label at inline start and the compact CopyButton at inline end. A divider sits between the header and the code. Without either slot, the header and divider disappear. The header inherits the page direction. The code and the numbering gutter read left to right.

One named scroll area holds the code, including its indentation, blank lines and trailing line break. Its horizontal scrollbar handles long lines. A consumer can bound its height so it also scrolls vertically. The header remains in place. Tab focuses the viewport and shows a two-pixel inset ring. The arrow keys scroll the focused viewport. The language label provides its accessible name when present. A caller can name the viewport explicitly, and an unnamed listing defaults to “Code listing.” Text selection follows the browser's native behavior.

Line numbers are off by default. When on, the muted one-based gutter accommodates the widest printed number and stays with the source as it scrolls. Numbers are decorative and excluded from selection. Code and its passive inline decorations share the same type metrics. The caller can supply a decoration for each line without changing the displayed text. The highlighted query in Cases uses a simple example decorator. Typographic color distinguishes a keyword, and the original source stays legible when color is unavailable.

Copy announces the outcome beside the action while preserving focus. The clipboard action receives the entire source, including its line endings, tabs and final line break. Native text selection copies the selected excerpt. The empty listing leaves one line of usable space and its Copy action writes the empty string. Clipboard feedback, retry and unavailability follow the CopyButton design. CopyButton and the embedded action share localizable messages. A contextual name can distinguish actions on a page with several listings, as in Recovery command. The scroll area has its own localizable fallback name.

The Workbench prototype uses real scrolling, selection and copy. The example syntax decoration belongs to the specimen. This handoff specifies the experience for library implementation.
