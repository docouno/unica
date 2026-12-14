# SuggestionMenu

The menu offers candidates for a command or mention at the current editor caret. It uses the floating surface recipe and opens at logical start below the caret when space allows. It flips above or shifts inward at edges. The list scrolls independently of the editor and page.

## API

Pass `open`, `options`, `onChoose(key)` and `onDismiss` to `useSuggestionNavigation`. Supply unique stable keys, labels and optional `icon`, `hint`, `description` and `disabled` fields. Spread `editorProps` on the focused textbox and `menuProps` on `SuggestionMenu`. The host closes on choice and dismissal. It also owns composition state spanning native composition events. A command dispatcher should call `handleKey(nativeEvent)` before its default action. When it returns true, prevent the default and skip other commands. Keep role-specific properties such as `aria-expanded` with a host that supports them.

`label` names the list and `emptyMessage` supplies the polite empty result. The ref targets the panel. Use an inline surface in an existing host, or supply `anchor` with a real editor and a current viewport rectangle from `getAnchor()`. A zero-width caret needs a positive height. Return null if the target has gone away. The optional `bounds` element limits placement. Rerender on caret movements.

```tsx
import { SuggestionMenu, useSuggestionNavigation } from '@docouno/unica';

const navigation = useSuggestionNavigation({ open, options, onChoose, onDismiss });
return <>
  <textarea ref={setEditor} aria-label="Draft" {...navigation.editorProps}
    onKeyDown={event => {
      if (navigation.handleKey(event.nativeEvent)) event.preventDefault();
    }} />
  <SuggestionMenu {...navigation.menuProps} anchor={{ editor, getAnchor: readCaretRect }}
    label="Blocks" emptyMessage="No matching blocks" />
</>;
```

Small option rows sit 2 px apart inside a 4 px inset. An optional leading icon shares a column with other icons. Put a short notation or shortcut at the trailing edge in muted monospace. A longer explanation goes under the label. Both can wrap and contribute to the option’s accessible description. The label remains its name. The active option combines a tinted background with stronger text. A different option under the pointer gets half the tint, so the keyboard target stays distinct. Forced colors use a system-color outline. Unavailable options remain readable and are skipped during navigation. An empty result shows a short localizable message without an option.

The host editor retains DOM focus, text, caret and selection. Its focused node references the named listbox and the active option while the menu is open. The active key remains stable across updates that keep it available. If the key disappears, the first available option becomes active. In a fully unavailable or empty list, the editor has no active option. The empty message is announced politely as the result becomes empty.

The live menu follows the [compact choice list spacing](../concepts/scrollbars.md). Of the 4 px inline inset, 2 px sit outside the scrolling viewport and 2 px inside. The thumb stays visible while content overflows on platforms with persistent scrollbars. On platforms with transient scrollbars the next partial row also signals overflow. The height cap allows six and a half single-line options when space permits. A short fade marks only edges with more content beyond them and disappears at the boundary, for short lists and in forced colors. Dragging the thumb keeps the caret in the editor.

Up and Down move to the next available option and stop at either end by default. Pass `loop: true` to the navigation hook to wrap at the ends. Each arrow press brings the active row inside the clear part of the viewport, even at a boundary after manual scrolling. Plain Enter with an active option or clicking an available row confirms it once. The editor receives the candidate key and applies the replacement. Enter without a candidate, modified keys, editing keys and IME composition retain the editor's native handling. Tab follows the page's normal focus order. Escape dismisses the suggestions while preserving the caret, including inside a dialog. Outside focus or clicks and a disappearing caret also dismiss the menu.

The application owns the token, candidates, data refresh, popup admission and replacement. It provides the real editable element and fresh viewport coordinates for the caret. The example's native textarea uses a hidden text measurement to follow the caret and applies the replacement visibly in the draft. The list uses real ListboxOption rows and a native popover. States and Open panels pin the visual presentation. The live slash case includes an optional simulated delivery that reorders the current results and then returns an empty list.
