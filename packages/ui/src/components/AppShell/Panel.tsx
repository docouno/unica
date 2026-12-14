import { use, useCallback, useInsertionEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
  RefCallback,
  RefObject,
} from 'react';
import { IconButton } from '../Button/IconButton.js';
import type { PanelResizeDetail } from '../../core/adaptivePanelSize.js';
import { dataFlag } from '../../core/cx.js';
import { getDeepActiveElement, isRTL } from '../../core/dom.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { defineGlyph } from '../../core/glyph.js';
import { PortalContext } from '../../core/portal-context.js';
import { registerOverlay } from '../../core/overlay/runtime.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CaretGlyph, CloseGlyph } from '../../internal/glyphs/index.js';
import { prepareDialogFocus } from '../../internal/dialog/initial-focus.js';
import { useBackdropDismiss } from '../../internal/dialog/useBackdropDismiss.js';
import '../../internal/dialog/dialog.css';
import '../Drawer/drawer.css';
import { AsideContext, RailContext } from './context.js';
import type { DockFocusTransfer, ShellFrame } from './context.js';
import type { AppShellPanel, AppShellPresentation } from './types.js';
import { useInspectorHeader } from './useInspectorHeader.js';
import { usePanelGeometry } from './usePanelGeometry.js';

const closeGlyph = /* @__PURE__ */ defineGlyph(CloseGlyph, 'native');

const KEYBOARD_RESIZE_STEP = 16;
const KEYBOARD_RESIZE_LARGE_STEP = 48;

export interface PanelResizeConfig {
  readonly enabled: boolean;
  readonly width: number;
  readonly cssWidth?: string | undefined;
  readonly defaultWidth: number;
  readonly minWidth: number;
  readonly maxWidth: number;
  readonly readWidth: () => number;
  readonly onResize: (width: number, detail: PanelResizeDetail) => void;
  readonly onResizeEnd?: ((width: number, detail: PanelResizeDetail) => void) | undefined;
}

interface PanelProps {
  readonly frame: ShellFrame;
  readonly side: AppShellPanel;
  readonly id: string;
  readonly children: ReactNode;
  readonly rail: ReactNode;
  readonly present: boolean;
  readonly inspect: RefCallback<HTMLElement>;
  readonly control: ReactNode;
  readonly hasDockControl?: boolean | undefined;
  readonly mode: AppShellPresentation;
  readonly resize: PanelResizeConfig;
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
          <summary>
            <span>{label}</span>
            <CaretGlyph direction="down" />
          </summary>
          {rail}
        </details>
      ) : (
        rail
      )}
    </div>
  );
}

interface DragState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startWidth: number;
  readonly widthPerPixel: number;
  lastProposed: number;
  moved: boolean;
}

function ResizeHandle({
  side,
  id,
  label,
  resize,
  resizing,
  onResizingChange,
}: {
  readonly side: AppShellPanel;
  readonly id: string;
  readonly label: string;
  readonly resize: PanelResizeConfig;
  readonly resizing: { readonly active: boolean };
  readonly onResizingChange: (active: boolean) => void;
}): ReactElement {
  const dragRef = useRef<DragState | null>(null);
  const releasePending = useRef(false);
  const latest = useRef({ resize, onResizingChange });
  useInsertionEffect(() => {
    latest.current = { resize, onResizingChange };
  });
  const finishRelease = useCallback((): void => {
    if (releasePending.current) {
      releasePending.current = false;
      const panel = latest.current.resize;
      panel.onResizeEnd?.(panel.readWidth(), {
        source: 'pointer',
        min: panel.minWidth,
        max: panel.maxWidth,
      });
    }
  }, []);
  useIsoLayoutEffect(() => {
    if (!resizing.active) {
      finishRelease();
    }
  }, [finishRelease, resizing]);

  useIsoLayoutEffect(() => {
    return () => {
      finishRelease();
      if (dragRef.current) {
        dragRef.current = null;
        latest.current.onResizingChange(false);
      }
    };
  }, [finishRelease]);

  function clampWidth(value: number): number {
    return Math.round(Math.min(resize.maxWidth, Math.max(resize.minWidth, value)));
  }

  function resizeDetail(source: PanelResizeDetail['source']): PanelResizeDetail {
    return { source, min: resize.minWidth, max: resize.maxWidth };
  }

  function stopDrag(element?: HTMLElement, pointerId?: number): void {
    const active = dragRef.current;
    if (!active) {
      return;
    }
    if (pointerId !== undefined && active.pointerId !== pointerId) {
      return;
    }
    dragRef.current = null;
    // Finish after any pending continuous move publishes the owner's accepted width.
    releasePending.current = active.moved;
    onResizingChange(false);
    if (element && pointerId !== undefined) {
      try {
        if (element.hasPointerCapture?.(pointerId)) {
          element.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore capture release errors on detached pointers.
      }
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0 || dragRef.current) {
      return;
    }
    finishRelease();
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Ignore synthetic pointer events without an active browser pointer.
    }
    // Pointer coordinates are in viewport pixels, while dock widths are local to the stage.
    const stage = event.currentTarget.closest<HTMLElement>('.unica-app-shell-stage');
    const layoutWidth = stage?.offsetWidth;
    const visualWidth = stage?.getBoundingClientRect().width;
    const sign = (side === 'navigation' ? 1 : -1) * (isRTL(event.currentTarget) ? -1 : 1);
    const startWidth = resize.readWidth();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth,
      widthPerPixel: sign * (layoutWidth && visualWidth ? layoutWidth / visualWidth : 1),
      lastProposed: startWidth,
      moved: false,
    };
    onResizingChange(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>): void {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    const next = clampWidth(drag.startWidth + (event.clientX - drag.startX) * drag.widthPerPixel);
    if (next === drag.lastProposed) {
      return;
    }
    drag.lastProposed = next;
    drag.moved = true;
    resize.onResize(next, resizeDetail('pointer'));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const { key } = event;
    if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') {
      return;
    }
    event.preventDefault();
    const current = resize.readWidth();
    let next: number;
    if (key === 'Home') {
      next = resize.minWidth;
    } else if (key === 'End') {
      next = resize.maxWidth;
    } else {
      const rtl = isRTL(event.currentTarget);
      const sign = (side === 'navigation' ? 1 : -1) * (rtl ? -1 : 1);
      const step = event.shiftKey ? KEYBOARD_RESIZE_LARGE_STEP : KEYBOARD_RESIZE_STEP;
      const delta = (key === 'ArrowRight' ? step : -step) * sign;
      next = clampWidth(current + delta);
    }
    if (next === current) {
      return;
    }
    const detail = resizeDetail('keyboard');
    resize.onResize(next, detail);
    resize.onResizeEnd?.(next, detail);
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-controls={id}
      aria-valuemin={resize.minWidth}
      aria-valuemax={resize.maxWidth}
      aria-valuenow={Math.round(resize.width)}
      tabIndex={0}
      className="unica-app-shell-resize-handle"
      data-unica-app-shell-resize-side={side}
      data-unica-app-shell-resizing={dataFlag(resizing.active)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => stopDrag(event.currentTarget, event.pointerId)}
      onPointerCancel={(event) => stopDrag(event.currentTarget, event.pointerId)}
      onLostPointerCapture={() => stopDrag()}
      onKeyDown={handleKeyDown}
      onDoubleClick={(event) => {
        event.preventDefault();
        const next = clampWidth(resize.defaultWidth);
        const detail = resizeDetail('reset');
        resize.onResize(next, detail);
        resize.onResizeEnd?.(next, detail);
      }}
    />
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
  hasDockControl,
  mode,
  resize,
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
  const docked = mode === 'dock-open' || mode === 'dock-collapsed';
  const dockCollapsed = present && mode === 'dock-collapsed';
  const dockHidden = !present || !docked;
  const showResizeHandle = resize.enabled && present && mode === 'dock-open';
  const inheritedPortal = use(PortalContext);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const assignHost = useMemo(() => mergeRefs(host, inspect), [inspect]);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusedChrome = useRef<Element | null>(null);
  const [inspectorHeader, registerInspectorAside] = useInspectorHeader(open && !navigation, host);
  const useAsideHeader = inspectorHeader !== null && inspectorHeader !== undefined;
  const headerReady = navigation || inspectorHeader !== undefined;
  const staticHeading = inspectorHeader?.focus;
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const [presentation, setPresentation] = useState<AppShellPresentation | null>(null);
  // A batched pointerdown and pointerup must still publish a distinct completion.
  const [resizing, setResizing] = useState({ active: false });
  const [transitionState, setTransitionState] = useState<{
    readonly present: boolean;
    readonly mode: AppShellPresentation;
    readonly animated: boolean;
  }>({ present, mode, animated: false });

  if (transitionState.present !== present || transitionState.mode !== mode) {
    const dockToggle =
      transitionState.present &&
      present &&
      ((transitionState.mode === 'dock-open' && mode === 'dock-collapsed') ||
        (transitionState.mode === 'dock-collapsed' && mode === 'dock-open'));
    setTransitionState({ present, mode, animated: dockToggle });
  }
  const activeResizing = resizing.active && showResizeHandle;
  const animateCollapse = transitionState.animated && !activeResizing;

  const current = useRef({ dismiss, returnToCanvas, useAsideHeader, staticHeading });
  useInsertionEffect(() => {
    current.current = { dismiss, returnToCanvas, useAsideHeader, staticHeading };
  });
  const backdrop = useBackdropDismiss(surface, open && navigation, () => dismiss(false), {});

  useIsoLayoutEffect(() => {
    if (!staticHeading || staticHeading.hasAttribute('tabindex')) {
      return;
    }
    staticHeading.setAttribute('tabindex', '-1');
    return () => {
      if (staticHeading.getAttribute('tabindex') === '-1') {
        staticHeading.removeAttribute('tabindex');
      }
    };
  }, [staticHeading]);

  useIsoLayoutEffect(() => {
    if (!open || !headerReady || !dialog || !surface || !host.current || !dock) {
      return;
    }
    const stableHost = host.current;
    const home = dock;
    placeHost(stableHost, surface);
    const initialFocus = (): HTMLElement =>
      (current.current.useAsideHeader ? current.current.staticHeading : heading.current) ?? surface;
    const layer = registerOverlay({
      kind: 'modal',
      element: dialog,
      trigger: trigger.current,
      prepareInitialFocus: () =>
        prepareDialogFocus(dialog, surface, undefined, initialFocus(), false),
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
    const announceOpen = (): void => {
      if (!disposed && layer.isOpen()) {
        const active = getDeepActiveElement(dialog.ownerDocument);
        if (active === dialog || !dialog.contains(active)) {
          initialFocus().focus({ preventScroll: true });
        }
        setPresentation('drawer-open');
      }
    };
    layer.setOpen(true);
    if (layer.isOpen()) {
      announceOpen();
    } else {
      // The shared runtime queues reentrant native opens until the current layer is admitted.
      queueMicrotask(announceOpen);
    }
    return () => {
      disposed = true;
      focusedChrome.current = null;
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
  }, [open, dialog, surface, dock, canvas, trigger, transfer, headerReady]);

  useIsoLayoutEffect(() => {
    const previous = focusedChrome.current;
    if (!dialog?.open || !surface || !previous || previous === staticHeading) {
      return;
    }
    const doc = dialog.ownerDocument;
    if (!doc.hasFocus()) {
      return;
    }
    const active = getDeepActiveElement(doc);
    if (previous !== heading.current && (active === previous || active === doc.body)) {
      const close = previous.matches('.unica-app-shell-sheet-close')
        ? surface.querySelector<HTMLElement>('.unica-app-shell-sheet-close')
        : null;
      if (close !== previous) {
        (close ?? surface).focus({ preventScroll: true });
      }
    }
  }, [dialog, surface, staticHeading, inspectorHeader?.id]);

  useIsoLayoutEffect(() => {
    if (range && !open) {
      setPresentation(mode);
    }
  }, [range, mode, open]);
  const boundedDock = frame.contained && present && mode === 'dock-open' ? dock : null;
  const panelSurface = open ? surface : boundedDock;
  const wholeScroll = usePanelGeometry(root, open ? dialog : null, panelSurface);
  const panelScroller = wholeScroll ? panelSurface : null;
  const close = useMemo(
    () => (
      <IconButton
        key="close"
        className="unica-app-shell-sheet-close"
        aria-label={navigation ? messages.closeNavigation : messages.closeInspector}
        icon={closeGlyph}
        size="s"
        variant="ghost"
        tone="neutral"
        type="button"
        onClick={() => current.current.dismiss(false)}
      />
    ),
    [messages.closeInspector, messages.closeNavigation, navigation],
  );
  const asideContext = useMemo(
    () => ({
      presentation: present ? presentation : null,
      name,
      control,
      hasDockControl,
      panelScroller,
      inspectorSheet:
        open && !navigation
          ? { header: inspectorHeader, register: registerInspectorAside, close }
          : undefined,
    }),
    [
      present,
      presentation,
      name,
      control,
      hasDockControl,
      panelScroller,
      open,
      navigation,
      inspectorHeader,
      registerInspectorAside,
      close,
    ],
  );

  const dockStyle = { '--_panel-width': resize.cssWidth ?? `${resize.width}px` } as CSSProperties;

  const handle = showResizeHandle && (
    <ResizeHandle
      side={side}
      id={id}
      label={navigation ? messages.resizeNavigation : messages.resizeInspector}
      resize={resize}
      resizing={resizing}
      onResizingChange={(active) => {
        setResizing({ active });
        if (active && transitionState.animated) {
          setTransitionState((prev) => (prev.animated ? { ...prev, animated: false } : prev));
        }
      }}
    />
  );

  return (
    <div
      className="unica-app-shell-side"
      data-unica-app-shell-side={side}
      onFocusCapture={(event) => {
        if (dialog?.contains(event.target)) {
          focusedChrome.current =
            event.target === heading.current ||
            event.target === staticHeading ||
            event.target.matches('.unica-app-shell-sheet-close')
              ? event.target
              : null;
        }
        // React delivers focus through the original panel even when an intermediate popup has
        // closed and the child's modal lives in a separate portal in the same document.
        const modal = event.target.closest('dialog:modal');
        if (modal && modal !== dialog && !modal.contains(event.currentTarget)) {
          frame.rememberDialog(modal, side);
        }
      }}
    >
      {!navigation && handle}
      <div
        ref={setDock}
        className="unica-app-shell-dock unica-scrollbar"
        data-unica-app-shell-whole-scroll={dataFlag(!open && wholeScroll)}
        id={id}
        style={dockStyle}
        hidden={dockHidden}
        inert={dockCollapsed || undefined}
        aria-hidden={dockCollapsed || undefined}
        data-unica-app-shell-dock-collapsed={dataFlag(dockCollapsed)}
        data-unica-app-shell-dock-animated={dataFlag(animateCollapse)}
        data-unica-app-shell-resizing={dataFlag(activeResizing)}
        onTransitionEnd={(event) => {
          if (
            event.target === dock &&
            (event.propertyName === 'inline-size' || event.propertyName === 'flex-basis') &&
            transitionState.animated
          ) {
            setTransitionState((prev) => (prev.animated ? { ...prev, animated: false } : prev));
          }
        }}
      >
        <div ref={assignHost} className="unica-app-shell-host">
          <PortalContext value={open && dialog ? dialog : inheritedPortal}>
            <AsideContext value={asideContext}>{children}</AsideContext>
          </PortalContext>
        </div>
      </div>
      {navigation && handle}
      <dialog
        {...backdrop}
        ref={setDialog}
        id={`${id}-sheet`}
        className="unica-dialog unica-app-shell-sheet"
        aria-label={useAsideHeader ? name : undefined}
        aria-labelledby={useAsideHeader ? inspectorHeader.labelledBy : `${id}-title`}
        data-surface="overlay"
        data-unica-dialog="drawer"
        data-unica-dialog-side={navigation ? 'start' : 'end'}
        data-unica-app-shell-sheet={side}
      >
        <div
          ref={setSurface}
          className="unica-dialog-surface unica-app-shell-sheet-surface unica-scrollbar"
          data-unica-dialog-whole-scroll={dataFlag(open && wholeScroll)}
          tabIndex={-1}
        >
          {/* Keep this slot before the host moved into the sheet, even if its owner changes. */}
          <div className="unica-app-shell-sheet-header" hidden={useAsideHeader}>
            {!useAsideHeader && (
              <>
                <h2
                  id={`${id}-title`}
                  ref={heading}
                  className="unica-app-shell-sheet-title"
                  tabIndex={-1}
                >
                  {name}
                </h2>
                {close}
              </>
            )}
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
