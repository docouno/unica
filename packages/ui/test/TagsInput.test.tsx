import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { FormField, FormFieldContext, TagsInput } from '../src/index.js';
import type { FormFieldContextValue } from '../src/index.js';
import { resetDevWarnings } from '../src/core/devWarning.js';

afterEach(() => {
  cleanup();
  resetDevWarnings();
  vi.restoreAllMocks();
});

const editor = (): HTMLTextAreaElement => screen.getByRole('textbox', { name: 'Topics' });
const paste = (text: string): void => {
  fireEvent.paste(editor(), { clipboardData: { getData: () => text } });
};

it('normalizes before exact duplicate checks and rejects the whole batch by source line', () => {
  const change = vi.fn();
  const normalizeTag = vi.fn((tag: string) => tag.toLowerCase());
  const validate = vi.fn((tag: string) =>
    tag === 'bad' ? 'Choose a different topic.' : undefined,
  );
  render(
    <form aria-label="Form">
      <TagsInput
        aria-label="Topics"
        defaultValue={['Old topic']}
        name="topic"
        normalizeTag={normalizeTag}
        validate={validate}
        onValueChange={change}
      />
    </form>,
  );
  paste('One\r\n\r\nONE\r\nTwo');
  expect(normalizeTag.mock.calls).toEqual([['One'], ['ONE']]);
  expect(validate.mock.calls).toEqual([['one']]);
  expect(change).not.toHaveBeenCalled();
  expect(editor().value).toBe('One\n\nONE\nTwo');
  expect(editor().getAttribute('aria-invalid')).toBe('true');
  expect(editor().getAttribute('aria-describedby')).toBeTruthy();
  expect(screen.getAllByText(/Line 3: “one” is already included/)).toHaveLength(2);

  fireEvent.change(editor(), { target: { value: 'One\n\nTwo, three' } });
  fireEvent.keyDown(editor(), { key: 'Enter' });
  expect(change).toHaveBeenCalledExactlyOnceWith(['Old topic', 'one', 'two, three']);
  expect(editor().value).toBe('');
  expect(new FormData(screen.getByRole<HTMLFormElement>('form')).getAll('topic')).toEqual([
    'Old topic',
    'one',
    'two, three',
  ]);
});

it('keeps rejected paste text scoped to the controlled draft that is displayed', () => {
  const change = vi.fn();
  render(
    <TagsInput
      aria-label="Topics"
      defaultValue={['A']}
      inputValue="ok"
      onInputValueChange={change}
      validate={(tag) => (tag === 'bad' ? 'Choose a different topic.' : undefined)}
    />,
  );
  editor().setSelectionRange(2, 2);
  paste('\nbad');
  expect(change).toHaveBeenCalledExactlyOnceWith('ok\nbad');
  expect(editor().getAttribute('aria-invalid')).toBeNull();
  expect(
    screen.getByText(/Line 2: Choose a different topic/).closest('[aria-live]'),
  ).not.toBeNull();
});

it('rejects invalid normalization, retains the suffix and restores external FormField feedback', () => {
  const example = (feedbackIcon: boolean) => (
    <FormField
      label="Topics"
      status="warning"
      message="Review the topics."
      description="Use relevant topics."
      feedbackIcon={feedbackIcon}
    >
      <TagsInput
        defaultValue={['Original']}
        defaultInputValue="Prefix suffix"
        normalizeTag={(tag) => (tag === 'blank' ? ' ' : tag)}
        aria-describedby="author-help"
      />
    </FormField>
  );
  const { container, rerender } = render(example(true));
  editor().setSelectionRange(6, 6);
  paste('\nblank\n');
  expect(editor().value).toBe('Prefix\nblank\n suffix');
  expect(editor().selectionStart).toBe(13);
  const description = editor().getAttribute('aria-describedby')?.split(' ') ?? [];
  expect(description[0]).toBe('author-help');
  expect(description.slice(1).map((id) => document.getElementById(id)?.textContent)).toEqual([
    'Use relevant topics.',
    'Nothing added. Line 2: Each tag must contain text on a single line.',
  ]);
  expect(screen.queryByText('Review the topics.')).toBeNull();
  expect(container.querySelectorAll('.unica-form-field-feedback-glyph')).toHaveLength(1);
  rerender(example(false));
  expect(container.querySelectorAll('.unica-form-field-feedback-glyph')).toHaveLength(0);
  fireEvent.change(editor(), { target: { value: 'Revised' } });
  expect(screen.getByText('Review the topics.')).toBeTruthy();
  expect(editor().getAttribute('aria-invalid')).toBeNull();
});

it('proposes one list update and clears only the unchanged draft after confirmation', () => {
  const requested = vi.fn();
  const edited = vi.fn();
  function Owner() {
    const [value, setValue] = useState<readonly string[]>(['One']);
    const [inputValue, setInputValue] = useState('Two');
    return (
      <TagsInput
        aria-label="Topics"
        value={value}
        inputValue={inputValue}
        onInputValueChange={edited}
        onValueChange={(next) => {
          requested(next);
          setValue(next);
          setInputValue('Next draft');
        }}
      />
    );
  }
  render(<Owner />);
  fireEvent.keyDown(editor(), { key: 'Enter' });
  expect(requested).toHaveBeenCalledExactlyOnceWith(['One', 'Two']);
  expect(edited).not.toHaveBeenCalled();
  expect(editor().value).toBe('Next draft');
  expect(screen.getByRole('button', { name: 'Remove Two' })).toBeTruthy();
});

it('lets editor handlers cancel acceptance and only forwards consumer attributes to their owners', () => {
  const change = vi.fn();
  const rejected = vi.fn<(message: string) => void>();
  const { container } = render(
    <TagsInput
      aria-label="Topics"
      data-ticket="topics"
      defaultInputValue="Draft"
      onValueChange={change}
      onKeyDown={(event) => event.preventDefault()}
      onPaste={(event) => {
        event.preventDefault();
        rejected(event.clipboardData.getData('text/plain'));
      }}
    />,
  );
  fireEvent.keyDown(editor(), { key: 'Enter' });
  paste('One\nTwo');
  expect(rejected).toHaveBeenCalledExactlyOnceWith('One\nTwo');
  expect(change).not.toHaveBeenCalled();
  expect(editor().value).toBe('Draft');
  expect(editor().hasAttribute('data-ticket')).toBe(false);
  expect(container.querySelector('.unica-tags-input')?.getAttribute('data-ticket')).toBe('topics');
});

it('reports local feedback with a public custom FormField scope', () => {
  const scope: FormFieldContextValue = {
    target: 'control',
    controlId: 'custom-editor',
    size: 'm',
    status: 'neutral',
    disabled: false,
    readOnly: false,
    required: false,
    labelId: undefined,
    descriptionId: undefined,
    messageId: undefined,
    counterId: undefined,
  };
  const change = vi.fn();
  render(
    <>
      <label htmlFor={scope.controlId}>Topics</label>
      <FormFieldContext value={scope}>
        <TagsInput
          defaultInputValue={'ok\nbad'}
          onInputValueChange={change}
          validate={(value) => (value === 'bad' ? 'Choose a different topic.' : undefined)}
        />
      </FormFieldContext>
    </>,
  );
  editor().setSelectionRange(0, 6);
  paste('ok\nbad');
  expect(editor().selectionStart).toBe(6);
  expect(editor().selectionEnd).toBe(6);
  expect(change).not.toHaveBeenCalled();
  const feedbackId = editor().getAttribute('aria-describedby') ?? '';
  const message = document.getElementById(feedbackId)?.querySelector('bdi');
  expect(message?.textContent).toBe('Nothing added. Line 2: Choose a different topic.');
});

it('projects a malformed external list once and preserves prepared strings verbatim', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const change = vi.fn();
  const normalize = vi.fn((tag: string) => tag.toLowerCase());
  render(
    <form aria-label="Form">
      <TagsInput
        aria-label="Topics"
        name="topic"
        value={[' A ', ' A ', '', 'two\nlines', 'a  b']}
        normalizeTag={normalize}
        onValueChange={change}
      />
    </form>,
  );
  expect(new FormData(screen.getByRole<HTMLFormElement>('form')).getAll('topic')).toEqual([
    ' A ',
    'a  b',
  ]);
  expect(normalize).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
  expect(warn).toHaveBeenCalledTimes(1);
});

it.each([true, false])(
  'keeps external feedback on a disabled editor (fieldset: %s)',
  (fieldset) => {
    render(
      <fieldset disabled={fieldset}>
        <FormField
          label="Topics"
          status="danger"
          message="Topics are locked during transfer."
          description="Contact the collection owner."
        >
          <TagsInput disabled={!fieldset} />
        </FormField>
      </fieldset>,
    );
    expect(screen.getByText('Topics are locked during transfer.')).toBeTruthy();
    expect(editor().getAttribute('aria-invalid')).toBeNull();
    const descriptions = editor().getAttribute('aria-describedby')?.split(' ') ?? [];
    expect(descriptions.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'Contact the collection owner.',
    ]);
  },
);
