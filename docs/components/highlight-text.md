# HighlightText

Show why a result matched inside an existing title, excerpt, or command. The surrounding search owns the query, result set, order, and active option.

## API

`HighlightText` receives the original `text` and a literal `query` string or an array of literal terms. Empty terms are ignored. When alternatives start at the same position, the first supplied match wins. The ref and inline attributes apply to its span. Preserve the full result name on the surrounding interactive control.

```tsx
import { HighlightText } from '@docouno/unica';

<HighlightText text="Release [42]" query="[42]" />
```

Matches use Unicode simple case folding. For example, `a` marks `A` and `a`, while `STRASSE` leaves `Straße` as it appears in the source. Spaces and punctuation are literal. The first match consumes its span before matching resumes, so `аа` marks the first two letters of `ааа`. An empty query or a miss displays the original text without a mark.

A match uses an inline `mark` with the theme's soft accent background and ink. The tint follows the text without padding or changes to line height or weight. This keeps the same layout as the query changes and leaves the command's separate active-row cue visible. The match switches to system Mark and MarkText colors when forced colors are active.

Marks preserve the original characters, order, casing, native text selection and the surrounding control's accessible name. Angle brackets appear as text. The highlight adds no tab stop, selection state or live announcement.

Playground and States run the matching logic on real text. The command composition runs a local search over a fixed set of sample commands, and the card composition shows a marked excerpt.
