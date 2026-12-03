import { useState } from 'react';
import type { JSX } from 'react';
import {
  Autocomplete,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@docouno/unica';

const suggestionOptions = Array.from({ length: 24 }, (_, index) => ({
  value: `entry#${index + 1}`,
  label: `Entry ${index + 1}`,
}));

export default function EditablePickerLayer(): JSX.Element {
  const [showEditor, setShowEditor] = useState(true);
  const [removeFirst, setRemoveFirst] = useState(false);
  const [cancelEscape, setCancelEscape] = useState(false);
  const [cancelInput, setCancelInput] = useState(false);
  const [phase, setPhase] = useState('ready');
  const [accepted, setAccepted] = useState<string[]>([]);
  const [submits, setSubmits] = useState(0);
  return (
    <Drawer>
      <DrawerTrigger>Edit suggestions</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Suggestion settings</DrawerTitle>
          <DrawerClose />
        </DrawerHeader>
        <DrawerBody data-testid="drawer-scroll">
          <form
            id="drawer-suggestions-form"
            onSubmit={(event) => {
              event.preventDefault();
              setSubmits((count) => count + 1);
            }}
          >
            <input aria-label="Required context" required defaultValue="context" />
            {showEditor && (
              <Autocomplete
                aria-label="Drawer suggestions"
                id="drawer-suggestions"
                name="suggestions"
                options={removeFirst ? suggestionOptions.slice(1) : suggestionOptions}
                clearable={false}
                defaultValue="Entry"
                loading={phase === 'loading'}
                searchError={phase === 'error' ? 'The directory is offline.' : undefined}
                onRetry={() => setPhase('loading')}
                onKeyDown={(event) => {
                  if (cancelEscape && event.key === 'Escape') {
                    event.preventDefault();
                  }
                }}
                onInput={(event) => {
                  if (cancelInput) {
                    event.preventDefault();
                  }
                }}
                onValueChange={(next) => setAccepted((before) => [...before, next])}
              />
            )}
            <button type="button">Next control</button>
            <div style={{ blockSize: 720 }} />
          </form>
          <div hidden>
            <button type="button" id="remove-first" onClick={() => setRemoveFirst(true)}>
              Remove first result
            </button>
            <button type="button" id="hide-editor" onClick={() => setShowEditor(false)}>
              Hide editor
            </button>
            <button
              type="button"
              id="veto-escape"
              onClick={() => setCancelEscape((before) => !before)}
            >
              Toggle Escape veto
            </button>
            <button type="button" id="veto-input" onClick={() => setCancelInput(true)}>
              Reject native input
            </button>
            <button type="button" id="lookup-error" onClick={() => setPhase('error')}>
              Report a lookup error
            </button>
            <button type="button" id="lookup-ready" onClick={() => setPhase('ready')}>
              Return lookup results
            </button>
          </div>
        </DrawerBody>
        <DrawerFooter>
          <button type="submit" form="drawer-suggestions-form">
            Save suggestions
          </button>
          <output data-testid="drawer-submissions">{submits}</output>
          <output data-testid="drawer-values">{JSON.stringify(accepted)}</output>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
