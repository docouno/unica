import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { Autocomplete, Combobox, FormField } from '../src/index.js';

afterEach(cleanup);

const teams = [
  { value: 'alpha', label: 'Platform' },
  { value: 'beta', label: 'Platform' },
];

it('keeps a typed label separate from a selected ID and binds the FormField label to the editor', () => {
  const editorRef = createRef<HTMLInputElement>();
  const changed = vi.fn();
  const { container } = render(
    <form>
      <FormField label="Team">
        <Combobox
          ref={editorRef}
          name="team"
          options={teams}
          defaultValue="alpha"
          onValueChange={changed}
        />
      </FormField>
    </form>,
  );
  const editor = screen.getByRole<HTMLInputElement>('combobox', { name: 'Team' });
  const carrier = container.querySelector('select')!;
  expect(editorRef.current).toBe(editor);
  expect(editor.name).toBe('');
  expect(editor.value).toBe('Platform');
  expect(carrier.value).toBe('alpha');

  fireEvent.change(editor, { target: { value: 'Platfor' } });
  fireEvent.change(editor, { target: { value: 'Platform' } });
  expect(editor.value).toBe('Platform');
  expect(carrier.selectedIndex).toBe(0);
  expect(changed.mock.calls).toEqual([[null]]);
});

it('publishes the ID transition before the draft callback and sees synchronous owner commits', () => {
  const editorRef = createRef<HTMLInputElement>();
  const observed = vi.fn();
  function Assignment() {
    const [id, setId] = useState<string | null>('alpha');
    return (
      <form>
        <Combobox
          ref={editorRef}
          aria-label="Team"
          name="team"
          value={id}
          options={teams}
          onValueChange={(next) => flushSync(() => setId(next))}
          onInputValueChange={(draft) => {
            const carrier = editorRef.current?.form?.querySelector('select');
            observed(draft, carrier?.selectedIndex);
          }}
        />
      </form>
    );
  }
  render(<Assignment />);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'New' } });
  expect(observed.mock.calls).toEqual([['New', 0]]);
});

it('uses the visible input as the only autocomplete answer', () => {
  const onValueChange = vi.fn();
  const onSelect = vi.fn();
  const { container } = render(
    <form>
      <Autocomplete
        aria-label="Title"
        name="title"
        defaultValue={'My\r\n title'}
        options={[{ value: 'sample', label: 'Example' }]}
        onValueChange={onValueChange}
        onSelect={onSelect}
      />
    </form>,
  );
  const form = container.querySelector('form')!;
  const editor = screen.getByRole<HTMLInputElement>('combobox', { name: 'Title' });
  expect(Array.from(new FormData(form))).toEqual([['title', 'My title']]);

  fireEvent.change(editor, { target: { value: 'Custom title  ' } });
  fireEvent.select(editor);
  expect(Array.from(new FormData(form))).toEqual([['title', 'Custom title  ']]);
  expect(onValueChange.mock.calls).toEqual([['Custom title  ']]);
  expect(onSelect).not.toHaveBeenCalled();
});
