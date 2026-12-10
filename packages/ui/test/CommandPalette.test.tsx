import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, StrictMode, useState } from 'react';
import type { ReactElement, Ref } from 'react';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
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
  defineGlyph,
  Kbd,
  UnicaProvider,
} from '../src/index.js';
import { createCommandNavigation } from '../src/components/CommandPalette/navigation.js';
import type { CommandPaletteSelectDetail } from '../src/index.js';

const openDialogs = new WeakSet<Element>();
const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
const originalMatches = Object.getOwnPropertyDescriptor(Element.prototype, 'matches');

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
      openDialogs.add(this);
      const autofocus = this.querySelector<HTMLElement>('[autofocus]');
      autofocus?.focus();
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = false;
      openDialogs.delete(this);
    },
  });
  Object.defineProperty(Element.prototype, 'matches', {
    configurable: true,
    value(this: Element, selector: string): boolean {
      if (selector === ':modal') {
        return openDialogs.has(this);
      }
      return Reflect.apply(originalMatches!.value as (this: Element, s: string) => boolean, this, [
        selector,
      ]);
    },
  });
});

afterEach(cleanup);

afterAll(() => {
  if (originalMatches) {
    Object.defineProperty(Element.prototype, 'matches', originalMatches);
  }
  if (originalShowModal) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }
  if (originalClose) {
    Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  }
});

const CustomGlyph = defineGlyph((props) => (
  <svg {...props} data-custom-glyph="" viewBox="0 0 16 16" />
));

it('renders CommandTrigger with default search icon, shortcut variants, sizes, width, and ref', () => {
  const triggerRef = createRef<HTMLButtonElement>();
  const onClick = vi.fn();
  const { rerender } = render(
    <CommandTrigger
      ref={triggerRef}
      aria-keyshortcuts="Meta+K"
      placeholder="Search commands…"
      shortcut={['⌘', 'K']}
      onClick={onClick}
    />,
  );

  const button = screen.getByRole<HTMLButtonElement>('button');
  expect(triggerRef.current).toBe(button);
  expect(button.type).toBe('button');
  expect(button.getAttribute('data-unica-command-trigger-size')).toBe('s');
  expect(button.getAttribute('data-unica-command-trigger-width')).toBe('auto');
  expect(button.getAttribute('aria-keyshortcuts')).toBe('Meta+K');
  expect(button.querySelector('.unica-command-trigger-icon svg')).not.toBeNull();
  expect(button.querySelector('.unica-command-trigger-label')?.textContent).toBe(
    'Search commands…',
  );
  const shortcutWrap = button.querySelector('.unica-command-trigger-shortcut');
  expect(shortcutWrap?.getAttribute('aria-hidden')).toBe('true');
  expect(shortcutWrap?.firstElementChild?.getAttribute('dir')).toBe('ltr');
  expect(shortcutWrap?.querySelectorAll('kbd')).toHaveLength(2);

  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);

  rerender(
    <CommandTrigger
      icon={CustomGlyph}
      placeholder="Jump to…"
      shortcut="⌘P"
      size="l"
      width="full"
      disabled
    />,
  );
  expect(button.disabled).toBe(true);
  expect(button.getAttribute('data-unica-command-trigger-size')).toBe('l');
  expect(button.getAttribute('data-unica-command-trigger-width')).toBe('full');
  expect(button.querySelector('svg[data-custom-glyph]')).not.toBeNull();
  expect(button.querySelector('.unica-command-trigger-shortcut')?.getAttribute('aria-hidden')).toBe(
    'true',
  );
  expect(button.querySelectorAll('kbd')).toHaveLength(1);

  rerender(<CommandTrigger aria-label="Open search" shortcut={<Kbd size="s">/</Kbd>} />);
  expect(button.querySelector('.unica-command-trigger-label')).toBeNull();
  expect(button.querySelectorAll('kbd')).toHaveLength(1);
});

it('lets the launcher owner handle keydown before suppressing repeated Enter', () => {
  const calls: boolean[] = [];
  render(
    <CommandTrigger
      placeholder="Find"
      onKeyDown={(event) => {
        calls.push(event.defaultPrevented);
        if (event.altKey) {
          event.preventDefault();
        }
      }}
    />,
  );
  const trigger = screen.getByRole('button');
  expect(fireEvent.keyDown(trigger, { key: 'Enter', repeat: true })).toBe(false);
  expect(fireEvent.keyDown(trigger, { key: 'Enter' })).toBe(true);
  expect(fireEvent.keyDown(trigger, { key: 'Enter', altKey: true })).toBe(false);
  expect(fireEvent.keyDown(trigger, { key: 'Enter', repeat: true, isComposing: true })).toBe(true);
  expect(calls).toEqual([false, false, false, false]);
});

it('hides the complete search header including trailing controls', () => {
  render(
    <CommandPalette open onOpenChange={vi.fn()}>
      <CommandPaletteInput hidden trailing={<button type="button">Scope</button>} />
    </CommandPalette>,
  );
  expect(
    screen.getByText('Scope').closest('[hidden]')?.classList.contains('unica-command-input-bar'),
  ).toBe(true);
});

it('opens as a top-placed modal, focuses the search input, and wires combobox/listbox ARIA', () => {
  const dialogRef = createRef<HTMLDialogElement>();
  const inputRef = createRef<HTMLInputElement>();

  render(
    <StrictMode>
      <CommandPalette
        open
        onOpenChange={vi.fn()}
        ref={dialogRef}
        aria-label="Workspace commands"
        width="l"
      >
        <CommandPaletteInput ref={inputRef} placeholder="Search workspace…" />
        <CommandPaletteList id="custom-results">
          <CommandPaletteGroup label="Actions">
            <CommandPaletteItem id="cmd-a" value="a" title="New document" meta="Workspace" />
            <CommandPaletteItem id="cmd-b" value="b" title="Settings" description="Preferences" />
          </CommandPaletteGroup>
        </CommandPaletteList>
        <CommandPaletteFooter>
          <CommandPaletteHint>
            <Kbd size="s">↵</Kbd> Open
          </CommandPaletteHint>
          <CommandPaletteHint align="end">
            <Kbd size="s">Esc</Kbd> Close
          </CommandPaletteHint>
        </CommandPaletteFooter>
      </CommandPalette>
    </StrictMode>,
  );

  const dialog = dialogRef.current!;
  expect(dialog.getAttribute('data-unica-dialog')).toBe('modal');
  expect(dialog.getAttribute('data-unica-dialog-placement')).toBe('top');
  expect(dialog.getAttribute('data-unica-dialog-size')).toBe('s');
  expect(dialog.getAttribute('data-unica-dialog-width')).toBe('l');
  expect(dialog.open).toBe(true);

  const combobox = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search workspace…' });
  expect(inputRef.current).toBe(combobox);
  expect(document.activeElement).toBe(combobox);
  expect(combobox.getAttribute('aria-expanded')).toBe('true');
  expect(combobox.getAttribute('aria-autocomplete')).toBe('list');
  expect(combobox.getAttribute('aria-controls')).toBe('custom-results');
  expect(combobox.getAttribute('aria-activedescendant')).toBe('cmd-a');

  const listbox = screen.getByRole('listbox', { name: 'Search results' });
  expect(listbox.id).toBe('custom-results');
  const group = within(listbox).getByRole('group', { name: 'Actions' });
  const options = within(group).getAllByRole('option');
  expect(options).toHaveLength(2);
  expect(options[0]?.getAttribute('aria-selected')).toBe('true');
  expect(options[0]?.hasAttribute('data-unica-command-active')).toBe(true);
  expect(options[1]?.getAttribute('aria-selected')).toBe('false');

  const endHint = screen.getByText('Close').closest('.unica-command-hint');
  expect(endHint?.getAttribute('data-unica-command-hint-align')).toBe('end');
});

it('navigates with ArrowDown/ArrowUp/Home/End, skips disabled items, and supports Enter vs Cmd/Ctrl+Enter', () => {
  const selections: { readonly value: string; readonly detail: CommandPaletteSelectDetail }[] = [];

  render(
    <CommandPalette open onOpenChange={vi.fn()} aria-label="Commands">
      <CommandPaletteInput placeholder="Filter…" />
      <CommandPaletteList>
        <CommandPaletteItem
          id="item-0"
          value="zero"
          title="Disabled first"
          disabled
          onSelect={(detail) => selections.push({ value: 'zero', detail })}
        />
        <CommandPaletteItem
          id="item-1"
          value="one"
          title="First enabled"
          onSelect={(detail) => selections.push({ value: 'one', detail })}
        />
        <CommandPaletteItem
          id="item-2"
          value="two"
          title="Disabled middle"
          disabled
          onSelect={(detail) => selections.push({ value: 'two', detail })}
        />
        <CommandPaletteItem
          id="item-3"
          value="three"
          title="Second enabled"
          onSelect={(detail) => selections.push({ value: 'three', detail })}
        />
        <CommandPaletteItem
          id="item-4"
          value="four"
          title="Third enabled"
          onSelect={(detail) => selections.push({ value: 'four', detail })}
        />
      </CommandPaletteList>
    </CommandPalette>,
  );

  const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Filter…' });
  // Initial active item skips disabled item-0
  expect(input.getAttribute('aria-activedescendant')).toBe('item-1');

  // ArrowDown skips disabled item-2 -> item-3
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(input.getAttribute('aria-activedescendant')).toBe('item-3');

  // End jumps to last enabled -> item-4
  fireEvent.keyDown(input, { key: 'End' });
  expect(input.getAttribute('aria-activedescendant')).toBe('item-4');

  // ArrowDown wraps to first enabled -> item-1
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(input.getAttribute('aria-activedescendant')).toBe('item-1');

  // ArrowUp wraps to last enabled -> item-4
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  expect(input.getAttribute('aria-activedescendant')).toBe('item-4');

  // Home jumps to first enabled -> item-1
  fireEvent.keyDown(input, { key: 'Home' });
  expect(input.getAttribute('aria-activedescendant')).toBe('item-1');

  // Enter selects active with value and empty modifiers
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(selections[0]?.value).toBe('one');
  expect(selections[0]?.detail.value).toBe('one');
  expect(selections[0]?.detail.modifiers).toEqual({
    meta: false,
    ctrl: false,
    shift: false,
    alt: false,
  });
  expect(selections[0]?.detail.event.type).toBe('keydown');

  // Cmd+Enter selects with meta: true
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter', metaKey: true });
  expect(selections[1]?.detail.value).toBe('three');
  expect(selections[1]?.detail.modifiers).toEqual({
    meta: true,
    ctrl: false,
    shift: false,
    alt: false,
  });

  // Ctrl+Shift+Enter selects with ctrl: true, shift: true
  fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true, shiftKey: true });
  expect(selections[2]?.detail.value).toBe('three');
  expect(selections[2]?.detail.modifiers).toEqual({
    meta: false,
    ctrl: true,
    shift: true,
    alt: false,
  });

  // Pointer hover syncs active item; disabled item ignored; mousedown prevents focus loss
  const item4 = document.getElementById('item-4')!;
  const disabledItem = document.getElementById('item-2')!;
  fireEvent.pointerMove(disabledItem, { pointerType: 'mouse', clientX: 10, clientY: 20 });
  expect(input.getAttribute('aria-activedescendant')).toBe('item-3');

  fireEvent.pointerMove(item4, { pointerType: 'mouse', clientX: 18, clientY: 25 });
  expect(input.getAttribute('aria-activedescendant')).toBe('item-4');

  const mouseDownAllowed = fireEvent.mouseDown(item4);
  expect(mouseDownAllowed).toBe(false);
  expect(document.activeElement).toBe(input);

  fireEvent.click(disabledItem);
  expect(selections).toHaveLength(3);

  fireEvent.click(item4, { metaKey: true, altKey: true });
  expect(selections[3]?.detail.value).toBe('four');
  expect(selections[3]?.detail.modifiers).toEqual({
    meta: true,
    ctrl: false,
    shift: false,
    alt: true,
  });
  expect(selections[3]?.detail.event.type).toBe('click');
});

it('filters dynamically, handles clear button focus restoration, and respects UnicaProvider messages', async () => {
  const onClear = vi.fn();
  const onSelect = vi.fn();

  function SearchHarness(): ReactElement {
    const [query, setQuery] = useState('');
    const items = [
      { id: 'alpha', title: 'Alpha release' },
      { id: 'beta', title: 'Beta notes' },
    ].filter((item) => item.title.toLowerCase().includes(query.trim().toLowerCase()));

    return (
      <UnicaProvider
        messages={{
          commandPalette: {
            clearSearch: 'Suche leeren',
            resultsLabel: 'Suchergebnisse',
          },
        }}
      >
        <CommandPalette open onOpenChange={vi.fn()}>
          <CommandPaletteInput
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            onClear={onClear}
            placeholder="Suchen…"
          />
          <CommandPaletteList>
            {items.length > 0 ? (
              items.map((item) => (
                <CommandPaletteItem
                  key={item.id}
                  id={`res-${item.id}`}
                  value={item.id}
                  title={item.title}
                  onSelect={(detail) => {
                    onSelect(item.id, detail);
                  }}
                />
              ))
            ) : (
              <CommandPaletteEmpty>Keine Treffer</CommandPaletteEmpty>
            )}
          </CommandPaletteList>
        </CommandPalette>
      </UnicaProvider>
    );
  }

  render(<SearchHarness />);

  const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Suchen…' });
  expect(screen.getByRole('listbox', { name: 'Suchergebnisse' })).toBeTruthy();
  expect(input.getAttribute('aria-activedescendant')).toBe('res-alpha');

  // Filter to only Beta
  fireEvent.change(input, { target: { value: 'beta' } });
  expect(input.getAttribute('aria-activedescendant')).toBe('res-beta');
  expect(screen.getByRole('button', { name: 'Suche leeren' })).toBeTruthy();

  // Filter to empty
  fireEvent.change(input, { target: { value: 'zzzz' } });
  expect(input.hasAttribute('aria-activedescendant')).toBe(false);
  expect(screen.getByText('Keine Treffer')).toBeTruthy();

  // Clear button clears input, invokes onClear, restores items, and refocuses input
  fireEvent.click(screen.getByRole('button', { name: 'Suche leeren' }));
  expect(input.value).toBe('');
  expect(onClear).toHaveBeenCalledTimes(1);
  expect(input.getAttribute('aria-activedescendant')).toBe('res-alpha');
  await Promise.resolve();
  expect(document.activeElement).toBe(input);

  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onSelect).toHaveBeenCalledWith(
    'alpha',
    expect.objectContaining({
      value: 'alpha',
      modifiers: { meta: false, ctrl: false, shift: false, alt: false },
    }),
  );
});

it('supports instance messages override, backdrop dismissal, and uncontrolled input clear', () => {
  const onOpenChange = vi.fn();

  function ControlledPalette(): ReactElement {
    const [open, setOpen] = useState(true);
    return (
      <UnicaProvider
        messages={{
          commandPalette: {
            clearSearch: 'Provider clear',
            resultsLabel: 'Provider results',
          },
        }}
      >
        <CommandPalette
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
          messages={{ resultsLabel: 'Instance results' }}
        >
          <CommandPaletteInput defaultValue="draft" placeholder="Quick search" />
          <CommandPaletteList>
            <CommandPaletteItem value="one" title="One" />
          </CommandPaletteList>
        </CommandPalette>
      </UnicaProvider>
    );
  }

  render(<ControlledPalette />);

  expect(screen.getByRole('listbox', { name: 'Instance results' })).toBeTruthy();
  const clearBtn = screen.getByRole('button', { name: 'Provider clear' });
  const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Quick search' });
  expect(input.value).toBe('draft');

  fireEvent.click(clearBtn);
  expect(input.value).toBe('');

  // Primary pointer press + release + click on backdrop (<dialog>) outside surface dismisses by default
  const dialog = document.querySelector('dialog')!;
  const surface = dialog.querySelector<HTMLDivElement>('.unica-dialog-surface')!;
  vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
    x: 100,
    y: 100,
    width: 400,
    height: 300,
    top: 100,
    right: 500,
    bottom: 400,
    left: 100,
    toJSON: () => ({}),
  });
  fireEvent.pointerDown(dialog, {
    button: 0,
    pointerId: 1,
    isPrimary: true,
    clientX: 10,
    clientY: 10,
  });
  fireEvent.pointerUp(dialog, {
    button: 0,
    pointerId: 1,
    isPrimary: true,
    clientX: 10,
    clientY: 10,
  });
  fireEvent.click(dialog, { button: 0, detail: 1, clientX: 10, clientY: 10 });
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});

it('leaves CommandPalette open on backdrop click when dismissOnBackdrop is false and ignores IME Enter', () => {
  const onOpenChange = vi.fn();
  const onSelect = vi.fn();

  render(
    <CommandPalette open dismissOnBackdrop={false} onOpenChange={onOpenChange} aria-label="Pinned">
      <CommandPaletteInput placeholder="Search…" />
      <CommandPaletteList>
        <CommandPaletteItem
          value="one"
          title="One"
          onSelect={(detail) => {
            onSelect(detail);
          }}
        />
      </CommandPaletteList>
    </CommandPalette>,
  );

  const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search…' });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(onSelect).not.toHaveBeenCalled();

  const dialog = document.querySelector('dialog')!;
  const surface = dialog.querySelector<HTMLDivElement>('.unica-dialog-surface')!;
  vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
    x: 100,
    y: 100,
    width: 400,
    height: 300,
    top: 100,
    right: 500,
    bottom: 400,
    left: 100,
    toJSON: () => ({}),
  });
  fireEvent.pointerDown(dialog, {
    button: 0,
    pointerId: 1,
    isPrimary: true,
    clientX: 10,
    clientY: 10,
  });
  fireEvent.pointerUp(dialog, {
    button: 0,
    pointerId: 1,
    isPrimary: true,
    clientX: 10,
    clientY: 10,
  });
  fireEvent.click(dialog, { button: 0, detail: 1, clientX: 10, clientY: 10 });
  expect(onOpenChange).not.toHaveBeenCalled();
});

it('preserves the mounted list across consumer ref changes and releases it on replacement', () => {
  const release = vi.fn();
  const callbackRef = vi.fn(() => release);
  const objectRef = createRef<HTMLDivElement>();
  const nullRef = vi.fn<(node: HTMLDivElement | null) => void>();
  const onSelect = vi.fn();
  const onOpenChange = vi.fn();

  function palette(ref: Ref<HTMLDivElement>, key: string | null): ReactElement {
    return (
      <StrictMode>
        <CommandPalette open onOpenChange={onOpenChange}>
          <CommandPaletteInput />
          {key !== null && (
            <CommandPaletteList ref={ref} key={key}>
              <CommandPaletteItem id="alpha" value="Alpha" title="Alpha" onSelect={onSelect} />
              <CommandPaletteItem id="beta" value="Beta" title="Beta" onSelect={onSelect} />
            </CommandPaletteList>
          )}
        </CommandPalette>
      </StrictMode>
    );
  }

  const { rerender } = render(palette(callbackRef, 'original'));
  const input = screen.getByRole('combobox');
  const list = screen.getByRole('listbox');
  expect(callbackRef).toHaveBeenLastCalledWith(list);
  release.mockClear();
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  const scan = vi.spyOn(list, 'querySelectorAll');

  rerender(palette(objectRef, 'original'));
  expect(release).toHaveBeenCalledOnce();
  expect(callbackRef).not.toHaveBeenCalledWith(null);
  expect(objectRef.current).toBe(list);
  rerender(palette(nullRef, 'original'));
  expect(objectRef.current).toBeNull();
  expect(nullRef).toHaveBeenLastCalledWith(list);
  expect(scan).not.toHaveBeenCalled();
  expect(input.getAttribute('aria-activedescendant')).toBe('beta');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'Beta' }));

  rerender(palette(objectRef, 'replacement'));
  expect(nullRef).toHaveBeenLastCalledWith(null);
  expect(objectRef.current).toBe(screen.getByRole('listbox'));
  expect(objectRef.current).not.toBe(list);
  expect(list.isConnected).toBe(false);
  expect(input.getAttribute('aria-activedescendant')).toBe('alpha');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'Alpha' }));

  rerender(palette(objectRef, null));
  expect(objectRef.current).toBeNull();
  expect(input.getAttribute('aria-expanded')).toBe('false');
  expect(input.hasAttribute('aria-activedescendant')).toBe(false);
});

it('follows each result ranking until navigation chooses an option, and rearms on a new query', () => {
  vi.useFakeTimers();
  try {
    function AsyncSearchHarness(): ReactElement {
      const [items, setItems] = useState(['Alpha', 'Beta', 'Gamma']);
      return (
        <CommandPalette open onOpenChange={vi.fn()}>
          <CommandPaletteInput
            onChange={() => {
              setItems(['Beta', 'Gamma', 'Alpha']);
              window.setTimeout(() => setItems(['Gamma', 'Beta', 'Alpha']), 100);
            }}
          />
          <CommandPaletteList>
            {items.map((item) => (
              <CommandPaletteItem key={item} id={item} value={item} title={item} />
            ))}
          </CommandPaletteList>
        </CommandPalette>
      );
    }
    render(<AsyncSearchHarness />);
    const input = screen.getByRole('combobox');
    function change(value: string): void {
      fireEvent.change(input, { target: { value } });
      expect(input.getAttribute('aria-activedescendant')).toBe('Beta');
    }
    function finish(expected: string): void {
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(input.getAttribute('aria-activedescendant')).toBe(expected);
    }

    change('one');
    finish('Gamma');
    change('two');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    finish('Alpha');
    change('three');
    finish('Gamma');
  } finally {
    vi.useRealTimers();
  }
});

it('ignores scroll-induced trusted mouseenter under a stationary cursor during keyboard navigation', () => {
  render(
    <CommandPalette open onOpenChange={vi.fn()} aria-label="Scroll guard">
      <CommandPaletteInput placeholder="Search…" />
      <CommandPaletteList>
        <CommandPaletteItem id="row-1" value="1" title="Row 1" />
        <CommandPaletteItem id="row-2" value="2" title="Row 2" />
        <CommandPaletteItem id="row-3" value="3" title="Row 3" />
      </CommandPaletteList>
    </CommandPalette>,
  );

  const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search…' });
  const row1 = document.getElementById('row-1')!;
  const row3 = document.getElementById('row-3')!;

  // Keyboard activation keeps authority as rows move under the cursor.
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(input.getAttribute('aria-activedescendant')).toBe('row-2');

  // Boundary events alone do not indicate pointer movement.
  fireEvent.mouseEnter(row1, { clientX: 150, clientY: 200 });
  expect(input.getAttribute('aria-activedescendant')).toBe('row-2');

  // Subsequent mouseenter at the same stationary coordinates (150, 200) also must NOT hijack.
  fireEvent.mouseEnter(row3, { clientX: 150, clientY: 200 });
  expect(input.getAttribute('aria-activedescendant')).toBe('row-2');

  // A genuine pointer movement to new coordinates (165, 200) takes over cleanly.
  fireEvent.pointerMove(row3, { clientX: 165, clientY: 200 });
  expect(input.getAttribute('aria-activedescendant')).toBe('row-3');
});

it('guards Safari IME keyCode 229, repeat Enter, modified Arrows, non-empty Home/End, Escape returnFocus, dialogLabel, and conditional list ARIA', () => {
  const onSelect = vi.fn();
  const triggerRef = createRef<HTMLButtonElement>();

  function Harness({ showList }: { readonly showList: boolean }): ReactElement {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button ref={triggerRef} type="button">
          Launcher
        </button>
        <CommandPalette open={open} onOpenChange={setOpen} returnFocus={triggerRef}>
          <CommandPaletteInput defaultValue="" placeholder="Filter…" />
          {showList && (
            <CommandPaletteList>
              <CommandPaletteItem id="k-1" value="one" title="One" onSelect={onSelect} />
              <CommandPaletteItem id="k-2" value="two" title="Two" onSelect={onSelect} />
              <CommandPaletteItem id="k-3" value="three" title="Three" onSelect={onSelect} />
            </CommandPaletteList>
          )}
        </CommandPalette>
      </>
    );
  }

  const { rerender } = render(<Harness showList />);

  // Default dialogLabel differs from resultsLabel.
  expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeTruthy();
  expect(screen.getByRole('listbox', { name: 'Search results' })).toBeTruthy();

  const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Filter…' });
  expect(input.getAttribute('aria-expanded')).toBe('true');
  expect(input.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
  expect(input.getAttribute('aria-activedescendant')).toBe('k-1');

  // Safari IME keyCode 229 must not trigger selection or navigation.
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
  fireEvent.keyDown(input, { key: 'ArrowDown', keyCode: 229 });
  expect(onSelect).not.toHaveBeenCalled();
  expect(input.getAttribute('aria-activedescendant')).toBe('k-1');

  // Key repeat must still suppress implicit submission, while composing Enter stays native.
  expect(fireEvent.keyDown(input, { key: 'Enter', repeat: true })).toBe(false);
  expect(fireEvent.keyDown(input, { key: 'Enter', repeat: true, isComposing: true })).toBe(true);
  expect(onSelect).not.toHaveBeenCalled();

  // Modified ArrowDown/ArrowUp must preserve native input editing and not move active item.
  for (const mods of [{ shiftKey: true }, { metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
    const allowed = fireEvent.keyDown(input, { key: 'ArrowDown', ...mods });
    expect(allowed).toBe(true);
    expect(input.getAttribute('aria-activedescendant')).toBe('k-1');
  }

  // Empty query: End/Home jump to last/first item.
  expect(fireEvent.keyDown(input, { key: 'End' })).toBe(false);
  expect(input.getAttribute('aria-activedescendant')).toBe('k-3');
  expect(fireEvent.keyDown(input, { key: 'Home' })).toBe(false);
  expect(input.getAttribute('aria-activedescendant')).toBe('k-1');

  // Non-empty query: Home/End preserve native text cursor movement (not prevented, active item unchanged).
  fireEvent.change(input, { target: { value: 'abc' } });
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(input.getAttribute('aria-activedescendant')).toBe('k-2');
  expect(fireEvent.keyDown(input, { key: 'Home' })).toBe(true);
  expect(fireEvent.keyDown(input, { key: 'End' })).toBe(true);
  expect(input.getAttribute('aria-activedescendant')).toBe('k-2');

  // Unmounting CommandPaletteList sets aria-expanded="false" and omits dangling aria-controls.
  rerender(<Harness showList={false} />);
  expect(input.getAttribute('aria-expanded')).toBe('false');
  expect(input.hasAttribute('aria-controls')).toBe(false);
  expect(input.hasAttribute('aria-activedescendant')).toBe(false);

  // Escape closes the palette and restores focus to returnFocus.
  const dialog = document.querySelector<HTMLDialogElement>('dialog')!;
  const cancelEvent = new Event('cancel', { cancelable: true });
  act(() => {
    dialog.dispatchEvent(cancelEvent);
  });
  expect(document.activeElement).toBe(triggerRef.current);
});

it('indexes a batch of mounted options once and targets active-row notifications', () => {
  const navigation = createCommandNavigation();
  const outer = document.createElement('div');
  outer.inert = true;
  const dialog = document.createElement('dialog');
  outer.append(dialog);
  const list = document.createElement('div');
  const footer = document.createElement('footer');
  dialog.append(list, footer);
  const scan = vi.spyOn(list, 'querySelectorAll');
  const detach = navigation.attach(list);
  const notified: (string | null)[] = [];
  navigation.subscribe(null, () => notified.push(null));
  for (let i = 0; i < 120; i++) {
    const id = `command-${i}`;
    const option = document.createElement('div');
    option.id = id;
    option.setAttribute('data-unica-command-item', '');
    list.append(option);
    navigation.register(id, { value: id, onSelect: undefined });
    navigation.subscribe(id, () => notified.push(id));
  }
  navigation.flush();
  expect(scan).toHaveBeenCalledTimes(2); // Empty list on attach, then one batch.
  notified.length = 0;
  footer.append(document.createElement('span'));
  navigation.move('next');
  expect(scan).toHaveBeenCalledTimes(2);
  expect(notified).toEqual([null, 'command-0', 'command-1']);
  detach();
});

it('tracks hidden and inert groups and rows, including changes just before Enter', async () => {
  const onSelect = vi.fn();
  render(
    <CommandPalette open onOpenChange={vi.fn()}>
      <CommandPaletteInput />
      <CommandPaletteList>
        <CommandPaletteGroup label="First" hidden>
          <CommandPaletteItem id="first" value="first" onSelect={onSelect} />
        </CommandPaletteGroup>
        <CommandPaletteGroup label="Second">
          <CommandPaletteItem id="second" value="second" onSelect={onSelect} />
        </CommandPaletteGroup>
        <CommandPaletteItem id="third" value="third" onSelect={onSelect} />
      </CommandPaletteList>
    </CommandPalette>,
  );
  const input = screen.getByRole('combobox');
  expect(input.getAttribute('aria-activedescendant')).toBe('second');

  const secondGroup = screen.getByRole('group', { name: 'Second' });
  secondGroup.setAttribute('inert', '');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: 'third' }));
  const third = document.getElementById('third')!;
  await act(async () => {
    third.hidden = true;
    await Promise.resolve();
  });
  expect(input.hasAttribute('aria-activedescendant')).toBe(false);
  await act(async () => {
    secondGroup.removeAttribute('inert');
    await Promise.resolve();
  });
  expect(input.getAttribute('aria-activedescendant')).toBe('second');
});

it('synchronizes list availability across wrappers inside the modal boundary', async () => {
  const onSelect = vi.fn();
  render(
    <CommandPalette open onOpenChange={vi.fn()}>
      <CommandPaletteInput />
      <section data-testid="results-wrapper" hidden>
        <CommandPaletteList id="wrapped-results">
          <CommandPaletteItem id="wrapped-row" value="match" onSelect={onSelect} />
        </CommandPaletteList>
      </section>
    </CommandPalette>,
  );
  const input = screen.getByRole('combobox');
  const wrapper = screen.getByTestId('results-wrapper');
  function expectAvailability(available: boolean): void {
    expect(input.getAttribute('aria-expanded')).toBe(String(available));
    expect(input.getAttribute('aria-controls')).toBe(available ? 'wrapped-results' : null);
    expect(input.getAttribute('aria-activedescendant')).toBe(available ? 'wrapped-row' : null);
  }
  expectAvailability(false);
  await act(async () => {
    wrapper.hidden = false;
    await Promise.resolve();
  });
  expectAvailability(true);

  for (const attr of ['hidden', 'inert', 'aria-hidden']) {
    wrapper.setAttribute(attr, 'true');
    fireEvent.keyDown(input, { key: 'Enter' }); // Before the observer callback.
    expect(onSelect).not.toHaveBeenCalled();
    expectAvailability(false);
    wrapper.removeAttribute(attr);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: 'match' }));
    expectAvailability(true);
    onSelect.mockClear();
  }
});
