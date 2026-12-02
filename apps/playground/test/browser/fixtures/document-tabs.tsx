import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  DocumentTabs,
  Modal,
  ModalBody,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from '@docouno/unica';
import type { DocumentTabItem } from '@docouno/unica';

const initialDocuments = ['A', 'B', 'C'].map((value) => ({
  value,
  label: value,
  dirty: value === 'B',
}));
const crowded: readonly DocumentTabItem[] = [
  { value: 'r', label: 'Route', href: '#approved' },
  { value: 'pin', label: 'Home', pinned: true },
  { value: 'name', label: '世界のアクセシビリティに関する調査資料', dirty: true },
  { value: 'review', label: 'Document with a long full title for review' },
  { value: 'draft', label: 'Draft' },
];

function Documents(): ReactElement {
  const [items, setItems] = useState(initialDocuments);
  const [allowAdd, setAllowAdd] = useState(true);
  const [closeKey, setCloseKey] = useState<string | null>(null);
  const requestedClose = useRef<string | null>(null);
  const answer = useRef<((accept: boolean) => void) | null>(null);
  const created = useRef<((value: string | null) => void) | null>(null);
  const [closeMode, setCloseMode] = useState<'immediate' | 'pending' | 'confirm'>('immediate');
  const nav = useRef<HTMLElement>(null);
  const safe = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement>(null);
  const [cancelLink, setCancelLink] = useState(false);
  const [changes, setChanges] = useState<string[]>([]);

  function remove(key: string): void {
    setItems((before) => before.filter((item) => item.value !== key));
  }
  function finishDialog(accept: boolean, delay?: 'removal' | 'reply' | 'dismissal'): void {
    if (accept && closeKey !== null) {
      returnFocus.current = nav.current;
      if (delay !== 'removal') {
        remove(closeKey);
      }
    }
    if (delay !== 'dismissal') {
      setCloseKey(null);
    }
    if (delay !== 'reply') {
      answer.current?.(accept);
      answer.current = null;
    }
  }

  return (
    <>
      <button type="button">Other task</button>
      <DocumentTabs
        items={items}
        aria-label="Editor"
        ref={nav}
        defaultValue="B"
        onAdd={
          allowAdd
            ? () =>
                new Promise((resolve) => {
                  created.current = resolve;
                })
            : undefined
        }
        onCloseRequest={(value) => {
          requestedClose.current = value;
          if (closeMode === 'immediate') {
            remove(value);
            return true;
          }
          if (closeMode === 'confirm') {
            returnFocus.current = nav.current?.ownerDocument.activeElement as HTMLElement | null;
          }
          setCloseKey(value);
          return new Promise((resolve) => {
            answer.current = resolve;
          });
        }}
      />
      <Modal
        open={closeMode === 'confirm' && closeKey !== null}
        onOpenChange={(open) => {
          if (!open) {
            finishDialog(false);
          }
        }}
      >
        <ModalContent role="alertdialog" initialFocus={safe} returnFocus={returnFocus}>
          <ModalTitle>Discard changes?</ModalTitle>
          <ModalDescription>Unsaved changes to this document will be lost.</ModalDescription>
          <ModalBody>
            <button type="button" ref={safe} onClick={() => finishDialog(false)}>
              Keep document
            </button>
            <button type="button" onClick={() => finishDialog(true)}>
              Discard document
            </button>
            <button type="button" onClick={() => finishDialog(true, 'removal')}>
              Accept before removal
            </button>
            <button type="button" onClick={() => finishDialog(true, 'reply')}>
              Remove before reply
            </button>
            <button type="button" onClick={() => finishDialog(true, 'dismissal')}>
              Discard and wait
            </button>
            <button type="button" onClick={() => setCloseKey(null)}>
              Finish confirmation
            </button>
          </ModalBody>
        </ModalContent>
      </Modal>
      <button type="button" onClick={() => setCloseMode('pending')}>
        Delay close
      </button>
      <button type="button" onClick={() => setCloseMode('confirm')}>
        Confirm close
      </button>
      <button type="button" onClick={() => setItems((before) => [...before].reverse())}>
        Reorder
      </button>
      <button
        type="button"
        onClick={() => {
          if (requestedClose.current !== null) {
            remove(requestedClose.current);
          }
        }}
      >
        Commit removal
      </button>
      <button
        type="button"
        onClick={() => {
          answer.current?.(true);
        }}
      >
        Accept close
      </button>
      <button type="button" onClick={() => setAllowAdd(false)}>
        Disable creation
      </button>
      <button
        type="button"
        onClick={() => setItems((before) => [...before, { value: 'D', label: 'D', dirty: false }])}
      >
        Append D
      </button>
      <button type="button" onClick={() => created.current?.('D')}>
        Accept D
      </button>
      <button type="button" onClick={() => created.current?.(null)}>
        Decline D
      </button>
      <button type="button" onClick={() => setCancelLink(true)}>
        Cancel links
      </button>
      <div data-testid="strip-width" style={{ inlineSize: 240, marginBlock: 16 }}>
        <DocumentTabs
          items={crowded}
          aria-label="Addressed files"
          defaultValue="review"
          onAdd={() => null}
          onValueChange={(key) => setChanges((before) => [...before, key])}
          onClick={(event) => {
            if (cancelLink && (event.target as Element).closest('a')) {
              event.preventDefault();
            }
          }}
        />
      </div>
      <output data-testid="changes">{changes.join(',')}</output>
    </>
  );
}

function showWorkspace(dialog: HTMLDialogElement | null): void {
  if (dialog && !dialog.open) {
    dialog.showModal();
  }
}

export default function DocumentTabsFixture(): ReactElement {
  const [modal, setModal] = useState(false);
  const search = useRef<HTMLDialogElement>(null);
  return modal ? (
    <dialog
      aria-label="Workspace"
      ref={showWorkspace}
      onKeyDown={(event) => {
        if (event.key === 'F2') {
          event.preventDefault();
          search.current?.showModal();
        }
      }}
    >
      <input aria-label="Other editor" />
      <dialog aria-label="Search workspace" ref={search}>
        <button type="button" onClick={() => search.current?.close()}>
          Done searching
        </button>
      </dialog>
      <Documents />
    </dialog>
  ) : (
    <>
      <button type="button" onClick={() => setModal(true)}>
        Open workspace dialog
      </button>
      <Documents />
    </>
  );
}
