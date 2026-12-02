import {
  AppShell,
  AppShellStage,
  AppShellTopRail,
  Box,
  Button,
  DocumentTabs,
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  Text,
  Title,
} from '@docouno/unica';
import type { DocumentTabItem } from '@docouno/unica';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { ResearchCanvas } from './app-shell.examples.js';
import type { PreviewProps } from '../../workbench/types.js';

const documents: readonly DocumentTabItem[] = [
  { value: 'brief', label: 'Project brief', pinned: true },
  {
    value: 'interviews',
    label: 'Interviews and participant consent for the next workshop',
    dirty: true,
  },
  { value: 'summary', label: 'Interview synthesis' },
  { value: 'decisions', label: 'Decision log' },
  { value: 'launch', label: 'Launch checklist' },
  { value: 'roadmap', label: 'Next-quarter roadmap' },
  { value: 'notes', label: 'Field notes' },
  { value: 'archive', label: 'Archive', dirty: true },
];

function Workspace({
  empty = false,
  ctx,
}: PreviewProps & { readonly empty?: boolean }): ReactElement {
  const [items, setItems] = useState(empty ? [] : documents);
  const [value, select] = useState<string | null>(empty ? null : 'interviews');
  const [pending, setPending] = useState<DocumentTabItem>();
  const sequence = useRef(0);
  const nav = useRef<HTMLElement>(null);
  const safeAction = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement>(null);
  const resolveRequest = useRef<((accepted: boolean) => void) | null>(null);

  useEffect(() => () => resolveRequest.current?.(false), []);

  function add(): string {
    sequence.current += 1;
    const key = `draft-${sequence.current}`;
    const label = empty && sequence.current === 1 ? 'Untitled' : `Untitled ${sequence.current}`;
    setItems((open) => [...open, { value: key, label }]);
    select(key);
    return key;
  }

  function remove(key: string): void {
    // The pinned brief stays first in this workspace's list.
    const index = items.findIndex((item) => item.value === key);
    const remaining = items.filter((item) => item.value !== key);
    setItems(remaining);
    if (value === key) {
      select(remaining[index]?.value ?? remaining[index - 1]?.value ?? null);
    }
  }

  function close(key: string): boolean | Promise<boolean> {
    const item = items.find((entry) => entry.value === key);
    if (!item) {
      return false;
    }
    if (!item.dirty) {
      remove(key);
      return true;
    }
    const active = nav.current?.ownerDocument.activeElement;
    returnFocus.current = active instanceof HTMLElement ? active : nav.current;
    return new Promise((resolve) => {
      resolveRequest.current = resolve;
      setPending(item);
    });
  }

  function answer(accepted: boolean): void {
    if (!pending) {
      return;
    }
    if (accepted) {
      // The confirmed command removes its initiator. The strip takes over focus after commit.
      returnFocus.current = nav.current;
      remove(pending.value);
    }
    setPending(undefined);
    resolveRequest.current?.(accepted);
    resolveRequest.current = null;
  }

  const title = items.find((item) => item.value === value)?.label;
  return (
    <AppShell
      style={{ minBlockSize: empty ? 155 : 260 }}
      topRail={
        <AppShellTopRail>
          <DocumentTabs
            {...ctx.subject}
            ref={nav}
            items={items}
            value={value}
            onValueChange={select}
            onAdd={add}
            onCloseRequest={close}
          />
        </AppShellTopRail>
      }
    >
      <AppShellStage canvasAs="section" canvasLabel="Document workspace">
        {title ? (
          <ResearchCanvas title={title} />
        ) : (
          <Box padding={24}>
            <Text size="body-s" color="muted">
              Open a document to resume work.
            </Text>
          </Box>
        )}
        <Modal
          open={!!pending}
          onOpenChange={(open) => {
            if (!open) {
              answer(false);
            }
          }}
        >
          <ModalContent
            role="alertdialog"
            size="s"
            width="s"
            initialFocus={safeAction}
            returnFocus={returnFocus}
          >
            <ModalHeader>
              <div>
                <ModalTitle>Close without saving?</ModalTitle>
                <ModalDescription>
                  <bdi>{pending?.label}</bdi> has unsaved changes.
                </ModalDescription>
              </div>
            </ModalHeader>
            <ModalFooter>
              <ModalClose asChild>
                <Button ref={safeAction} size="s" variant="secondary" tone="neutral">
                  Keep editing
                </Button>
              </ModalClose>
              <Button size="s" tone="danger" onClick={() => answer(true)}>
                Discard and close
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </AppShellStage>
    </AppShell>
  );
}

export function Documents({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="shell-study-stack">
      <section className="shell-study-example">
        <Title as="h3" size="heading-s">
          Open documents · pinned, current, unsaved and overflow
        </Title>
        <Workspace ctx={ctx} />
      </section>
      <section className="shell-study-example">
        <Title as="h3" size="heading-s">
          Empty strip
        </Title>
        <Workspace ctx={ctx} empty />
      </section>
    </div>
  );
}
