import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { CheckIcon, PencilSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react/ssr';
import {
  AppShell,
  AppShellHeader,
  AppShellStage,
  Button,
  Icon,
  Input,
  StickyActionBar,
  Text,
} from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';
import type { StickyActionBarState } from '@docouno/unica';
import '../shared/workspace-studies.css';
import './save.example.css';

type Subject = PreviewProps['ctx']['subject'];

export function SaveBar({
  state,
  subject,
  onDiscard,
  onSave,
  form,
}: {
  readonly subject: Subject;
  readonly state: StickyActionBarState;
  readonly onDiscard?: () => void;
  readonly onSave?: () => void;
  readonly form?: string;
}): ReactElement {
  const saving = state === 'saving';
  const clean = state === 'clean';
  return (
    <StickyActionBar
      {...subject}
      state={state}
      aria-label="Document changes"
      actions={
        <>
          <Button
            size="s"
            variant="ghost"
            tone="neutral"
            disabled={clean || saving}
            onClick={onDiscard}
          >
            Discard
          </Button>
          <Button
            size="s"
            disabled={clean}
            loading={saving}
            type={form ? 'submit' : 'button'}
            form={form}
            onClick={onSave}
          >
            {state === 'error' ? 'Retry save' : 'Save changes'}
          </Button>
        </>
      }
    >
      <div className="workspace-save-message" role="status">
        <Icon
          usage="slot"
          icon={clean ? CheckIcon : state === 'error' ? WarningCircleIcon : PencilSimpleIcon}
        />
        <bdi>
          {
            {
              clean: 'All changes saved',
              dirty: 'Unsaved changes',
              saving: 'Saving changes…',
              error: 'Could not save. Your changes are still here.',
            }[state]
          }
        </bdi>
      </div>
    </StickyActionBar>
  );
}

export function SaveExample({ ctx }: PreviewProps): ReactElement {
  const [state, setState] = useState<StickyActionBarState>('dirty');
  const fail = ctx.story?.controls.fail === true;
  const pendingSave = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pendingSave.current), []);
  const [saved, setSaved] = useState('Research workspace');
  const [draft, setDraft] = useState('Field research workspace');
  const field = useRef<HTMLInputElement>(null);

  const formId = useId();

  function save(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (pendingSave.current !== undefined || state === 'clean') {
      return;
    }
    if (fail) {
      ctx.story?.setControl('fail', false);
    }
    const doc = event.currentTarget.ownerDocument;
    const trigger = (event.nativeEvent as SubmitEvent).submitter;
    setState('saving');
    pendingSave.current = window.setTimeout(() => {
      pendingSave.current = undefined;
      if (fail) {
        setState('error');
        return;
      }
      const restoreFocus = trigger && doc.activeElement === trigger;
      setSaved(draft);
      setState('clean');
      if (restoreFocus) {
        window.requestAnimationFrame(() => {
          if (doc.activeElement === doc.body || doc.activeElement === trigger) {
            field.current?.focus();
          }
        });
      }
    }, 700);
  }

  return (
    <AppShell scrollMode="contained" style={{ blockSize: 272 }}>
      <AppShellStage
        canvasAs="section"
        canvasLabel="Workspace settings"
        header={<AppShellHeader>Workspace settings</AppShellHeader>}
      >
        <form id={formId} onSubmit={save} className="workspace-study-column workspace-save-form">
          <label>
            Workspace name
            <Input
              ref={field}
              dir="auto"
              size="m"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setState(event.target.value === saved ? 'clean' : 'dirty');
              }}
              name="workspaceName"
              readOnly={state === 'saving'}
            />
          </label>
          <Text as="p" size="body-s" color="secondary">
            Shown on workspace invitations.
          </Text>
        </form>
        <SaveBar
          subject={ctx.subject}
          state={state}
          form={formId}
          onDiscard={() => {
            setDraft(saved);
            setState('clean');
            field.current?.focus();
          }}
        />
      </AppShellStage>
    </AppShell>
  );
}
