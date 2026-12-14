import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { defineComponent } from '../../workbench/types.js';
import { choice, eventProp } from '../control-props.js';
import { SaveBar, SaveExample } from './save.example.js';

const states = [
  { id: 'dirty', title: 'Unsaved changes' },
  { id: 'saving', title: 'Saving' },
  { id: 'error', title: 'Save failed' },
  { id: 'clean', title: 'Saved' },
] as const;

export default defineComponent({
  id: 'sticky-action-bar',
  title: 'StickyActionBar',
  category: 'Workspace',
  status: 'UI',
  componentName: 'StickyActionBar',
  summary: 'A summary and actions that stay within reach while a form scrolls.',
  preview: { fitViewport: true },
  props: {
    state: choice(
      'Feedback',
      'Choose the save status displayed by the bar.',
      ['dirty', 'saving', 'error', 'clean'],
      'dirty',
    ),
    save: { ...eventProp('Invoked by the sample Save action.', 'save'), demo: true },
    discard: { ...eventProp('Invoked by the sample Discard action.', 'discard'), demo: true },
  },
  render: ({ ctx, values }) => (
    <SaveBar
      subject={ctx.subject}
      state={values.state}
      onDiscard={ctx.action('discard')}
      onSave={ctx.action('save')}
    />
  ),
  code: ({ state }) => `<StickyActionBar state="${state}" aria-label="Document changes"
  actions={
    <Button type="submit" disabled={${state === 'clean'}} loading={${state === 'saving'}}>
      ${state === 'error' ? 'Retry save' : 'Save changes'}
    </Button>
  }>
  <span role="status">${
    {
      clean: 'All changes saved',
      dirty: 'Unsaved changes',
      saving: 'Saving changes…',
      error: 'Could not save. Your changes are still here.',
    }[state]
  }</span>
</StickyActionBar>`,
  cases: states.map(({ id, title }) => ({
    id,
    title,
    kind: 'content' as const,
    mode: 'pinned' as const,
    render: ({ ctx }) => (
      <div inert>
        <SaveBar subject={ctx.subject} state={id} />
      </div>
    ),
  })),
  compositions: [
    {
      id: 'save',
      title: 'Save, discard and retry',
      mode: 'live',
      caption:
        'Edit the workspace name. Save or discard the draft, or simulate a failed save and retry.',
      controls: { fail: { kind: 'boolean', label: 'Simulate a save failure', default: false } },
      reset: true,
      render: ({ ctx }) => (
        <OverlayExampleFrame ctx={ctx} title="Workspace settings" height={272} modal>
          <SaveExample ctx={ctx} />
        </OverlayExampleFrame>
      ),
      code: `import { useRef, useState } from 'react';
import { Button, Input, Stack, StickyActionBar } from '@docouno/unica';

export function WorkspaceNameForm({ saveName }) {
  const [saved, setSaved] = useState('Research workspace');
  const [draft, setDraft] = useState(saved);
  const [state, setState] = useState('clean');
  const input = useRef(null);
  const pending = useRef(false);

  async function save(event) {
    event.preventDefault();
    if (pending.current || draft === saved) return;
    pending.current = true;
    const submitter = event.nativeEvent.submitter;
    setState('saving');
    try {
      await saveName(draft);
      setSaved(draft);
      setState('clean');
      if (submitter?.ownerDocument.activeElement === submitter) input.current?.focus();
    } catch {
      setState('error');
    } finally {
      pending.current = false;
    }
  }

  return (
    <form onSubmit={save}>
      <Stack gap={12}>
        <label>
          Workspace name
          <Input ref={input} value={draft} readOnly={state === 'saving'} onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            setState(next === saved ? 'clean' : 'dirty');
          }} />
        </label>
        <StickyActionBar aria-label="Workspace changes" state={state} actions={<>
          <Button variant="ghost" disabled={state === 'clean' || state === 'saving'}
            onClick={() => { setDraft(saved); setState('clean'); input.current?.focus(); }}>
            Discard
          </Button>
          <Button type="submit" disabled={state === 'clean'} loading={state === 'saving'}>
            {state === 'error' ? 'Retry save' : 'Save changes'}
          </Button>
        </>}>
          <span role="status">{{
            clean: 'Saved', dirty: 'Unsaved changes', saving: 'Saving…', error: 'Could not save.',
          }[state]}</span>
        </StickyActionBar>
      </Stack>
    </form>
  );
}`,
    },
  ],
});
