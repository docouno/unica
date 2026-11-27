import {
  ContextMenu,
  MenuContent,
  MenuItem,
  ContextMenuTrigger,
  FormField,
  TagsInput,
} from '@docouno/unica';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';

type Mode = 'local' | 'list' | 'draft' | 'both';
type Observation = readonly [string, unknown, readonly FormDataEntryValue[]];

function AuthorityForm({ mode }: { readonly mode: Mode }): ReactElement {
  const [values, setValues] = useState<readonly string[]>(['A', 'B']);
  const [input, setInput] = useState('');
  const [decision, setDecision] = useState('accept');
  const [holdDraft, setHoldDraft] = useState(false);
  const [busy, setBusy] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [required, setRequired] = useState(true);
  const [maxTags, setMaxTags] = useState(4);
  const [owner, setOwner] = useState<string>(mode);
  const [external, setExternal] = useState(false);
  const [last, setLast] = useState<readonly string[]>([]);
  const [log, setLog] = useState<readonly Observation[]>([]);
  const controlled = mode === 'list' || mode === 'both';
  const controlledDraft = mode === 'draft' || mode === 'both';
  const list = controlled ? { value: values } : { defaultValue: values };
  const draft = controlledDraft
    ? { inputValue: input }
    : { defaultInputValue: mode === 'local' ? 'Initial draft' : '' };
  const record = (type: string, next: unknown): void => {
    const current = document.getElementById(owner) as HTMLFormElement;
    const data = new FormData(current).getAll('tag');
    setLog((previous) => [...previous, [type, next, data]]);
  };
  const field = (
    <FormField
      controlId={`${mode}-editor`}
      label={`Tags ${mode}`}
      required={required}
      status="warning"
      message="Review approved topics."
      description="Separate topics with a new line."
      counter="External note"
    >
      <TagsInput
        {...list}
        {...draft}
        form={owner}
        name="tag"
        loading={busy}
        readOnly={readOnly}
        maxTags={maxTags}
        normalizeTag={(tag) => (tag === 'blank' ? ' ' : tag)}
        validate={(tag) => (tag === 'bad' ? 'Choose a different topic.' : undefined)}
        onValueChange={(next) => {
          record('list', next);
          if (!controlled) {
            return;
          }
          setLast(next);
          if (decision === 'accept' || decision === 'accept-and-load') {
            setValues(next);
          } else if (decision === 'flush' || decision === 'replace') {
            flushSync(() => {
              setValues(next);
              if (decision === 'replace') {
                setInput('New owner draft');
              }
            });
            record('flushed', next);
          }
          if (decision === 'accept-and-load' || decision === 'decline-and-load') {
            setBusy(true);
          }
        }}
        onInputValueChange={(next) => {
          record('draft', next);
          if (controlledDraft && !holdDraft) {
            setInput(next);
          }
        }}
      />
    </FormField>
  );
  return (
    <section aria-label={`Authority ${mode}`}>
      <form
        id={mode}
        aria-label={`Form ${mode}`}
        onSubmit={(event) => {
          event.preventDefault();
          record('submit', null);
        }}
      >
        <label>
          Subject <input name="tag" defaultValue="subject" />
        </label>
        {external ? null : field}
        <label>
          After editor <input />
        </label>
        <button type="submit">Send</button>
      </form>
      {external ? field : null}
      <form id={`${mode}-external`} aria-label={`External form ${mode}`} />
      <div>
        <button type="button" onClick={() => setDecision('accept')}>
          Accept
        </button>
        <button type="button" onClick={() => setDecision('ignore')}>
          Decline
        </button>
        <button type="button" onClick={() => setDecision('accept-and-load')}>
          Commit and load
        </button>
        <button type="button" onClick={() => setDecision('decline-and-load')}>
          Decline and load
        </button>
        <button type="button" onClick={() => setDecision('flush')}>
          Commit inside callback
        </button>
        <button type="button" onClick={() => setDecision('replace')}>
          Commit and replace draft
        </button>
        <button type="button" onClick={() => setValues(last)}>
          Apply later
        </button>
        <button type="button" onClick={() => setValues(['B', 'A'])}>
          Reorder
        </button>
        <button type="button" onClick={() => setValues(['B'])}>
          Keep only B
        </button>
        <button type="button" onClick={() => setInput('')}>
          Clear owned draft
        </button>
        <button type="button" onClick={() => setHoldDraft((value) => !value)}>
          Hold owned draft
        </button>
        <button type="button" onClick={() => setBusy((value) => !value)}>
          Toggle loading
        </button>
        <button type="button" onClick={() => setReadOnly((value) => !value)}>
          Toggle read only
        </button>
        <button type="button" onClick={() => setRequired((value) => !value)}>
          Toggle required
        </button>
        <button type="button" onClick={() => setMaxTags((value) => (value === 2 ? 4 : 2))}>
          Toggle capacity
        </button>
        <button type="button" onClick={() => setOwner(`${mode}-external`)}>
          Change form owner
        </button>
        <button type="button" onClick={() => setExternal((value) => !value)}>
          Move outside form
        </button>
      </div>
      <output>{JSON.stringify(log)}</output>
    </section>
  );
}

function Geometry(): ReactElement {
  const [busy, setBusy] = useState(false);
  return (
    <section aria-label="Geometry">
      <div
        data-testid="measure-field"
        style={{ inlineSize: '25ch', fontFamily: 'var(--font-family-base)' }}
      >
        <TagsInput
          aria-label="Localized topics"
          messages={{ add: 'Empfänger zur Einladung hinzufügen' }}
          defaultInputValue="Start"
          loading={busy}
          variant="ghost"
        />
      </div>
      <button type="button" onClick={() => setBusy((value) => !value)}>
        Pause geometry
      </button>
    </section>
  );
}

export default function TagsInputFixture(): ReactElement {
  const [fieldsetDisabled, setFieldsetDisabled] = useState(true);
  const [implicitMode, setImplicitMode] = useState<'editable' | 'readOnly' | 'disabled'>(
    'editable',
  );
  return (
    <>
      <form
        aria-label="Implicit form"
        onSubmit={(event) => {
          event.preventDefault();
          event.currentTarget.dataset.submits = String(
            Number(event.currentTarget.dataset.submits ?? 0) + 1,
          );
        }}
      >
        <label>
          Implicit subject <input name="subject" />
        </label>
        <TagsInput
          aria-label="Implicit tags"
          name="tag"
          defaultValue={['A']}
          readOnly={implicitMode === 'readOnly'}
          disabled={implicitMode === 'disabled'}
        />
      </form>
      <button type="button" onClick={() => setImplicitMode('readOnly')}>
        Read only implicit
      </button>
      <button type="button" onClick={() => setImplicitMode('disabled')}>
        Disable implicit
      </button>
      {(['local', 'list', 'draft', 'both'] as const).map((mode) => (
        <AuthorityForm mode={mode} key={mode} />
      ))}
      <form aria-label="Fieldset form">
        <fieldset disabled={fieldsetDisabled}>
          <legend>
            Available in legend{' '}
            <TagsInput aria-label="Legend topics" name="legend" defaultValue={['In legend']} />
          </legend>
          <TagsInput aria-label="Body topics" name="body" defaultValue={['In body']} />
        </fieldset>
        <button type="button" onClick={() => setFieldsetDisabled((value) => !value)}>
          Toggle fieldset
        </button>
      </form>
      <form aria-label="Validation order" onSubmit={(event) => event.preventDefault()}>
        <label>
          Required before <input required />
        </label>
        <TagsInput aria-label="Required topics" required />
        <label>
          Required after <input required />
        </label>
        <button type="submit">Send ordered form</button>
      </form>
      <Geometry />
      <ContextMenu longPress>
        <ContextMenuTrigger>
          <div aria-label="Context area">
            <TagsInput
              aria-label="Selectable topics"
              defaultValue={['Selectable value']}
              disabled
            />
            <div data-testid="context-background" style={{ padding: 12 }}>
              Context background
            </div>
          </div>
        </ContextMenuTrigger>
        <MenuContent aria-label="Topic actions">
          <MenuItem>Topic action</MenuItem>
        </MenuContent>
      </ContextMenu>
    </>
  );
}
