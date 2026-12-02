import { use, useInsertionEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefCallback, RefObject } from 'react';
import { IconButton } from '../Button/IconButton.js';
import { getDeepActiveElement } from '../../core/dom.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { defineGlyph } from '../../core/glyph.js';
import { PortalContext } from '../../core/portal-context.js';
import { registerOverlay } from '../../core/overlay/runtime.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CloseGlyph } from '../../internal/glyphs/index.js';
import { prepareDialogFocus } from '../../internal/dialog/initial-focus.js';
import { useBackdropDismiss } from '../../internal/dialog/useBackdropDismiss.js';
import '../../internal/dialog/dialog.css';
import '../Drawer/drawer.css';
import { AsideContext, RailContext } from './context.js';
import type { DockFocusTransfer, ShellFrame } from './context.js';
import type { AppShellPanel, AppShellPresentation } from './types.js';
import { useSheetGeometry } from './useSheetGeometry.js';

const closeGlyph = /* @__PURE__ */ defineGlyph(CloseGlyph, 'native');

interface PanelProps {
  readonly frame: ShellFrame;
  readonly side: AppShellPanel;
  readonly id: string;
  readonly children: ReactNode;
  readonly rail: ReactNode;
  readonly present: boolean;
  readonly inspect: RefCallback<HTMLElement>;
  readonly control: ReactNode;
  readonly mode: AppShellPresentation;
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly canvas: RefObject<HTMLElement | null>;
  readonly transfer: RefObject<DockFocusTransfer | null>;
  readonly returnToCanvas: boolean;
  readonly dismiss: (native: boolean) => void;
}

/** A stable host preserves React state, form ownership, and DOM identity through a presentation change. */
function placeHost(host: HTMLElement, parent: HTMLElement): void {
  if (host.parentElement === parent) {
    return;
  }
  if (parent.isConnected && host.isConnected && typeof parent.moveBefore === 'function') {
    parent.moveBefore(host, null);
  } else {
    parent.appendChild(host);
  }
}

function MobileRail({
  children,
  grouped,
  label,
  visible,
  inspect,
}: {
  readonly children: ReactNode;
  readonly grouped: boolean;
  readonly visible: boolean;
  readonly inspect: RefCallback<HTMLElement>;
  readonly label: string;
}): ReactElement {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const rail = (
    <div ref={inspect}>
      <RailContext value="navigation">
        <PortalContext value={node}>{children}</PortalContext>
      </RailContext>
    </div>
  );
  return (
    <div ref={setNode} hidden={!visible} className="unica-app-shell-sheet-rail">
      {grouped ? (
        <details>
          <summary>{label}</summary>
          {rail}
        </details>
      ) : (
        rail
      )}
    </div>
  );
}

export function Panel({
  frame,
  side,
  id,
  children,
  rail,
  present,
  inspect,
  control,
  mode,
  trigger,
  canvas,
  transfer,
  returnToCanvas,
  dismiss,
}: PanelProps): ReactElement {
  const { root, messages, range } = frame;
  const navigation = side === 'navigation';
  const name = messages[side];
  const open = mode === 'drawer-open';
  const inheritedPortal = use(PortalContext);
  const dock = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const assignHost = useMemo(() => mergeRefs(host, inspect), [inspect]);
  const heading = useRef<HTMLHeadingElement>(null);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const [presentation, setPresentation] = useState<AppShellPresentation | null>(null);
  const current = useRef({ dismiss, returnToCanvas });
  useInsertionEffect(() => {
    current.current = { dismiss, returnToCanvas };
  });
  const backdrop = useBackdropDismiss(surface, open && navigation, () => dismiss(false), {});

  useIsoLayoutEffect(() => {
    if (!open || !dialog || !surface || !host.current || !dock.current) {
      return;
    }
    const stableHost = host.current;
    const home = dock.current;
    placeHost(stableHost, surface);
    const layer = registerOverlay({
      kind: 'modal',
      element: dialog,
      trigger: trigger.current,
      prepareInitialFocus: () =>
        prepareDialogFocus(dialog, surface, heading.current ?? undefined, heading.current, false),
      getReturnFocus: () =>
        current.current.returnToCanvas || !trigger.current?.getClientRects().length
          ? canvas.current
          : trigger.current,
      onOpenChange: (next, reason) => {
        if (!next) {
          current.current.dismiss(reason === 'native' || reason === 'lost');
        }
      },
    });
    let disposed = false;
    function announceOpen(): void {
      if (!disposed && layer.isOpen()) {
        heading.current?.focus({ preventScroll: true });
        setPresentation('drawer-open');
      }
    }
    layer.setOpen(true);
    if (layer.isOpen()) {
      announceOpen();
    } else {
      // The shared runtime queues reentrant native opens until the current layer is admitted.
      queueMicrotask(announceOpen);
    }
    return () => {
      disposed = true;
      // Closing an inactive iframe's modal must keep focus in the outer workbench/document.
      const doc = dialog.ownerDocument;
      const external = !doc.hasFocus();
      const active = getDeepActiveElement(doc);
      if (
        !external &&
        current.current.returnToCanvas &&
        (dialog.contains(active) || active === doc.body)
      ) {
        transfer.current = { host: stableHost, dialog, trigger: trigger.current };
      }
      layer.setOpen(false, { returnFocus: !external });
      layer.dispose();
      placeHost(stableHost, home);
    };
  }, [open, dialog, surface, canvas, trigger, transfer]);

  useIsoLayoutEffect(() => {
    if (range && !open) {
      setPresentation(mode);
    }
  }, [range, mode, open]);
  useSheetGeometry(root, dialog, surface, open);

  return (
    <div
      className="unica-app-shell-side"
      data-unica-app-shell-side={side}
      onFocusCapture={(event) => {
        // React delivers focus through the original panel even when an intermediate popup has
        // closed and the child's modal lives in a separate portal in the same document.
        const modal = event.target.closest('dialog:modal');
        if (modal && modal !== dialog && !modal.contains(event.currentTarget)) {
          frame.rememberDialog(modal, side);
        }
      }}
    >
      <div
        ref={dock}
        className="unica-app-shell-dock"
        id={id}
        hidden={mode !== 'dock-open' || !present}
      >
        <div ref={assignHost} className="unica-app-shell-host">
          <PortalContext value={open && dialog ? dialog : inheritedPortal}>
            <AsideContext value={{ presentation: present ? presentation : null, name, control }}>
              {children}
            </AsideContext>
          </PortalContext>
        </div>
      </div>
      <dialog
        {...backdrop}
        ref={setDialog}
        id={`${id}-sheet`}
        className="unica-dialog unica-app-shell-sheet"
        aria-labelledby={`${id}-title`}
        data-surface="overlay"
        data-unica-dialog="drawer"
        data-unica-dialog-side={navigation ? 'start' : 'end'}
        data-unica-app-shell-sheet={side}
      >
        <div
          ref={setSurface}
          className="unica-dialog-surface unica-app-shell-sheet-surface unica-scrollbar unica-scrollbar--compact"
          tabIndex={-1}
        >
          <div className="unica-app-shell-sheet-header">
            <h2 id={`${id}-title`} ref={heading} tabIndex={-1}>
              {name}
            </h2>
            <IconButton
              aria-label={navigation ? messages.closeNavigation : messages.closeInspector}
              icon={closeGlyph}
              size="s"
              variant="ghost"
              tone="neutral"
              type="button"
              onClick={() => dismiss(false)}
            />
          </div>
          {rail && (
            <MobileRail
              visible={frame.railPresent}
              inspect={frame.inspectRail}
              grouped={present}
              label={messages.workspaceSections}
            >
              {rail}
            </MobileRail>
          )}
        </div>
      </dialog>
    </div>
  );
}
