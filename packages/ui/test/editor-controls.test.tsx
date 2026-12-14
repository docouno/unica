import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FloatingToolbar, SuggestionMenu, useSuggestionNavigation } from '../src/index.js';
import type { Suggestion } from '../src/index.js';

afterEach(cleanup);
const items = [
  { key: 'one', label: 'One' },
  { key: 'two', label: 'Two', disabled: true },
  { key: 'three', label: 'Three' },
];
it('connects active suggestions to the editor and handles only unmodified, available commands', () => {
  const commit = vi.fn();
  const dismiss = vi.fn();
  function Editor({ options, open = true }: { options: Suggestion[]; open?: boolean }) {
    const navigation = useSuggestionNavigation({
      open,
      options,
      onChoose: commit,
      onDismiss: dismiss,
    });
    return (
      <>
        <textarea
          {...navigation.editorProps}
          onKeyDown={(event) => {
            if (navigation.handleKey(event.nativeEvent)) {
              event.preventDefault();
            }
          }}
        />
        <SuggestionMenu {...navigation.menuProps} label="Blocks" emptyMessage="Empty" />
      </>
    );
  }
  const { rerender } = render(<Editor options={items} />);
  const editor = screen.getByRole('textbox');
  editor.focus();
  const active = () => editor.getAttribute('aria-activedescendant');
  const menu = screen.getByRole('listbox');
  expect(editor.getAttribute('aria-controls')).toBe(menu.id);
  expect(active()).toBe(screen.getByRole('option', { name: 'One' }).id);
  fireEvent.click(screen.getByRole('option', { name: 'Two' }));
  for (const init of [
    { isComposing: true },
    { keyCode: 229 },
    { shiftKey: true },
    { metaKey: true },
  ]) {
    expect(fireEvent.keyDown(editor, { key: 'Enter', ...init })).toBe(true);
  }
  expect(commit).not.toHaveBeenCalled();
  fireEvent.keyDown(editor, { key: 'ArrowDown' });
  fireEvent.keyDown(editor, { key: 'ArrowDown' });
  const id = screen.getByRole('option', { name: 'Three' }).id;
  expect(active()).toBe(id);
  rerender(<Editor options={[...items].reverse()} />);
  expect(active()).toBe(id);
  expect(fireEvent.keyDown(editor, { key: 'Enter' })).toBe(false);
  expect(commit.mock.calls).toEqual([['three']]);
  rerender(<Editor options={items.slice(0, 2)} />);
  expect(active()).toBe(screen.getByRole('option', { name: 'One' }).id);
  rerender(<Editor options={items.slice(1, 2)} />);
  expect(active()).toBeNull();
  expect(fireEvent.keyDown(editor, { key: 'Enter' })).toBe(true);
  rerender(<Editor options={[]} />);
  expect(screen.queryByRole('option')).toBeNull();
  expect(screen.getByRole('status').textContent).toBe('Empty');
  expect(fireEvent.keyDown(editor, { key: 'Tab' })).toBe(true);
  fireEvent.keyDown(editor, { key: 'Escape' });
  expect(dismiss).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(editor);
  rerender(<Editor options={items} open={false} />);
  expect(editor.hasAttribute('aria-controls')).toBe(false);
  expect(screen.queryByRole('listbox')).toBeNull();
});
it('moves the toolbar tab stop past unavailable actions without submitting the form', () => {
  const apply = vi.fn();
  const exit = vi.fn();
  const actions = items.map(({ label, key, disabled }) => ({
    id: key,
    label,
    disabled,
    icon: () => <svg />,
  }));
  render(
    <form>
      <FloatingToolbar label="Formatting" actions={actions} onAction={apply} onEscape={exit} />
    </form>,
  );
  const [first, disabled, last] = screen.getAllByRole<HTMLButtonElement>('button');
  expect(disabled?.disabled).toBe(true);
  expect(first?.tabIndex).toBe(0);
  if (!first || !last) {
    throw new Error('Missing commands');
  }
  first.focus();
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(last);
  expect(last.type).toBe('button');
  fireEvent.click(last);
  expect(apply.mock.calls).toEqual([['three']]);
  fireEvent.keyDown(last, { key: 'Escape' });
  expect(exit).toHaveBeenCalledTimes(1);
});
