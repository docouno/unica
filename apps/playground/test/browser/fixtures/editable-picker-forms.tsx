import { startTransition, useRef, useState } from 'react';
import type { FormEvent, JSX } from 'react';
import { flushSync } from 'react-dom';
import { Combobox, FormField } from '@docouno/unica';
import type { ListboxItem } from '@docouno/unica';

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: '', label: 'Unassigned ID' },
  { value: 'twin', label: 'Alpha' },
] as const satisfies readonly ListboxItem[];
const renamedOptions = options.map((option) =>
  option.value === 'a' ? { ...option, label: 'Alpha renamed' } : option,
);

function preventSubmit(event: FormEvent<HTMLFormElement>): void {
  event.preventDefault();
}

function IndependentAuthority(): JSX.Element {
  const form = useRef<HTMLFormElement>(null);
  const [id, setId] = useState<string | null>('a');
  const [draft, setDraft] = useState('');
  const [policy, setPolicy] = useState('both');
  const [trace, setTrace] = useState<unknown[]>([]);

  function record(phase: string, proposal: string | null): void {
    const entries = new FormData(form.current!).getAll('controlled');
    setTrace((before) => [...before, { phase, proposal, entries }]);
  }

  return (
    <form ref={form} id="authority-form" onSubmit={preventSubmit}>
      <label>
        Owner response
        <select value={policy} onChange={(event) => setPolicy(event.currentTarget.value)}>
          <option value="both">Accept both</option>
          <option value="neither">Veto both</option>
          <option value="id">Accept ID only</option>
          <option value="draft">Accept draft only</option>
          <option value="remap">Remap Beta to Alpha</option>
          <option value="defer-id">Accept ID in a transition</option>
          <option value="defer-draft">Accept draft in a transition</option>
        </select>
      </label>
      <Combobox
        aria-label="Controlled selection"
        name="controlled"
        value={id}
        inputValue={draft}
        options={options}
        onValueChange={(next) => {
          record('ID', next);
          if (policy === 'defer-id') {
            startTransition(() => setId(next));
          } else if (policy !== 'neither' && policy !== 'draft') {
            flushSync(() => setId(policy === 'remap' && next === 'b' ? 'a' : next));
          }
        }}
        onInputValueChange={(next) => {
          record('draft', next);
          if (policy === 'defer-draft') {
            startTransition(() => setDraft(next));
          } else if (policy !== 'neither' && policy !== 'id') {
            flushSync(() => setDraft(next));
          }
        }}
      />
      <output data-testid="authority-trace">{JSON.stringify(trace)}</output>
    </form>
  );
}

function MixedAuthority(): JSX.Element {
  const [id, setId] = useState<string | null>('a');
  const [acceptNext, setAcceptNext] = useState(false);

  return (
    <form id="mixed-form" onSubmit={preventSubmit}>
      <button
        type="button"
        id="mixed-accept"
        onClick={() => setAcceptNext((before) => !before)}
        hidden
      >
        Toggle ID acceptance
      </button>
      <Combobox
        aria-label="Local draft"
        name="mixed"
        options={options}
        value={id}
        onValueChange={(next) => {
          if (next === null || acceptNext) {
            flushSync(() => setId(next));
          }
        }}
      />
    </form>
  );
}

export default function EditablePickerForms(): JSX.Element {
  const [catalogAvailable, setCatalogAvailable] = useState(true);
  const [renamed, setRenamed] = useState(false);
  const [reads, setReads] = useState<unknown[]>([]);
  const editor = useRef<HTMLInputElement>(null);

  function recordRead(axis: string, proposal: string | null): void {
    const node = editor.current!;
    const entries = [...new FormData(node.form!)];
    const text = node.value;
    setReads((before) => [...before, { axis, proposal, text, entries }]);
  }

  return (
    <>
      <button
        type="button"
        id="unavailable-catalog"
        onClick={() => setCatalogAvailable(false)}
        hidden
      >
        Remove catalog
      </button>
      <button type="button" id="rename-option" onClick={() => setRenamed(true)} hidden>
        Rename previously selected option
      </button>
      <form id="chosen-form" onSubmit={preventSubmit}>
        <input aria-label="Earlier constraint" pattern="ok" defaultValue="ok" />
        <FormField label="Optional team" description="Choose a team from the directory.">
          <Combobox
            ref={editor}
            name="team"
            defaultValue="a"
            options={catalogAvailable ? (renamed ? renamedOptions : options) : []}
            searchError={catalogAvailable ? undefined : 'The directory did not respond.'}
            onValueChange={(next) => recordRead('id', next)}
            onInputValueChange={(next) => recordRead('draft', next)}
          />
        </FormField>
        <button type="submit">Save team</button>
        <button type="reset">Reset team</button>
        <output data-testid="native-callback-reads">{JSON.stringify(reads)}</output>
      </form>

      <form id="draft-form" onSubmit={preventSubmit}>
        <Combobox
          aria-label="Unconfirmed team"
          defaultInputValue="Beta"
          name="draft"
          options={options}
        />
      </form>

      <form id="external-form" onSubmit={preventSubmit}>
        <button type="submit">Save external</button>
        <button type="reset">Reset external</button>
      </form>
      <label htmlFor="external-editor">External required team</label>
      <Combobox
        id="external-editor"
        name="external"
        form="external-form"
        required
        options={options}
      />

      <form id="availability-form" onSubmit={preventSubmit}>
        <fieldset disabled>
          <legend>
            <Combobox
              aria-label="First legend team"
              name="legend"
              defaultValue="a"
              options={options}
            />
          </legend>
          <Combobox
            aria-label="Disabled team"
            required
            name="disabled"
            defaultValue="b"
            options={options}
          />
        </fieldset>
        <Combobox
          aria-label="Read-only team"
          readOnly
          required
          name="read-only"
          defaultValue="b"
          options={options}
        />
        <Combobox
          aria-label="Read-only draft"
          readOnly
          required
          name="read-only-draft"
          defaultInputValue="Beta"
          options={options}
        />
      </form>
      <IndependentAuthority />
      <MixedAuthority />
    </>
  );
}
