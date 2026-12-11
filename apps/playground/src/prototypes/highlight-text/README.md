# HighlightText

Show why a result matched inside an existing title, excerpt, or command. The surrounding search owns the query, result set, order, and active option.

Matches use Unicode simple case folding. For example, `a` marks `A` and `a`, while `STRASSE` leaves `Straße` as it appears in the source. Spaces and punctuation are literal. The first match consumes its span before matching resumes, so `аа` marks the first two letters of `ааа`. An empty query or a miss displays the original text without a mark.

A match uses an inline `mark` with the theme's soft accent background and ink. The tint follows the text without padding or changes to line height or weight. This keeps the same layout as the query changes and leaves the command's separate active-row cue visible. The match switches to system Mark and MarkText colors when forced colors are active.

Marks preserve the original characters, order, casing, native text selection and the surrounding control's accessible name. Angle brackets appear as text. The highlight adds no tab stop, selection state or live announcement.

Playground and States run the matching logic on real text. The command composition runs a local search over a fixed set of sample commands, and the card composition shows a marked excerpt. The library pass will define the public component props.
