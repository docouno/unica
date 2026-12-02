import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';
import {
  AppShell,
  AppShellAside,
  AppShellStage,
  Modal,
  ModalBody,
  ModalClose,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@docouno/unica';
import type { AppShellPanel, AppShellPresentation } from '@docouno/unica';

function ConfirmationContent({ title }: { readonly title: string }): ReactElement {
  return (
    <ModalContent>
      <ModalHeader>
        <ModalTitle>{title}</ModalTitle>
        <ModalClose />
      </ModalHeader>
      <ModalBody>
        <label>
          Reason
          <input />
        </label>
      </ModalBody>
    </ModalContent>
  );
}

function Confirmations(): ReactElement {
  const native = useRef<HTMLDialogElement>(null);
  const [present, setPresent] = useState(true);
  return (
    <>
      <button type="button" onClick={() => native.current?.showModal()}>
        Open native confirmation
      </button>
      {present && (
        <dialog ref={native} aria-label="Native confirmation">
          <label>
            Reason
            <input />
          </label>
          <button type="button" onClick={() => native.current?.close()}>
            Dismiss confirmation
          </button>
          <button type="button" onClick={() => setPresent(false)}>
            Remove confirmation
          </button>
        </dialog>
      )}
      <Modal>
        <Popover>
          <PopoverTrigger>Inspect options</PopoverTrigger>
          <PopoverContent aria-label="Options">
            <ModalTrigger>Confirm from options</ModalTrigger>
          </PopoverContent>
        </Popover>
        <ConfirmationContent title="Approve draft" />
      </Modal>
    </>
  );
}

function Editor({ fractional }: { readonly fractional: boolean }): ReactElement {
  const [panel, setPanel] = useState<AppShellPanel | null>(fractional ? 'inspector' : null);
  const [requests, setRequests] = useState<(AppShellPanel | null)[]>([]);
  const [modes, setModes] = useState<AppShellPresentation[]>([]);
  const [peer, setPeer] = useState<AppShellPresentation>();
  const [sharedOpen, setSharedOpen] = useState(false);
  const [hasMenu, setHasMenu] = useState(true);
  return (
    <Modal
      open={sharedOpen}
      onOpenChange={(open) => {
        setSharedOpen(open);
        if (!open) {
          setHasMenu(true);
        }
      }}
    >
      <AppShell
        data-testid="editor"
        style={{
          inlineSize: fractional ? 1099.75 : 1200,
          transform: fractional ? 'scale(1.25)' : undefined,
        }}
      >
        <AppShellStage
          canvasLabel="Document"
          compactPanel={panel}
          onCompactPanelChange={(next) => {
            setRequests((events) => [...events, next]);
            setPanel(next);
          }}
          inspector={
            <AppShellAside
              title="Properties"
              onPresentationChange={(next) => setModes((events) => [...events, next])}
            >
              <Confirmations />
              {hasMenu && (
                <Popover>
                  <PopoverTrigger>More actions</PopoverTrigger>
                  <PopoverContent aria-label="More actions">
                    <ModalTrigger asChild onClick={() => flushSync(() => setHasMenu(false))}>
                      <button type="button">Request shared approval</button>
                    </ModalTrigger>
                  </PopoverContent>
                </Popover>
              )}
            </AppShellAside>
          }
        >
          Draft
        </AppShellStage>
      </AppShell>
      <output data-testid="editor-modes">{modes.join(',')}</output>
      <output data-testid="requests">{JSON.stringify(requests)}</output>
      <AppShell data-testid="peer" style={{ inlineSize: 1200 }}>
        <AppShellStage
          canvasLabel="Preview"
          inspector={
            <AppShellAside title="Preview settings" onPresentationChange={setPeer}>
              Zoom
            </AppShellAside>
          }
        >
          Preview
        </AppShellStage>
      </AppShell>
      <output data-testid="peer-mode">{peer}</output>
      <button type="button" data-testid="elsewhere">
        Outside the editor
      </button>
      <button type="button" onClick={() => setSharedOpen(true)}>
        Open external workflow
      </button>
      <ConfirmationContent title="Shared approval" />
    </Modal>
  );
}

export default function AppShellModalResizeFixture(): ReactElement {
  const [fractional, setFractional] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setFractional(true)}>
        Mount fractional shell
      </button>
      <Editor key={String(fractional)} fractional={fractional} />
    </>
  );
}
