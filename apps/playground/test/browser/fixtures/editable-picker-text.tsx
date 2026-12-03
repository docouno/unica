import { useRef, useState } from 'react';
import type { JSX } from 'react';
import { flushSync } from 'react-dom';
import { Autocomplete, FormField } from '@docouno/unica';
import type { AutocompleteOption } from '@docouno/unica';

const recentTitles = [
  { value: 'release', label: 'Release notes' },
  { value: 'callout', label: 'Callout', insertText: '/callout', shortcut: '/callout' },
  { value: 'code', label: 'Code block', insertText: '/code', shortcut: '/code' },
] as const satisfies readonly AutocompleteOption[];

const replacements = [
  { value: 'short', label: 'Short insertion', insertText: 'A\r\nB' },
  { value: 'long', label: 'Long insertion', insertText: '123456' },
  { value: 'empty', label: 'Empty insertion', insertText: '' },
  { value: 'punctuation', label: 'Punctuation insertion', insertText: '!' },
] as const satisfies readonly AutocompleteOption[];

export default function EditablePickerText(): JSX.Element {
  const form = useRef<HTMLFormElement>(null);
  const constraintForm = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState('Release notes');
  const [veto, setVeto] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [trace, setTrace] = useState<unknown[]>([]);

  function record(event: string, detail: string | AutocompleteOption, constrained = false): void {
    const entries = constrained
      ? new FormData(constraintForm.current!).getAll('constraint')
      : new FormData(form.current!).getAll('title');
    setTrace((before) => [...before, { event, detail, entries }]);
  }

  return (
    <>
      <form ref={form} id="title-form" onSubmit={(event) => event.preventDefault()}>
        <button type="submit">Save title</button>
        <button type="reset">Reset title form</button>
      </form>
      <button type="button" id="veto-text" hidden onClick={() => setVeto((before) => !before)}>
        Toggle text veto
      </button>
      <button
        type="button"
        id="error-text"
        hidden
        onClick={() => setSearchError((before) => !before)}
      >
        Toggle suggestions error
      </button>
      <FormField label="Document title">
        <Autocomplete
          name="title"
          form="title-form"
          value={value}
          options={recentTitles}
          filter={false}
          browsable
          searchError={searchError ? 'Recent titles are offline.' : undefined}
          onValueChange={(next) => {
            record('value', next);
            if (!veto) {
              flushSync(() => setValue(next));
            }
          }}
          onSelect={(option) => record('select', option)}
        />
      </FormField>
      <output data-testid="title-trace">{JSON.stringify(trace)}</output>

      <form ref={constraintForm} id="constraint-form" onSubmit={(event) => event.preventDefault()}>
        <Autocomplete
          aria-label="Constrained text"
          name="constraint"
          defaultValue="Valid"
          options={replacements}
          filter={false}
          required
          minLength={3}
          maxLength={5}
          pattern="[A-Za-z0-9]+"
          onValueChange={(next) => record('constraint value', next, true)}
          onSelect={(option) => record('constraint select', option, true)}
        />
        <button type="submit">Save constrained text</button>
      </form>
    </>
  );
}
