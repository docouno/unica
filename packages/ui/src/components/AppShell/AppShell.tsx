import { use, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import {
  getDeepActiveElement,
  isElementNode,
  matchesSafe,
  overlayOriginPath,
} from '../../core/dom.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { mergeFamilyMessages, useUnicaMessages } from '../../core/messages.js';
import { PortalContext } from '../../core/portal-context.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { defaultMessages, FrameContext, RailContext } from './context.js';
import { useShellRange } from './useShellRange.js';
import type {
  AppShellProps,
  AppShellTopRailProps,
  AppShellLeftRailProps,
  AppShellPanel,
} from './types.js';
import { useSlotPresence } from './useSlotPresence.js';
import './app-shell.css';

/** Frames one stage with optional application rails and a keyboard skip link. */
export function AppShell({
  topRail,
  leftRail,
  scrollMode = 'document',
  messages,
  children,
  ref,
  className,
  ...props
}: AppShellProps): ReactElement {
  const canvasId = useId();
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [topPresent, inspectTop] = useSlotPresence(topRail);
  const [railPresent, inspectRail, readRail] = useSlotPresence(leftRail);
  const assignRoot = useMemo(() => mergeRefs<HTMLDivElement>(setRoot, ref), [ref]);
  const inheritedPortal = use(PortalContext);
  const [panelDialogs] = useState(() => new WeakMap<Element, AppShellPanel>());
  const range = useShellRange(root, panelDialogs);
  const focusOrigin = useRef<Element | null>(null);
  const focusPart = useRef<string | undefined>(undefined);
  const providerMessages = useUnicaMessages('appShell');
  const labels = useMemo(
    () => mergeFamilyMessages(defaultMessages, providerMessages, messages),
    [providerMessages, messages],
  );
  const contained = scrollMode === 'contained';

  useIsoLayoutEffect(() => {
    if (!root) {
      return;
    }
    const doc = root.ownerDocument;
    const remember = (): void => {
      const target = getDeepActiveElement(doc);
      if (target === doc.body) {
        return;
      }
      focusOrigin.current = target;
      const selector =
        '[data-unica-app-shell-control], [data-unica-app-shell-side], [data-unica-app-shell-sheet], .unica-app-shell-sheet-rail, .unica-app-shell-rail-region';
      const layer = target?.closest('[popover], dialog:modal');
      const owner =
        target?.closest<HTMLElement>(selector) ??
        (layer &&
          overlayOriginPath(layer).find((el): el is HTMLElement => matchesSafe(el, selector)));
      const modal = target?.closest('dialog:modal');
      focusPart.current =
        owner && root.contains(owner)
          ? (owner.dataset.unicaAppShellControl ??
            owner.dataset.unicaAppShellSide ??
            owner.dataset.unicaAppShellSheet ??
            (owner.classList.contains('unica-app-shell-sheet-rail') ? 'sheet-rail' : 'rail'))
          : modal
            ? panelDialogs.get(modal)
            : undefined;
    };
    const forget = (event: Event): void => {
      if (isElementNode(event.target) && !event.target.matches(':modal')) {
        panelDialogs.delete(event.target);
      }
    };
    remember();
    doc.addEventListener('close', forget, true);
    doc.addEventListener('focusin', remember, true);
    return () => {
      doc.removeEventListener('close', forget, true);
      doc.removeEventListener('focusin', remember, true);
    };
  }, [root, panelDialogs]);

  const frame = useMemo(
    () => ({
      root,
      range,
      contained,
      canvasId,
      leftRail,
      railPresent,
      inspectRail,
      readRail,
      messages: labels,
      focusOrigin,
      rememberDialog(modal: Element, owner: AppShellPanel) {
        panelDialogs.set(modal, owner);
        focusPart.current = owner;
      },
      focusPart,
    }),
    [
      root,
      range,
      contained,
      canvasId,
      leftRail,
      railPresent,
      inspectRail,
      readRail,
      labels,
      panelDialogs,
    ],
  );
  return (
    <PortalContext
      value={inheritedPortal === undefined ? (root?.ownerDocument.body ?? null) : inheritedPortal}
    >
      <FrameContext value={frame}>
        <div
          {...props}
          className={cx('unica-app-shell', className)}
          ref={assignRoot}
          data-unica-app-shell-contained={dataFlag(contained)}
          data-unica-app-shell-top={dataFlag(topPresent)}
          data-unica-app-shell-rail={dataFlag(railPresent)}
          data-unica-app-shell-range={range ?? undefined}
        >
          <a
            className="unica-app-shell-skip"
            href={`#${canvasId}`}
            onClick={(event) => {
              const owner = event.currentTarget.getRootNode();
              const target =
                'getElementById' in owner
                  ? (owner as Document | ShadowRoot).getElementById(canvasId)
                  : null;
              if (target) {
                event.preventDefault();
                target.focus();
              }
            }}
          >
            {labels.skipToContent}
          </a>
          {topRail && (
            <div className="unica-app-shell-top-slot" ref={inspectTop}>
              {topRail}
            </div>
          )}
          <div className="unica-app-shell-body">
            {leftRail && range !== 'small' && (
              <div
                ref={inspectRail}
                hidden={!railPresent}
                className="unica-app-shell-rail-region unica-scrollbar unica-scrollbar--compact"
              >
                {leftRail}
              </div>
            )}
            {children}
          </div>
        </div>
      </FrameContext>
    </PortalContext>
  );
}

/** Arranges the optional brand, primary workspace tools and contextual actions. */
export function AppShellTopRail({
  brand,
  children,
  actions,
  className,
  ...props
}: AppShellTopRailProps): ReactElement {
  return (
    <header {...props} className={cx('unica-app-shell-top-rail', className)}>
      <div className="unica-app-shell-top-lead">
        {brand && <div className="unica-app-shell-top-brand">{brand}</div>}
        <div className="unica-app-shell-top-content">{children}</div>
      </div>
      {actions && <div className="unica-app-shell-top-actions">{actions}</div>}
    </header>
  );
}

/** Presents one set of application destinations in its current rail or navigation layout. */
export function AppShellLeftRail({
  brand,
  children,
  footer,
  className,
  ...props
}: AppShellLeftRailProps): ReactElement {
  const mode = use(RailContext);
  return (
    <RailContext value={mode}>
      <nav
        {...props}
        className={cx('unica-app-shell-left-rail', className)}
        data-unica-app-shell-rail-mode={mode}
      >
        <div className="unica-app-shell-rail-group">
          {brand && mode === 'rail' && <div className="unica-app-shell-rail-brand">{brand}</div>}
          {typeof children === 'function' ? children(mode) : children}
        </div>
        {footer && (
          <div className="unica-app-shell-rail-group">
            {typeof footer === 'function' ? footer(mode) : footer}
          </div>
        )}
      </nav>
    </RailContext>
  );
}
