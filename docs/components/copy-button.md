# CopyButton

Copy a known value in one action. Pair the labelled control with a selectable value, or use the compact glyph at the edge of a listing header or record. Name each compact action for its source when a surface has several copy controls. Apply the same name throughout a copy attempt.

## API

Pass the exact string in `text`. Supply `label`, `disabled` and `compact` as needed. The ref points to the native button. `className`, `style` and other container attributes apply to the inline group. `writeText(text)` can replace the default browser write with a promise from a host clipboard. A thrown error or rejected promise displays failure.

Set `messages.copyButton` on `UnicaProvider` or override `messages` on this instance. The keys are `label`, `pending`, `success` and `error`.

```tsx
import { CopyButton } from '@docouno/unica';

<CopyButton text={reference} label="Copy reference" compact />
```

## Anatomy and feedback

The labelled control is an M neutral secondary Button with the copy glyph. The compact control is an S neutral ghost IconButton. Both inherit the current theme and overlay context. Use the existing focus, disabled, and loading treatments, including the reduced-motion and system-color treatments of the shared spinner and button.

Feedback uses Caption L text separated by 8 px. It sits after the labelled button and on the content side of the compact button, leaving the glyph at the edge. The row can wrap when space is limited. The message carries the result in words and uses muted, success, or danger ink for emphasis. There is no separate popup or toast. The button and feedback follow the surrounding direction.

| State       | Visible and accessible behavior                                                                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ready       | Show the copy glyph and, on the full control, the action label. The status region is empty.                                                                                                  |
| Pending     | Replace the glyph and visible label in place with a spinner. Show “Copying…”. The action retains its name and focus and blocks repeat activation for this value.                             |
| Copied      | Restore the glyph and label and show “Copied” after the write succeeds. The action is ready for another attempt.                                                                             |
| Failed      | Restore the glyph and label and show “Copy failed” if writing rejects or the Clipboard API is unavailable. The same action retries. Keep any selectable source available for manual copying. |
| Unavailable | Render the native disabled button. It is skipped in the tab order and performs no write.                                                                                                     |

## Interaction

Enter, Space, and pointer activation write the exact source string, including an empty string or trailing whitespace. Keep the action a native `type="button"` so it never submits a surrounding form. The pending button stays focusable. Leave focus where the user placed it.

Report the result once in the action's polite status region. The last result stays visible until a new attempt or a source change. On source change, clear the receipt and allow an attempt for the new value. When a previous attempt settles later, keep the current value's feedback. Each instance has its own receipt. Localize the label, progress and result text.

## Examples

Playground and Compositions use the browser clipboard in the current environment. Clipboard feedback shows pinned states. Delayed write and retry uses a simulated clipboard controlled by the StoryFrame toolbar, so it can reliably show pending, denial, retry, and out-of-order settlement across themes. The study supplies a local writer.
