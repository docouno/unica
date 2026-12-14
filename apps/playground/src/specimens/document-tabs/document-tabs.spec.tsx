import { DocumentTabs } from '@docouno/unica';
import type { DocumentTabItem } from '@docouno/unica';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { defineComponent } from '../../workbench/types.js';
import { toggle } from '../control-props.js';
import { DocumentCloseExample } from './document-close.example.js';

const openDocuments: readonly DocumentTabItem[] = [
  { value: 'brief', label: 'Project brief', pinned: true },
  { value: 'draft', label: 'Interview notes', dirty: true },
  { value: 'questions', label: 'Interview questions' },
];

const moreDocuments: readonly DocumentTabItem[] = [
  ...openDocuments,
  { value: 'consent', label: 'Participant consent and release forms' },
  { value: 'draft-summary', label: 'First-round interview synthesis', dirty: true },
  { value: 'decisions', label: 'Decision log' },
];

export default defineComponent({
  id: 'document-tabs',
  title: 'DocumentTabs',
  category: 'Workspace',
  status: 'UI',
  componentName: 'DocumentTabs',
  summary: 'A strip for switching between open documents.',
  preview: { fitViewport: true },
  props: {
    overflow: {
      ...toggle('Content', 'Add longer titles to exercise the overflow list.'),
      demo: true,
    },
  },
  render: ({ ctx, values }) => (
    <DocumentTabs
      {...ctx.subject}
      items={values.overflow ? moreDocuments : openDocuments}
      defaultValue="draft"
    />
  ),
  code: ({ overflow }) => `<DocumentTabs
  items={${JSON.stringify(overflow ? moreDocuments : openDocuments, null, 2)}}
  defaultValue="draft"
/>`,
  cases: [
    {
      id: 'markers',
      title: 'Current, pinned and unsaved documents',
      kind: 'content',
      mode: 'live',
      caption:
        'Select a document to move the current marker. Hover the pinned brief to see its title.',
      render: ({ ctx }) => (
        <DocumentTabs {...ctx.subject} items={openDocuments} defaultValue="draft" />
      ),
    },
    {
      id: 'overflow',
      title: 'Overflow list',
      kind: 'behavior',
      mode: 'live',
      caption: 'At 360 px, open All open documents. Select a document to reveal it in the strip.',
      render: ({ ctx }) => (
        <OverlayExampleFrame ctx={ctx} title="Document overflow" height={360} modal scopePortals>
          <DocumentTabs {...ctx.subject} items={moreDocuments} defaultValue="draft" />
        </OverlayExampleFrame>
      ),
    },
  ],
  compositions: [
    {
      id: 'documents',
      title: 'Confirm before closing an edited document',
      mode: 'live',
      caption:
        'Close the unsaved interview notes. Keep editing to return to the tab, or discard to open the next document.',
      render: ({ ctx }) => (
        <OverlayExampleFrame ctx={ctx} title="Open documents" height={360} modal>
          <DocumentCloseExample ctx={ctx} />
        </OverlayExampleFrame>
      ),
      code: `import { useRef, useState } from 'react';
import { Button, DocumentTabs, Modal, ModalContent, ModalFooter, ModalHeader, ModalTitle } from '@docouno/unica';

const initial = [
  { value: 'brief', label: 'Project brief', pinned: true },
  { value: 'notes', label: 'Interview notes', dirty: true },
  { value: 'summary', label: 'Interview synthesis' },
];

export function ConfirmDocumentClose() {
  const [session, setSession] = useState({ items: initial, current: 'notes' });
  const [pending, setPending] = useState(null);
  const nav = useRef(null);
  const keep = useRef(null);
  const returnFocus = useRef(null);

  function remove(value) {
    setSession(({ items, current }) => {
      const index = items.findIndex((item) => item.value === value);
      const neighbor = items[index + 1] ?? items[index - 1];
      return {
        items: items.filter((item) => item.value !== value),
        current: current === value ? neighbor?.value ?? null : current,
      };
    });
  }

  function close(value) {
    if (!session.items.find((item) => item.value === value)?.dirty) {
      remove(value);
      return true;
    }
    returnFocus.current = nav.current?.ownerDocument.activeElement;
    return new Promise((resolve) => setPending({ value, resolve }));
  }

  function answer(confirmed) {
    if (!pending) return;
    if (confirmed) {
      returnFocus.current = nav.current;
      remove(pending.value);
    }
    setPending(null);
    pending.resolve(confirmed);
  }

  return (
    <>
      <DocumentTabs ref={nav} items={session.items} value={session.current}
        onValueChange={(current) => setSession((previous) => ({ ...previous, current }))}
        onCloseRequest={close} />
      <Modal open={pending !== null} onOpenChange={(open) => { if (!open) answer(false); }}>
        <ModalContent role="alertdialog" initialFocus={keep} returnFocus={returnFocus}>
          <ModalHeader><ModalTitle>Close without saving?</ModalTitle></ModalHeader>
          <ModalFooter>
            <Button ref={keep} variant="secondary" onClick={() => answer(false)}>Keep editing</Button>
            <Button tone="danger" onClick={() => answer(true)}>Discard and close</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
}`,
    },
  ],
});
