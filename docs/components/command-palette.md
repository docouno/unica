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
  onSelectAction: (id: string, newTab: boolean) => void;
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
                  onSelect={({ newTab }) => {
                    onSelectAction(item.id, newTab);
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
| `CommandTrigger` | A native `<button type="button">` launcher with a leading `icon` (defaults to a search glyph), truncated `placeholder`, and trailing `shortcut` (`ReactNode` or `readonly string[]` rendered via `Kbd` / `KbdGroup` with `dir="ltr"`). Requires an accessible name via `placeholder`, `aria-label`, or `aria-labelledby`. Accepts `size` (`s` default, `m`, `l`), `width` (`auto` default, `full`), `disabled`, and standard button attributes including `aria-keyshortcuts`, expanding to a `44px` minimum target on coarse pointers. |
| `CommandPalette` | Composes `Modal` (`placement="top"`, `size="s"`, `width` defaulting to `m`, `dismissOnBackdrop` defaulting to `true`). Manages `open` / `defaultOpen` / `onOpenChange`, `returnFocus`, `messages`, active item keyboard navigation, and combobox/listbox ARIA wiring. |
| `CommandPaletteInput` | An airy borderless search header (`58px` minimum height) with a leading search `icon`, borderless `16px` `role="combobox"` input (binding `aria-expanded` and `aria-controls` dynamically when `CommandPaletteList` is mounted), automatic clear `IconButton` when the query is non-empty, optional `trailing` slot, and a single subtle bottom separator. Supports controlled (`value`/`onChange`) and uncontrolled (`defaultValue`) modes plus `onClear` and `clearLabel`. |
| `CommandPaletteList` | Scrollable `role="listbox"` container using the compact native scrollbar (`max-block-size: min(52vh, 420px)` and `overscroll-behavior: contain`). |
| `CommandPaletteGroup` | A `role="group"` section with an optional uppercase muted `label` heading. |
| `CommandPaletteItem` | A `role="option"` row with `value`, optional structured slots (`icon`, `title`, `meta`, `description`, `trailing`) or custom `children`, `disabled`, and `onSelect({ value, newTab })`. Keeps input focus intact on pointer press (`mousedown` `preventDefault`). |
| `CommandPaletteEmpty` | Centered padded empty-state container for `<Empty>` or custom no-results content. |
| `CommandPaletteFooter` | Bottom hint bar separated by a subtle top hairline and inset to clear the panel corners cleanly. |
| `CommandPaletteHint` | Inline keyboard hint item inside `CommandPaletteFooter`. Pass `align="end"` to push a hint (such as `Esc Close`) to the inline end. |

All refs are ordinary React 19 props. The package root and `react-server` entry export all `*Props` types plus `CommandPaletteMessages`, `CommandPaletteSelectDetail`, `CommandPaletteWidth`, `CommandPaletteHintAlign`, `CommandTriggerSize`, and `CommandTriggerWidth`.

## Keyboard, focus, and localization

- **Initial focus:** Opening `CommandPalette` focuses the search input automatically on desktop and keyboard activation and returns focus to `returnFocus` or the invoking trigger on close.
- **Navigation:** Unmodified `ArrowDown` and `ArrowUp` cycle through enabled items in DOM order (skipping disabled items and wrapping at the ends). `Home` and `End` jump to the first and last enabled item when the search input is empty, preserving native text caret navigation when the query is non-empty. Each keyboard step calls `scrollIntoView({ block: 'nearest' })`.
- **Selection:** Non-repeating `Enter` invokes the active item's `onSelect({ value, newTab: false })`. `Cmd+Enter` or `Ctrl+Enter` (as well as `Cmd`/`Ctrl` + click) invokes `onSelect({ value, newTab: true })`. Active IME composition (including Safari `keyCode === 229`) preserves native key handling.
- **Pointer coordination:** Moving the pointer across enabled rows syncs the active highlight without stealing focus from the search input, while ignoring scroll-induced `mouseenter` events under a stationary cursor during keyboard navigation. Typing or clearing resets the active highlight to the first enabled result, including after debounced, deferred, or async updates.
- **Localization:** Pass `messages={{ dialogLabel, clearSearch, resultsLabel }}` on `CommandPalette` or configure `messages.commandPalette` on `UnicaProvider` to localize the dialog accessible name, clear action, and listbox accessible name.

## Material and SSR

`CommandPalette` inherits the active theme's modal surface (elevated matte in `Soft`, frosted glass in `Frost`, and square hard-shadow frame in `Pixel`) without clipping the panel shadow or bleeding inner borders across rounded corners. Active rows use a calm neutral highlight (`8%` foreground tint) and switch to system `Highlight`/`HighlightText` in `forced-colors`. Reduced motion disables trigger and row transitions as well as modal fade. Both `CommandTrigger` and `CommandPalette` support React DOM server rendering and hydration.
