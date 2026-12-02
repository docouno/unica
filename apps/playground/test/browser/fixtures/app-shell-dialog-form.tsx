import { AppShell, AppShellAside, AppShellStage } from '@docouno/unica';
import { useRef } from 'react';
import type { ReactElement } from 'react';

export default function AppShellDialogForm(): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        Open workspace
      </button>
      <dialog ref={dialog} aria-label="Review workspace" style={{ width: '90vw' }}>
        <AppShell data-testid="shell">
          <AppShellStage
            canvasAs="section"
            inspector={
              <AppShellAside title="Confirmation">
                <form method="dialog">
                  <label>
                    Reason <input name="reason" />
                  </label>
                  <button type="submit" value="confirmed">
                    Confirm review
                  </button>
                </form>
              </AppShellAside>
            }
          >
            Review the draft.
          </AppShellStage>
        </AppShell>
      </dialog>
    </>
  );
}
