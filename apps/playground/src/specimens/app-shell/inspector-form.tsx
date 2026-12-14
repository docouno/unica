import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellStage,
  Box,
  Button,
  Input,
  PropertyRow,
  SettingsRow,
  Stack,
  Text,
} from '@docouno/unica';
import type { AppShellPanel, AppShellPresentation } from '@docouno/unica';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import type { PreviewContext } from '../../workbench/types.js';

function firstInvalid(form: HTMLFormElement): HTMLInputElement | undefined {
  const InputElement = form.ownerDocument.defaultView!.HTMLInputElement;
  return Array.from(form.elements).find(
    (field): field is HTMLInputElement =>
      field instanceof InputElement && field.willValidate && !field.validity.valid,
  );
}

/** A form owner can reveal its first invalid editor across a responsive inspector. */
export function InspectorFormExample({
  allowAutomaticReveal = true,
  subject,
}: {
  readonly allowAutomaticReveal?: boolean;
  readonly subject?: PreviewContext['subject'];
}): ReactElement {
  const id = useId();
  const shellRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const mode = useRef<AppShellPresentation | null>(null);
  const pending = useRef<HTMLInputElement | null>(null);
  const [collapsed, setCollapsed] = useState(true);
  const [panel, setPanel] = useState<AppShellPanel | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  // A new interaction supersedes any focus transfer still waiting for the panel.
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) {
      return;
    }
    const doc = shell.ownerDocument;
    function cancel(): void {
      pending.current = null;
    }
    const checkFocus = (event: FocusEvent): void => {
      if (!event.composedPath().includes(shell)) {
        cancel();
      }
    };
    doc.addEventListener('pointerdown', cancel, true);
    doc.addEventListener('keydown', cancel, true);
    doc.addEventListener('input', cancel, true);
    doc.addEventListener('focusin', checkFocus, true);
    doc.defaultView?.addEventListener('blur', cancel);
    return () => {
      doc.removeEventListener('pointerdown', cancel, true);
      doc.removeEventListener('keydown', cancel, true);
      doc.removeEventListener('input', cancel, true);
      doc.removeEventListener('focusin', checkFocus, true);
      doc.defaultView?.removeEventListener('blur', cancel);
    };
  }, []);

  function reveal(mode: AppShellPresentation | null): void {
    const field = pending.current;
    const form = formRef.current;
    if (
      !field?.isConnected ||
      !form ||
      !form.ownerDocument.hasFocus() ||
      firstInvalid(form) !== field
    ) {
      pending.current = null;
      return;
    }
    const inInspector = field === codeRef.current;
    if (inInspector && mode === 'dock-collapsed') {
      setCollapsed(false);
    } else if (inInspector && mode === 'drawer-closed') {
      setPanel('inspector');
    } else if (!inInspector && mode === 'drawer-open') {
      setPanel(null);
    } else if (mode) {
      pending.current = null;
      field.focus();
    }
  }

  function correct(form: HTMLFormElement, automatic: boolean): void {
    const field = firstInvalid(form);
    if (!field) {
      return;
    }
    setError(field === codeRef.current ? 'Reference code' : 'Title');
    setSaved('');
    pending.current = null;
    if (
      field !== codeRef.current ||
      !automatic ||
      allowAutomaticReveal ||
      mode.current === 'drawer-open' ||
      mode.current === 'dock-open'
    ) {
      pending.current = field;
      reveal(mode.current);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      correct(form, true);
      return;
    }
    const values = new FormData(form);
    const title = values.get('title');
    const code = values.get('code');
    if (typeof title !== 'string' || typeof code !== 'string') {
      return;
    }
    pending.current = null;
    setError('');
    setSaved(`Saved ${title} (${code}).`);
    setPanel(null);
  }

  return (
    <AppShell {...subject} ref={shellRef} scrollMode="contained" style={{ blockSize: 400 }}>
      <AppShellStage
        canvasAs="section"
        canvasLabel="Document metadata"
        inspectorCollapsed={collapsed}
        onInspectorCollapsedChange={setCollapsed}
        compactPanel={panel}
        onCompactPanelChange={setPanel}
        header={<AppShellHeader>Document metadata</AppShellHeader>}
        inspector={
          <AppShellAside
            title="Publishing details"
            onPresentationChange={(next) => {
              mode.current = next;
              if (pending.current) {
                reveal(next);
              }
            }}
          >
            <PropertyRow
              label="Reference code"
              description={
                error === 'Reference code'
                  ? 'Enter a reference code to publish.'
                  : 'Use a stable code for published references.'
              }
              descriptionId={`${id}-code-help`}
              controlId={`${id}-code`}
            >
              <Input
                id={`${id}-code`}
                aria-describedby={`${id}-code-help`}
                ref={codeRef}
                form={id}
                name="code"
                required
                status={error === 'Reference code' ? 'danger' : 'neutral'}
              />
            </PropertyRow>
            <Button form={id} type="submit" size="s">
              Save metadata
            </Button>
          </AppShellAside>
        }
      >
        <Box padding={16}>
          <form id={id} ref={formRef} noValidate onSubmit={submit}>
            <Stack gap={16}>
              <SettingsRow
                label="Title"
                controlId={`${id}-title`}
                descriptionId={`${id}-title-help`}
                description={error === 'Title' && 'Enter a title to publish.'}
              >
                <Input
                  id={`${id}-title`}
                  aria-describedby={error === 'Title' ? `${id}-title-help` : undefined}
                  name="title"
                  required
                  defaultValue="Design notes"
                  status={error === 'Title' ? 'danger' : 'neutral'}
                />
              </SettingsRow>
              <Text as="p" role="status" size="body-s" color={error ? 'danger' : 'secondary'}>
                {error
                  ? `${error} is required.`
                  : saved || 'A reference code is required before publishing.'}
              </Text>
              {error && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => formRef.current && correct(formRef.current, false)}
                >
                  Correct {error}
                </Button>
              )}
              <Button type="submit">Publish document</Button>
            </Stack>
          </form>
        </Box>
      </AppShellStage>
    </AppShell>
  );
}
