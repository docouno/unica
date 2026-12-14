# CodeBlock

Readers can inspect, select and copy a source listing in a document, an editor preview or a technical detail panel. Use inline Code for a literal inside a sentence.

## API

`source` is the only input to the clipboard. `language` labels the header, `maxBlockSize` limits the viewport, and `lineNumbers` adds a presentational gutter. Use `copy={false}` to omit the action. The ref points to the outer div. `renderLine(line, index)` receives a zero-based index and a line without its terminator. Return passive inline content preserving that text.

Give adjacent listings distinct `copyLabel` and `scrollLabel` values. An unnamed viewport uses the language or the default listing name. Configure `messages.codeBlock.copy` and `messages.codeBlock.listing` on `UnicaProvider`. `copyMessages` overrides the [copy feedback](./copy-button.md).

```tsx
import { CodeBlock } from '@docouno/unica';

<CodeBlock source={source} language="SQL" lineNumbers maxBlockSize="24rem"
  renderLine={(line, index) => highlightedLines[index] ?? line} />
```

The low-emphasis surface has one border and the small surface radius. The optional header contains a wrapping monospace language or file label at inline start and the compact CopyButton at inline end. The header has 4 px of padding above, below and at the logical end. The scroll area accounts for the 1 px listing border, and the copy corner also accounts for the header padding. With a 10 px frame their radii are 9 px and 5 px. Pixel keeps square corners. The copy target stays vertically centered when the label or feedback wraps. The label starts 12 px inside the frame and keeps that inset at both ends when used alone. A divider sits between the header and the code. Without either slot, the header and divider disappear. The header inherits the page direction. The code and the numbering gutter read left to right.

One named scroll area holds the code, including its indentation, blank lines and trailing line break. Its horizontal scrollbar handles long lines. A consumer can bound its height so it also scrolls vertically. The header remains in place. Tab focuses the viewport and shows a two-pixel inset ring. The arrow keys scroll the focused viewport. The language label provides its accessible name when present. A caller can name the viewport explicitly, and an unnamed listing defaults to “Code listing.” Text selection follows the browser's native behavior.

Line numbers are off by default. When on, the muted one-based gutter accommodates the widest printed number and stays with the source as it scrolls. Numbers are decorative and excluded from selection. Code and its passive inline decorations share the same type metrics. The caller can supply a decoration for each line without changing the displayed text. The language label is descriptive. It never loads a grammar. Plain source works on its own. For highlighting, the host can tokenize the complete source once, preserving context across line breaks, and pass passive text spans through the `renderLine` callback. Use source text as the fallback. The query in Cases supplies precomputed SQL tokens and lets readers turn the decoration off. Typographic color distinguishes a keyword, and the original source stays legible when color is unavailable.

Copy announces the outcome beside the action while preserving focus. The clipboard action receives the entire source, including its line endings, tabs and final line break. Native text selection copies the selected excerpt. The empty listing leaves one line of usable space and its Copy action writes the empty string. Clipboard feedback, retry and unavailability follow the CopyButton design. CopyButton and the embedded action share localizable messages. A contextual name can distinguish actions on a page with several listings, as in Recovery command. The scroll area has its own localizable fallback name.

The example syntax decoration belongs to the specimen.
