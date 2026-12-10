import { use, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { getDeepActiveElement, getLiveView, isInertElement } from '../../core/dom.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { resolveOverlayRuntime } from '../../core/overlay-protocol.js';
import { useControllableState, useStateAuthority } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { Divider } from '../Divider/Divider.js';
import { StickyCanvasContext } from '../StickyActionBar/canvas.js';
import { PanelButton } from './controls.js';
import { FrameContext, HeaderContext } from './context.js';
import type { DockFocusTransfer } from './context.js';
import { Panel } from './Panel.js';
import type { PanelResizeConfig } from './Panel.js';
import { AppShellHeader } from './parts.js';
import type { AppShellPanel, AppShellPresentation, AppShellStageProps } from './types.js';
import { useFloatingHeaderHeight, useScrollLift } from './useScrollLift.js';
import { useSlotPresence } from './useSlotPresence.js';
import './app-shell.css';

const DEFAULT_NAVIGATION_WIDTH = 243;
const DEFAULT_NAVIGATION_MIN_WIDTH = 200;
const DEFAULT_NAVIGATION_MAX_WIDTH = 420;
const DEFAULT_INSPECTOR_WIDTH = 296;
const DEFAULT_INSPECTOR_MIN_WIDTH = 240;
const DEFAULT_INSPECTOR_MAX_WIDTH = 480;
const MIN_CANVAS_WIDTH = 240;

function presentation(docked: boolean, collapsed: boolean, open: boolean): AppShellPresentation {
  if (docked) {
    return collapsed ? 'dock-collapsed' : 'dock-open';
  }
  return open ? 'drawer-open' : 'drawer-closed';
}

function clampBetween(value: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, value)));
}

interface DockResizeBasis {
  readonly side: AppShellPanel;
  readonly stageWidth: number;
  readonly navPreferred: number | null;
  readonly inspPreferred: number | null;
  readonly navWidth: number;
  readonly inspWidth: number;
}

function resolveDockGeometry({
  stageWidth,
  navOpen,
  inspOpen,
  navPreferred,
  inspPreferred,
  navMin,
  navMax,
  inspMin,
  inspMax,
  navDynamic,
  inspDynamic,
  basis,
}: {
  readonly stageWidth: number;
  readonly navOpen: boolean;
  readonly inspOpen: boolean;
  readonly navPreferred: number;
  readonly inspPreferred: number;
  readonly navMin: number;
  readonly navMax: number;
  readonly inspMin: number;
  readonly inspMax: number;
  readonly navDynamic: boolean;
  readonly inspDynamic: boolean;
  readonly basis: DockResizeBasis | null;
}): {
  readonly navWidth: number;
  readonly inspWidth: number;
  readonly navEffectiveMax: number;
  readonly inspEffectiveMax: number;
} {
  // A gesture starts at the displayed layout. Keep the unedited peer at its fitted
  // width until the layout changes, while retaining its preference for a wider stage.
  const samePeer =
    basis?.side === 'navigation'
      ? basis.inspPreferred === inspPreferred
      : basis?.navPreferred === navPreferred;
  const fit = navOpen && inspOpen && samePeer && basis?.stageWidth === stageWidth ? basis : null;
  const keepNav = fit !== null && fit.navPreferred === navPreferred;
  const keepInsp = fit !== null && fit.inspPreferred === inspPreferred;
  let navWidth = keepNav ? clampBetween(fit.navWidth, navMin, navMax) : navPreferred;
  let inspWidth = keepInsp ? clampBetween(fit.inspWidth, inspMin, inspMax) : inspPreferred;

  if (stageWidth > 0) {
    const available = Math.max(0, stageWidth - MIN_CANVAS_WIDTH);
    const requested = (navOpen ? navWidth : 0) + (inspOpen ? inspWidth : 0);
    const navSlack = navOpen ? navWidth - navMin : 0;
    const inspSlack = inspOpen ? inspWidth - inspMin : 0;
    const totalSlack = navSlack + inspSlack;
    const trim = Math.min(requested - available, totalSlack);
    if (trim > 0) {
      // Resize flexible docks first. Equally flexible docks share the shortage.
      const shrinkNav = navDynamic && !keepNav;
      const shrinkInsp = inspDynamic && !keepInsp;
      const navTrim =
        shrinkNav === shrinkInsp
          ? Math.round((trim * navSlack) / totalSlack)
          : shrinkNav
            ? Math.min(trim, navSlack)
            : Math.max(0, trim - inspSlack);
      navWidth -= navTrim;
      inspWidth -= trim - navTrim;
    }
  }

  const navEffectiveMax =
    stageWidth > 0
      ? Math.max(
          navMin,
          Math.min(navMax, stageWidth - (inspOpen ? inspWidth : 0) - MIN_CANVAS_WIDTH),
        )
      : navMax;
  const inspEffectiveMax =
    stageWidth > 0
      ? Math.max(
          inspMin,
          Math.min(inspMax, stageWidth - (navOpen ? navWidth : 0) - MIN_CANVAS_WIDTH),
        )
      : inspMax;

  return { navWidth, inspWidth, navEffectiveMax, inspEffectiveMax };
}

/** Owns the stage seam, persistent panel editors and the focusable content destination. */
export function AppShellStage({
  navigation,
  inspector,
  header,
  subbar,
  floatingHeader = false,
  children,
  canvasAs: Canvas = 'main',
  canvasLabel,
  canvasRef,
  navigationKey,
  navigationCollapsed,
  defaultNavigationCollapsed = false,
  onNavigationCollapsedChange,
  navigationResizable = false,
  navigationWidth,
  defaultNavigationWidth,
  navigationMinWidth = DEFAULT_NAVIGATION_MIN_WIDTH,
  navigationMaxWidth = DEFAULT_NAVIGATION_MAX_WIDTH,
  onNavigationWidthChange,
  onNavigationResizeEnd,
  inspectorCollapsed,
  defaultInspectorCollapsed = false,
  onInspectorCollapsedChange,
  inspectorResizable = false,
  inspectorWidth,
  defaultInspectorWidth,
  inspectorMinWidth = DEFAULT_INSPECTOR_MIN_WIDTH,
  inspectorMaxWidth = DEFAULT_INSPECTOR_MAX_WIDTH,
  onInspectorWidthChange,
  onInspectorResizeEnd,
  compactPanel,
  onCompactPanelChange,
  className,
  ref,
  ...props
}: AppShellStageProps): ReactElement {
  const frame = use(FrameContext);
  if (!frame) {
    throw new Error('AppShellStage requires an AppShell.');
  }
  const { root, range, contained, messages, leftRail } = frame;
  const [navPresent, inspectNav, readNav] = useSlotPresence(navigation);
  const [inspectorPresent, inspectInspector, readInspector] = useSlotPresence(inspector);
  const [headerPresent, inspectHeader] = useSlotPresence(
    header,
    '.unica-app-shell-controls-header',
  );
  const navId = useId();
  const inspectorId = useId();
  const cssWidthProbe = useRef<HTMLSpanElement>(null);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(0);
  const [cssInspectorWidth, setCssInspectorWidth] = useState<number | null>(null);
  const assignStage = useMemo(() => mergeRefs(setStageEl, ref), [ref]);
  const [canvasShellEl, setCanvasShellEl] = useState<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLElement>(null);
  const [canvasEl, setCanvasEl] = useState<HTMLElement | null>(null);
  const [userHeaderEl, setUserHeaderEl] = useState<HTMLDivElement | null>(null);
  const [fallbackHeaderEl, setFallbackHeaderEl] = useState<HTMLDivElement | null>(null);
  const assignCanvas = useMemo(
    () => mergeRefs<HTMLElement>(canvas, setCanvasEl, canvasRef),
    [canvasRef],
  );
  const scrollContext = useMemo(() => ({ ref: canvas, contained }), [contained]);
  const transfer = useRef<DockFocusTransfer | null>(null);
  const navOpen = useRef<HTMLButtonElement>(null);
  const inspectorOpen = useRef<HTMLButtonElement>(null);
  const navDock = useRef<HTMLButtonElement>(null);
  const inspectorDock = useRef<HTMLButtonElement>(null);
  const [navHidden, changeNavigation] = useControllableState({
    value: navigationCollapsed,
    defaultValue: defaultNavigationCollapsed,
    onChange: onNavigationCollapsedChange,
  });
  const [inspectorHidden, changeInspector] = useControllableState({
    value: inspectorCollapsed,
    defaultValue: defaultInspectorCollapsed,
    onChange: onInspectorCollapsedChange,
  });
  const navMin = Math.max(0, Math.round(navigationMinWidth));
  const navMax = Math.max(navMin, Math.round(navigationMaxWidth));
  const navDefault = clampBetween(
    defaultNavigationWidth ?? DEFAULT_NAVIGATION_WIDTH,
    navMin,
    navMax,
  );
  const [navWidthRaw, navWidthAuthority] = useStateAuthority<number | null>({
    value: navigationWidth,
    defaultValue: defaultNavigationWidth ?? null,
  });
  const inspMin = Math.max(0, Math.round(inspectorMinWidth));
  const inspMax = Math.max(inspMin, Math.round(inspectorMaxWidth));
  const inspDefault = clampBetween(
    defaultInspectorWidth ?? cssInspectorWidth ?? DEFAULT_INSPECTOR_WIDTH,
    inspMin,
    inspMax,
  );
  const [inspWidthRaw, inspWidthAuthority] = useStateAuthority<number | null>({
    value: inspectorWidth,
    defaultValue: defaultInspectorWidth ?? null,
  });
  const [request, propose] = useControllableState<AppShellPanel | null>({
    value: compactPanel,
    defaultValue: null,
    onChange: onCompactPanelChange,
  });
  const [finished, setFinished] = useState<AppShellPanel | null>(null);
  const reported = useRef<AppShellPanel | null>(null);
  const navDocked = range === null || range === 'wide' || range === 'intermediate';
  const inspectorDocked = range === null || range === 'wide';
  const navAvailable = navPresent || (range === 'small' && frame.railPresent);
  const navCompact = navAvailable && !navDocked;
  const inspectorCompact = inspectorPresent && !inspectorDocked;
  const previous = useRef({
    sheet: null as AppShellPanel | null,
    range,
    navHidden,
    inspectorHidden,
    navPresent,
    railPresent: frame.railPresent,
    headerPresent,
    inspectorPresent,
  });
  const [openedRoute, setOpenedRoute] = useState<{ key: typeof navigationKey } | null>(null);
  const navigated = openedRoute !== null && openedRoute.key !== navigationKey;
  const available = request === 'navigation' ? navCompact : inspectorCompact;
  const forced = Boolean(
    range && request && (!available || (request === 'navigation' && navigated)),
  );
  const sheet = range && !forced && finished !== request && available ? request : null;

  function finish(side: AppShellPanel): void {
    if (request === side && reported.current !== side) {
      reported.current = side;
      setFinished(side);
      propose(null);
    }
  }
  function dismiss(side: AppShellPanel, native: boolean): void {
    if (request !== side) {
      return;
    }
    if (native) {
      finish(side);
    } else {
      propose(null);
    }
  }

  useIsoLayoutEffect(() => {
    if (sheet === 'navigation' && !openedRoute) {
      setOpenedRoute({ key: navigationKey });
    } else if (sheet !== 'navigation' && openedRoute) {
      setOpenedRoute(null);
    }
    if (reported.current !== request) {
      reported.current = null;
      if (finished && finished !== request) {
        setFinished(null);
      }
    }
    if (forced && request && reported.current !== request) {
      // A caller can reveal a composed slot and request its sheet in one commit.
      // Let the root observer publish that commit before rejecting an unavailable slot.
      if (
        request === 'navigation'
          ? !navDocked && !navigated && (readNav() || (range === 'small' && frame.readRail()))
          : !inspectorDocked && readInspector()
      ) {
        return;
      }
      reported.current = request;
      setFinished(request);
      propose(null);
    }
  }, [
    sheet,
    openedRoute,
    navigationKey,
    forced,
    finished,
    request,
    propose,
    navDocked,
    navigated,
    readNav,
    range,
    frame,
    inspectorDocked,
    readInspector,
  ]);

  useIsoLayoutEffect(() => {
    const prior = previous.current;
    previous.current = {
      sheet,
      range,
      navHidden,
      inspectorHidden,
      navPresent,
      railPresent: frame.railPresent,
      headerPresent,
      inspectorPresent,
    };
    const closing = transfer.current;
    transfer.current = null;
    if (!root || !prior.range || !root.ownerDocument.hasFocus()) {
      return;
    }
    const doc = root.ownerDocument;
    const active = getDeepActiveElement(doc);
    const top = resolveOverlayRuntime(doc)?.resolveModal(true);
    // React can restore focus to the still-connected editor when its sheet closes during the
    // mutation phase. Complete the accepted navigation/docking transfer after that commit.
    if (
      closing &&
      (!top || top.contains(canvas.current)) &&
      (!active ||
        active === doc.body ||
        active === closing.trigger ||
        closing.host.contains(active) ||
        closing.dialog.contains(active))
    ) {
      canvas.current?.focus({ preventScroll: true });
      return;
    }
    if (
      prior.range === range &&
      prior.navHidden === navHidden &&
      prior.inspectorHidden === inspectorHidden &&
      prior.navPresent === navPresent &&
      prior.railPresent === frame.railPresent &&
      prior.headerPresent === headerPresent &&
      prior.inspectorPresent === inspectorPresent &&
      prior.sheet === sheet
    ) {
      return;
    }
    const origin = frame.focusOrigin.current;
    const part = frame.focusPart.current;
    if (
      !part ||
      !origin ||
      (active && active !== doc.body && active.isConnected && active !== origin)
    ) {
      return;
    }
    if (
      active &&
      active !== doc.body &&
      active.getClientRects().length &&
      active.isConnected &&
      !isInertElement(active, 'local')
    ) {
      return;
    }
    let next: HTMLElement | null = null;
    if (part === 'rail') {
      next =
        range === 'small' && frame.railPresent
          ? (navOpen.current ?? canvas.current)
          : canvas.current;
    }
    if (
      part === 'sheet-rail' &&
      (!frame.railPresent || (prior.range === 'small' && range !== 'small'))
    ) {
      next =
        sheet === 'navigation'
          ? (root.querySelector<HTMLElement>('.unica-app-shell-sheet:modal h2') ?? canvas.current)
          : canvas.current;
    }
    if (part === 'navigation') {
      next =
        sheet === 'navigation' && !navPresent
          ? (root.querySelector<HTMLElement>('.unica-app-shell-sheet:modal h2') ?? canvas.current)
          : navCompact
            ? (navOpen.current ?? canvas.current)
            : navPresent && !prior.sheet
              ? (navDock.current ?? canvas.current)
              : canvas.current;
    }
    if (part === 'inspector') {
      next = inspectorCompact
        ? (inspectorOpen.current ?? canvas.current)
        : inspectorPresent && !prior.sheet
          ? (inspectorDock.current ?? canvas.current)
          : canvas.current;
    }
    if (next && (!top || top.contains(next))) {
      next.focus({ preventScroll: true });
    }
  });

  const navButton = useMemo(
    () =>
      navPresent && navDocked ? (
        <PanelButton
          side="navigation"
          label={navHidden ? messages.showNavigation : messages.hideNavigation}
          controls={navId}
          expanded={!navHidden}
          buttonRef={range ? navDock : null}
          onClick={() => changeNavigation(!navHidden)}
        />
      ) : null,
    [
      navPresent,
      navDocked,
      navHidden,
      messages.showNavigation,
      messages.hideNavigation,
      navId,
      range,
      changeNavigation,
    ],
  );
  const inspectorButton = useMemo(
    () =>
      inspectorPresent && inspectorDocked ? (
        <PanelButton
          side="inspector"
          label={inspectorHidden ? messages.showInspector : messages.hideInspector}
          controls={inspectorId}
          expanded={!inspectorHidden}
          buttonRef={range ? inspectorDock : null}
          onClick={() => changeInspector(!inspectorHidden)}
        />
      ) : null,
    [
      inspectorPresent,
      inspectorDocked,
      inspectorHidden,
      messages.showInspector,
      messages.hideInspector,
      inspectorId,
      range,
      changeInspector,
    ],
  );
  const inspectorControl = useMemo(
    () =>
      inspectorButton ? (
        <div className="unica-app-shell-inspector-control">
          {inspectorHidden && (
            <Divider className="unica-app-shell-inspector-divider" orientation="vertical" />
          )}
          {inspectorButton}
        </div>
      ) : null,
    [inspectorButton, inspectorHidden],
  );
  const showNavTrigger = navCompact || (range === null && (navPresent || frame.railPresent));
  const showInspectorTrigger = inspectorCompact || (range === null && inspectorPresent);
  const navCompactButton = useMemo(
    () =>
      showNavTrigger ? (
        <PanelButton
          compact
          side="navigation"
          label={messages.navigation}
          controls={`${navId}-sheet`}
          expanded={sheet === 'navigation'}
          buttonRef={range ? navOpen : null}
          onClick={() => propose('navigation')}
        />
      ) : null,
    [showNavTrigger, messages.navigation, navId, sheet, range, propose],
  );
  const inspectorCompactButton = useMemo(
    () =>
      showInspectorTrigger ? (
        <PanelButton
          compact
          side="inspector"
          label={messages.inspector}
          controls={`${inspectorId}-sheet`}
          expanded={sheet === 'inspector'}
          buttonRef={range ? inspectorOpen : null}
          onClick={() => propose('inspector')}
        />
      ) : null,
    [showInspectorTrigger, messages.inspector, inspectorId, sheet, range, propose],
  );

  const hasUserHeader = headerPresent && (range === null || userHeaderEl !== null);
  const renderMobileBar =
    (showNavTrigger || showInspectorTrigger) && (!hasUserHeader || range === null);
  const mobileRail = range === 'small' ? leftRail : null;
  const dockControls = {
    navigation: navButton,
    inspector: range === null ? inspectorHidden && inspectorControl : null,
  };
  const hasControlsHeader =
    (!headerPresent || range === null) &&
    Boolean(dockControls.navigation || (inspectorHidden && inspectorButton));
  const activeHeaderEl = hasUserHeader
    ? userHeaderEl
    : hasControlsHeader && !renderMobileBar
      ? fallbackHeaderEl
      : null;
  const hasHeaderSurface =
    range === null
      ? headerPresent || (!renderMobileBar && hasControlsHeader)
      : activeHeaderEl !== null;
  const activeFloatingHeader = floatingHeader && hasHeaderSurface;
  const stageInspectorControl = range !== null && inspectorButton && (
    <div
      className="unica-app-shell-inspector-rail"
      data-unica-app-shell-floating-inspector={dataFlag(activeFloatingHeader && !contained)}
    >
      {inspectorControl}
    </div>
  );

  const hasHeaderProp = header !== undefined && header !== null && header !== false;
  const userHeaderControls = useMemo(
    () =>
      hasHeaderProp
        ? {
            navigation:
              range === null ? (
                navButton || navCompactButton ? (
                  <>
                    {navButton}
                    {navCompactButton}
                  </>
                ) : null
              ) : navDocked ? (
                navButton
              ) : (
                navCompactButton
              ),
            inspector:
              range === null ? (
                (inspectorHidden && inspectorControl) || inspectorCompactButton ? (
                  <>
                    {inspectorHidden && inspectorControl}
                    {inspectorCompactButton}
                  </>
                ) : null
              ) : inspectorDocked ? null : (
                inspectorCompactButton
              ),
            floating: activeFloatingHeader && hasUserHeader,
            headerRef: setUserHeaderEl,
          }
        : null,
    [
      hasHeaderProp,
      range,
      navButton,
      navCompactButton,
      navDocked,
      inspectorHidden,
      inspectorControl,
      inspectorCompactButton,
      inspectorDocked,
      activeFloatingHeader,
      hasUserHeader,
    ],
  );

  const fallbackHeaderControls = useMemo(
    () => ({
      navigation: navButton,
      inspector: range === null ? inspectorHidden && inspectorControl : null,
      floating: activeFloatingHeader && !hasUserHeader,
      headerRef: setFallbackHeaderEl,
    }),
    [navButton, range, inspectorHidden, inspectorControl, activeFloatingHeader, hasUserHeader],
  );

  useScrollLift({
    enabled: activeFloatingHeader,
    source: canvasEl,
    target: activeHeaderEl,
    windowScroll: !contained,
  });
  useFloatingHeaderHeight({
    enabled: activeFloatingHeader,
    header: activeHeaderEl,
    target: canvasShellEl,
    property: '--_shell-floating-header-height',
  });

  const navDockOpen = navPresent && navDocked && !navHidden;
  const inspDockOpen = inspectorPresent && inspectorDocked && !inspectorHidden;
  const observeStage = navDockOpen || inspDockOpen;
  const measureCssWidth =
    inspDockOpen &&
    defaultInspectorWidth === undefined &&
    (inspectorWidth === undefined || inspectorResizable);

  useIsoLayoutEffect(() => {
    if (!stageEl || !observeStage) {
      return;
    }
    const probe = cssWidthProbe.current;
    const sync = (): void => {
      setStageWidth(stageEl.clientWidth);
      if (probe && probe.getClientRects().length) {
        setCssInspectorWidth(probe.offsetWidth);
      }
    };
    sync();
    const view = getLiveView(stageEl.ownerDocument);
    if (!view || typeof view.ResizeObserver !== 'function') {
      return;
    }
    const observer = new view.ResizeObserver(sync);
    observer.observe(stageEl);
    if (probe) {
      observer.observe(probe);
    }
    return () => observer.disconnect();
  }, [stageEl, observeStage, measureCssWidth]);

  const [resizeBasis, { read: readResizeBasis, propose: setResizeBasis }] =
    useStateAuthority<DockResizeBasis | null>({ defaultValue: null });
  useIsoLayoutEffect(() => {
    setResizeBasis(null);
  }, [
    setResizeBasis,
    stageWidth,
    navDockOpen,
    inspDockOpen,
    navMin,
    navMax,
    inspMin,
    inspMax,
    navigationResizable,
    inspectorResizable,
  ]);

  const peerPreferred =
    resizeBasis?.side === 'navigation'
      ? clampBetween(inspWidthRaw ?? inspDefault, inspMin, inspMax)
      : clampBetween(navWidthRaw ?? navDefault, navMin, navMax);
  useIsoLayoutEffect(() => {
    if (
      resizeBasis &&
      peerPreferred !==
        (resizeBasis.side === 'navigation' ? resizeBasis.inspPreferred : resizeBasis.navPreferred)
    ) {
      setResizeBasis(null);
    }
  }, [peerPreferred, resizeBasis, setResizeBasis]);

  function dockGeometry(
    nav: number | null,
    insp: number | null,
    basis: DockResizeBasis | null,
  ): ReturnType<typeof resolveDockGeometry> {
    return resolveDockGeometry({
      stageWidth,
      navOpen: navDockOpen,
      inspOpen: inspDockOpen,
      navPreferred: clampBetween(nav ?? navDefault, navMin, navMax),
      inspPreferred: clampBetween(insp ?? inspDefault, inspMin, inspMax),
      navMin,
      navMax,
      inspMin,
      inspMax,
      navDynamic: nav !== null || navigationResizable,
      inspDynamic: insp !== null || inspectorResizable,
      basis,
    });
  }

  const geometry = dockGeometry(navWidthRaw, inspWidthRaw, resizeBasis);
  // A pointer release can arrive before React paints the preceding continuous move.
  const readGeometry = (): ReturnType<typeof resolveDockGeometry> =>
    dockGeometry(navWidthAuthority.read(), inspWidthAuthority.read(), readResizeBasis());

  function captureResizeBasis(side: AppShellPanel): void {
    if (!navDockOpen || !inspDockOpen) {
      return;
    }
    const nav = navWidthAuthority.read();
    const insp = inspWidthAuthority.read();
    const previous = readResizeBasis();
    const navPreferred = clampBetween(nav ?? navDefault, navMin, navMax);
    const inspPreferred = clampBetween(insp ?? inspDefault, inspMin, inspMax);
    const { navWidth, inspWidth } = dockGeometry(nav, insp, previous);
    const samePeer =
      side === 'navigation'
        ? previous?.inspPreferred === inspPreferred && previous.inspWidth === inspWidth
        : previous?.navPreferred === navPreferred && previous.navWidth === navWidth;
    if (
      (navWidth !== navPreferred || inspWidth !== inspPreferred) &&
      !(previous?.stageWidth === stageWidth && previous.side === side && samePeer)
    ) {
      setResizeBasis({
        side,
        stageWidth,
        // A controlled owner can decline the proposal. Its existing fitted width stays
        // authoritative until the owner actually publishes a new preference.
        navPreferred: side === 'navigation' && navigationWidth === undefined ? null : navPreferred,
        inspPreferred: side === 'inspector' && inspectorWidth === undefined ? null : inspPreferred,
        navWidth,
        inspWidth,
      });
    }
  }

  const navResize: PanelResizeConfig = {
    enabled: navigationResizable,
    width: geometry.navWidth,
    minWidth: navMin,
    maxWidth: geometry.navEffectiveMax,
    defaultWidth: navDefault,
    readWidth: () => readGeometry().navWidth,
    onResize: (next, detail) => {
      captureResizeBasis('navigation');
      navWidthAuthority.propose(
        detail.source === 'reset' ? (defaultNavigationWidth ?? null) : next,
      );
      onNavigationWidthChange?.(next, detail);
    },
    onResizeEnd: onNavigationResizeEnd,
  };
  const inspResize: PanelResizeConfig = {
    enabled: inspectorResizable,
    width: geometry.inspWidth,
    cssWidth:
      inspWidthRaw === null && defaultInspectorWidth === undefined && cssInspectorWidth === null
        ? `clamp(${inspMin}px, var(--_shell-inspector-default-width), ${inspMax}px)`
        : undefined,
    minWidth: inspMin,
    maxWidth: geometry.inspEffectiveMax,
    defaultWidth: inspDefault,
    readWidth: () => readGeometry().inspWidth,
    onResize: (next, detail) => {
      captureResizeBasis('inspector');
      inspWidthAuthority.propose(
        detail.source === 'reset' ? (defaultInspectorWidth ?? null) : next,
      );
      onInspectorWidthChange?.(next, detail);
    },
    onResizeEnd: onInspectorResizeEnd,
  };

  return (
    <div
      {...props}
      ref={assignStage}
      className={cx('unica-app-shell-stage', className)}
      data-unica-app-shell-unmeasured={dataFlag(range === null)}
      data-unica-app-shell-inspector-dock={
        range !== null && inspectorButton ? (inspectorHidden ? 'collapsed' : 'open') : undefined
      }
    >
      {measureCssWidth && (
        <span aria-hidden="true" className="unica-app-shell-width-probe" ref={cssWidthProbe} />
      )}
      {(navigation || leftRail) && (
        <Panel
          frame={frame}
          side="navigation"
          present={navPresent}
          inspect={inspectNav}
          id={navId}
          rail={mobileRail}
          control={null}
          mode={presentation(navDocked, navHidden, sheet === 'navigation')}
          resize={navResize}
          trigger={navOpen}
          canvas={canvas}
          transfer={transfer}
          returnToCanvas={navigated || !navCompact}
          dismiss={(native) => dismiss('navigation', native)}
        >
          {navigation}
        </Panel>
      )}
      <div
        ref={setCanvasShellEl}
        className="unica-app-shell-canvas"
        data-unica-app-shell-floating-header={dataFlag(activeFloatingHeader)}
      >
        {renderMobileBar && (
          <div className="unica-app-shell-mobile-bar">
            {showNavTrigger && (
              <PanelButton
                compact
                side="navigation"
                label={messages.navigation}
                controls={`${navId}-sheet`}
                expanded={sheet === 'navigation'}
                buttonRef={range && !hasUserHeader ? navOpen : null}
                onClick={() => propose('navigation')}
              />
            )}
            {showInspectorTrigger && (
              <PanelButton
                compact
                side="inspector"
                label={messages.inspector}
                controls={`${inspectorId}-sheet`}
                expanded={sheet === 'inspector'}
                buttonRef={range && !hasUserHeader ? inspectorOpen : null}
                onClick={() => propose('inspector')}
              />
            )}
          </div>
        )}
        <div className="unica-app-shell-header-slot" ref={inspectHeader}>
          <HeaderContext value={userHeaderControls}>{header}</HeaderContext>
          {hasControlsHeader && (
            <HeaderContext value={fallbackHeaderControls}>
              <AppShellHeader className="unica-app-shell-controls-header" />
            </HeaderContext>
          )}
        </div>
        {subbar}
        <Canvas
          id={frame.canvasId}
          ref={assignCanvas}
          tabIndex={-1}
          aria-label={canvasLabel ?? messages.canvas}
          className="unica-app-shell-main unica-scrollbar"
        >
          <StickyCanvasContext value={scrollContext}>{children}</StickyCanvasContext>
        </Canvas>
      </div>
      {stageInspectorControl}
      {inspector && (
        <Panel
          frame={frame}
          side="inspector"
          present={inspectorPresent}
          inspect={inspectInspector}
          id={inspectorId}
          rail={null}
          control={range === null ? !inspectorHidden && inspectorControl : null}
          hasDockControl={range !== null && Boolean(inspectorButton) && !inspectorHidden}
          mode={presentation(inspectorDocked, inspectorHidden, sheet === 'inspector')}
          resize={inspResize}
          trigger={inspectorOpen}
          canvas={canvas}
          transfer={transfer}
          returnToCanvas={!inspectorCompact}
          dismiss={(native) => dismiss('inspector', native)}
        >
          {inspector}
        </Panel>
      )}
    </div>
  );
}
