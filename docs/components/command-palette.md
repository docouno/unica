# CommandPalette and CommandTrigger

`CommandPalette` provides a top-positioned, keyboard-first command and search dialog built on [Modal](modal.md). `CommandTrigger` provides a dedicated neutral launcher button for navigation rails and toolbars.

```tsx
import { useMemo, useRef, useState } from 'react';
import {
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteFooter,
  CommandPaletteGroup,
  CommandPaletteHint,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandTrigger,
  Empty,
  EmptyTitle,
  Kbd,
} from '@docouno/unica';
import '@docouno/unica/styles.css';

const actions = [
  { id: 'new-doc', title: 'New document', meta: 'Workspace', shortcut: '⌘N' },
  { id: 'settings', title: 'Workspace settings', meta: 'Preferences', shortcut: '⌘,' },
];

export function WorkspaceCommandBar({
  onSelectAction,
}: {
  onSelectAction: (id: string, openInNewTab: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? actions.filter((item) => item.title.toLowerCase().includes(q)) : actions;
  }, [query]);

  return (
    <>
      <CommandTrigger
        ref={triggerRef}
        aria-keyshortcuts="Meta+K"
        placeholder="Search commands…"
        shortcut={['⌘', 'K']}
        onClick={() => setOpen(true)}
      />
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        returnFocus={triggerRef}
        aria-label="Command palette"
      >
        <CommandPaletteInput
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Type a command or search…"
        />
        <CommandPaletteList>
          {filtered.length > 0 ? (
            <CommandPaletteGroup label="Actions">
              {filtered.map((item) => (
                <CommandPaletteItem
                  key={item.id}
                  value={item.id}
                  title={item.title}
                  meta={item.meta}
                  trailing={<Kbd size="s">{item.shortcut}</Kbd>}
                  onSelect={({ value, modifiers }) => {
                    onSelectAction(value, modifiers.meta || modifiers.ctrl);
                    setOpen(false);
                  }}
                />
              ))}
            </CommandPaletteGroup>
          ) : (
            <CommandPaletteEmpty>
              <Empty size="s">
                <EmptyTitle>No matching commands</EmptyTitle>
              </Empty>
            </CommandPaletteEmpty>
          )}
        </CommandPaletteList>
        <CommandPaletteFooter>
          <CommandPaletteHint>
            <Kbd size="s">↑↓</Kbd> Navigate
          </CommandPaletteHint>
          <CommandPaletteHint>
            <Kbd size="s">↵</Kbd> Open
          </CommandPaletteHint>
          <CommandPaletteHint align="end">
            <Kbd size="s">Esc</Kbd> Close
          </CommandPaletteHint>
        </CommandPaletteFooter>
      </CommandPalette>
    </>
  );
}
```

## Parts and props

| Part | Props and DOM |
| --- | --- |
| `CommandTrigger` | A native `<button type="button">` launcher with a leading `icon` (defaults to a search glyph), truncated `placeholder`, and trailing `shortcut` (`ReactNode` or `readonly string[]` rendered via `Kbd` / `KbdGroup` with `dir="ltr"` and `aria-hidden="true"` so screen readers announce the button label cleanly without reading decorative glyphs). Requires an accessible name via a `string` `placeholder`, `aria-label`, or `aria-labelledby`. Accepts `size` (`s` default, `m`, `l`), `width` (`auto` default, `full`), `disabled`, and standard button attributes including `aria-keyshortcuts`. Concentric end inset keeps the shortcut cap equidistant from the top, bottom, and inline-end borders, with a `44px` minimum target on coarse pointers. A taller custom keycap increases the launcher height to preserve those insets. |
| `CommandPalette` | Controlled dialog composing `Modal` (`placement="top"`, `size="s"`, `width` defaulting to `m`, `dismissOnBackdrop` defaulting to `true`). Requires `open` and `onOpenChange` from the state owner. Supports `returnFocus`, `messages`, O(1) active-item subscription, and combobox/listbox ARIA wiring. |
| `CommandPaletteInput` | A borderless search header (`56px` minimum height) with a leading search `icon`, borderless `16px` `role="combobox"` input (binding `aria-expanded` and `aria-controls` dynamically when `CommandPaletteList` is mounted and available inside the dialog), icon emphasis on focus, native Input clear action when the query is non-empty, optional `trailing` slot, and a separator that stays as quiet as the footer rule when focused. Supports controlled (`value`/`onChange`) and uncontrolled (`defaultValue`) modes plus `onClear` and `clearLabel`. |
| `CommandPaletteList` | Scrollable `role="listbox"` container using `.unica-scrollbar` (`max-block-size: min(52dvh, 420px)` and `overscroll-behavior: contain`). |
| `CommandPaletteGroup` | A `role="group"` section with an optional uppercase muted `label` heading wired via `aria-labelledby`. |
| `CommandPaletteItem` | A `role="option"` row with `value`, optional structured slots (`icon`, `title`, `meta`, `description`, `trailing`) or custom `children`, `disabled`, and `onSelect({ value, modifiers, event })`. The icon aligns with the title. Metadata and a shortcut or badge share a separate, vertically centered column. Long titles and descriptions truncate in their own column. When space runs out, the aside moves below the text so complete key combinations stay readable. Keeps input focus intact on pointer press (`mousedown` `preventDefault`). |
| `CommandPaletteEmpty` | Centered padded empty-state container for `<Empty>` or custom no-results content. |
| `CommandPaletteFooter` | Bottom hint bar (`12px 16px` padding) separated by a subtle top hairline and inset to clear the panel corners cleanly. |
| `CommandPaletteHint` | Inline keyboard hint item inside `CommandPaletteFooter`. Pass `align="end"` to push a hint (such as `Esc Close`) to the inline end. |

All refs are ordinary React 19 props. The package root and `react-server` entry export all `*Props` types plus `CommandPaletteMessages`, `CommandPaletteSelectModifiers`, `CommandPaletteSelectDetail`, `CommandPaletteWidth`, `CommandPaletteHintAlign`, `CommandTriggerSize`, and `CommandTriggerWidth`.

## Keyboard, focus, and localization

- **Initial focus:** Opening `CommandPalette` focuses the search input automatically on desktop and keyboard activation and returns focus to `returnFocus` or the invoking trigger on close.
- **Navigation:** Unmodified `ArrowDown` and `ArrowUp` cycle through enabled items in DOM order (skipping disabled options and options within hidden, inert, or ARIA-hidden content, and wrapping at the ends). `Home` and `End` jump to the first and last enabled item when the search input is empty, preserving native text caret navigation when the query is non-empty. The palette indexes the DOM order after list changes. Keyboard navigation, query resets, and changes to the available results keep the active command in view by scrolling the list. The input retains focus. Each active change notifies the input and the two affected rows.
- **Selection:** Holding `Enter` selects once. Key repeat suppresses implicit form submission in the input and activation when focus returns to `CommandTrigger`. The initial keypress invokes the active item's `onSelect({ value, modifiers: { meta, ctrl, shift, alt }, event })`. Pointer clicks pass the same `modifiers` snapshot and triggering React event. Active IME composition (including Safari `keyCode === 229`) preserves native key handling.
- **Pointer coordination:** Moving the pointer across enabled rows syncs the active highlight without stealing focus from the search input, while ignoring scroll-induced `mouseenter` events under a stationary cursor during keyboard navigation. The clear action follows the native input value, including after a form reset. Typing or clearing starts a new query. Its first enabled result stays active through local filtering and subsequent ranking updates until the user navigates with the keyboard or moves the pointer over an enabled option.
- **Localization:** Pass `messages={{ dialogLabel, clearSearch, resultsLabel }}` on `CommandPalette` or configure `messages.commandPalette` on `UnicaProvider` to localize the dialog accessible name, clear action, and listbox accessible name.

## Material and SSR

`CommandPalette` inherits the active theme's modal surface (elevated matte in `Soft`, frosted glass in `Frost`, and square hard-shadow frame in `Pixel`) without clipping the panel shadow or bleeding inner borders across rounded corners. The input and footer use matching 1 px rules at 14% foreground, including when the input has focus. A continuous fill and stronger type identify the active row, including commands without an icon. In the absence of a title, plain children inherit the emphasis. Custom labels should inherit the font weight or convey the active state using the row’s `aria-selected` value. Increased contrast adds an inset outline. All four edges have the same weight. The [choice list](../concepts/scrollbars.md) divides its 8 px inline inset equally around the native scrollbar. The row’s neutral fill uses an `11%` foreground tint (`16%` on press), with secondary ink for the description and metadata. In `forced-colors` the active row uses system `Highlight` and `HighlightText`. Reduced motion disables trigger and row transitions as well as modal fade. Both `CommandTrigger` and `CommandPalette` support React DOM server rendering and hydration.
