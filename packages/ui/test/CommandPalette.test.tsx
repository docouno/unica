import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, StrictMode, useState } from 'react';
import type { ReactElement } from 'react';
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
import type { CommandPaletteSelectDetail } from '../src/index.js';

const openDialogs = new WeakSet<Element>();
const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
const originalMatches = Object.getOwnPropertyDescriptor(Element.prototype, 'matches');
const originalScrollIntoView = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
const scrollIntoViewSpy = vi.fn();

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
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    value: scrollIntoViewSpy,
  });
});

afterEach(() => {
  cleanup();
  scrollIntoViewSpy.mockClear();
});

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
  if (originalScrollIntoView) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', originalScrollIntoView);
  } else {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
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
  expect(button.querySelector('.unica-command-trigger-shortcut')?.hasAttribute('aria-hidden')).toBe(
    false,
  );
  expect(button.querySelectorAll('kbd')).toHaveLength(1);

  rerender(<CommandTrigger aria-label="Open search" shortcut={<Kbd size="s">/</Kbd>} />);
  expect(button.querySelector('.unica-command-trigger-label')).toBeNull();
  expect(button.querySelectorAll('kbd')).toHaveLength(1);
});

it('opens as a top-placed modal, focuses the search input, and wires combobox/listbox ARIA', () => {
  const dialogRef = createRef<HTMLDialogElement>();
  const inputRef = createRef<HTMLInputElement>();

  render(
    <StrictMode>
      <CommandPalette defaultOpen ref={dialogRef} aria-label="Workspace commands" width="l">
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

it('navigates with ArrowDown/ArrowUp/Home/End, skips disabled items, scrolls into view, and supports Enter vs Cmd/Ctrl+Enter', () => {
  const selections: { readonly value: string; readonly detail: CommandPaletteSelectDetail }[] = [];

  render(
    <CommandPalette defaultOpen aria-label="Commands">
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
  expect(scrollIntoViewSpy).toHaveBeenLastCalledWith({ block: 'nearest' });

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

  // Enter selects active with newTab: false
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(selections).toEqual([{ value: 'one', detail: { newTab: false } }]);

  // Cmd+Enter selects with newTab: true
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter', metaKey: true });
  expect(selections).toEqual([
    { value: 'one', detail: { newTab: false } },
    { value: 'three', detail: { newTab: true } },
  ]);

  // Ctrl+Enter selects with newTab: true
  fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true });
  expect(selections[2]).toEqual({ value: 'three', detail: { newTab: true } });

  // Pointer hover syncs active item; disabled item ignored; mousedown prevents focus loss
  const item4 = document.getElementById('item-4')!;
  const disabledItem = document.getElementById('item-2')!;
  fireEvent.mouseEnter(disabledItem);
  expect(input.getAttribute('aria-activedescendant')).toBe('item-3');

  fireEvent.mouseEnter(item4);
  expect(input.getAttribute('aria-activedescendant')).toBe('item-4');

  const mouseDownAllowed = fireEvent.mouseDown(item4);
  expect(mouseDownAllowed).toBe(false);
  expect(document.activeElement).toBe(input);

  fireEvent.click(disabledItem);
  expect(selections).toHaveLength(3);

  fireEvent.click(item4, { metaKey: true });
  expect(selections[3]).toEqual({ value: 'four', detail: { newTab: true } });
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
        <CommandPalette defaultOpen>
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
  expect(screen.queryByRole('button', { name: 'Suche leeren' })).toBeNull();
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
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('alpha', { newTab: false });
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
  expect(screen.queryByRole('button', { name: 'Provider clear' })).toBeNull();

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
