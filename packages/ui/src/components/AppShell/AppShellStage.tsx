import { use, useId, useInsertionEffect, useMemo, useRef, useState } from 'react';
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
}): {
  readonly navWidth: number;
  readonly inspWidth: number;
  readonly navEffectiveMax: number;
  readonly inspEffectiveMax: number;
} {
  let navWidth = navPreferred;
  let inspWidth = inspPreferred;

  if (stageWidth > 0) {
    const available = Math.max(0, stageWidth - MIN_CANVAS_WIDTH);
    if (navOpen && !inspOpen) {
      navWidth = clampBetween(navPreferred, navMin, Math.max(navMin, Math.min(navMax, available)));
    } else if (!navOpen && inspOpen) {
      inspWidth = clampBetween(
        inspPreferred,
        inspMin,
        Math.max(inspMin, Math.min(inspMax, available)),
      );
    } else if (navOpen && inspOpen) {
      if (navDynamic && !inspDynamic) {
        navWidth = clampBetween(
          navPreferred,
          navMin,
          Math.max(navMin, Math.min(navMax, available - inspPreferred)),
        );
      } else if (!navDynamic && inspDynamic) {
        inspWidth = clampBetween(
          inspPreferred,
          inspMin,
          Math.max(inspMin, Math.min(inspMax, available - navPreferred)),
        );
      } else if (navDynamic && inspDynamic) {
        const overflow = navPreferred + inspPreferred - available;
        if (overflow > 0) {
          const navSlack = Math.max(0, navPreferred - navMin);
          const inspSlack = Math.max(0, inspPreferred - inspMin);
          const totalSlack = navSlack + inspSlack;
          if (totalSlack > 0) {
            const trim = Math.min(overflow, totalSlack);
            const navTrim = Math.min(navSlack, Math.round((trim * navSlack) / totalSlack));
            const inspTrim = Math.min(inspSlack, trim - navTrim);
            const remainder = trim - navTrim - inspTrim;
            navWidth = navPreferred - navTrim - Math.min(navSlack - navTrim, remainder);
            inspWidth = inspPreferred - inspTrim;
          } else {
            navWidth = navMin;
            inspWidth = inspMin;
          }
        }
      }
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
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(0);
  const assignStage = useMemo(() => mergeRefs(stageRef, setStageEl, ref), [ref]);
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
  const [navWidthRaw, navWidthAuthority] = useStateAuthority<number>({
    value: navigationWidth,
    defaultValue: navDefault,
  });
  const [navUserResized, setNavUserResized] = useState(false);
  const inspMin = Math.max(0, Math.round(inspectorMinWidth));
  const inspMax = Math.max(inspMin, Math.round(inspectorMaxWidth));
  const inspDefault = clampBetween(
    defaultInspectorWidth ?? DEFAULT_INSPECTOR_WIDTH,
    inspMin,
    inspMax,
  );
  const [inspWidthRaw, inspWidthAuthority] = useStateAuthority<number>({
    value: inspectorWidth,
    defaultValue: inspDefault,
  });
  const [inspUserResized, setInspUserResized] = useState(false);
  const resizeCallbacksRef = useRef({
    onNavigationWidthChange,
    onNavigationResizeEnd,
    onInspectorWidthChange,
    onInspectorResizeEnd,
  });
  useInsertionEffect(() => {
    resizeCallbacksRef.current = {
      onNavigationWidthChange,
      onNavigationResizeEnd,
      onInspectorWidthChange,
      onInspectorResizeEnd,
    };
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

  const navCustomWidth =
    navigationWidth !== undefined || defaultNavigationWidth !== undefined || navUserResized;
  const inspCustomWidth =
    inspectorWidth !== undefined || defaultInspectorWidth !== undefined || inspUserResized;
  const observeStage =
    navigationResizable || inspectorResizable || navCustomWidth || inspCustomWidth;

  useIsoLayoutEffect(() => {
    if (!stageEl || !observeStage) {
      setStageWidth(0);
      return;
    }
    const readWidth = (): number =>
      Math.round(stageEl.clientWidth || stageEl.getBoundingClientRect().width);
    const sync = (): void => {
      const next = readWidth();
      setStageWidth((prev) => (prev === next ? prev : next));
    };
    sync();
    const view = getLiveView(stageEl.ownerDocument);
    if (!view || typeof view.ResizeObserver !== 'function') {
      return;
    }
    const observer = new view.ResizeObserver(sync);
    observer.observe(stageEl);
    return () => {
      observer.disconnect();
    };
  }, [stageEl, observeStage]);

  const navDockOpen = navPresent && navDocked && !navHidden;
  const inspDockOpen = inspectorPresent && inspectorDocked && !inspectorHidden;
  const navPreferred = clampBetween(navWidthRaw, navMin, navMax);
  const inspPreferred = clampBetween(inspWidthRaw, inspMin, inspMax);

  const geometry = resolveDockGeometry({
    stageWidth,
    navOpen: navDockOpen,
    inspOpen: inspDockOpen,
    navPreferred,
    inspPreferred,
    navMin,
    navMax,
    inspMin,
    inspMax,
    navDynamic: navCustomWidth || navigationResizable,
    inspDynamic: inspCustomWidth || inspectorResizable,
  });

  const geometryInputRef = useRef({
    stageWidth,
    navDockOpen,
    inspDockOpen,
    navMin,
    navMax,
    inspMin,
    inspMax,
    navDynamic: navCustomWidth || navigationResizable,
    inspDynamic: inspCustomWidth || inspectorResizable,
    navWidthAuthority,
    inspWidthAuthority,
  });
  useInsertionEffect(() => {
    geometryInputRef.current = {
      stageWidth,
      navDockOpen,
      inspDockOpen,
      navMin,
      navMax,
      inspMin,
      inspMax,
      navDynamic: navCustomWidth || navigationResizable,
      inspDynamic: inspCustomWidth || inspectorResizable,
      navWidthAuthority,
      inspWidthAuthority,
    };
  });

  const readLiveGeometry = (): ReturnType<typeof resolveDockGeometry> => {
    const input = geometryInputRef.current;
    const liveStageWidth = stageRef.current
      ? Math.round(stageRef.current.clientWidth || stageRef.current.getBoundingClientRect().width)
      : 0;
    return resolveDockGeometry({
      stageWidth: liveStageWidth > 0 ? liveStageWidth : input.stageWidth,
      navOpen: input.navDockOpen,
      inspOpen: input.inspDockOpen,
      navPreferred: clampBetween(input.navWidthAuthority.read(), input.navMin, input.navMax),
      inspPreferred: clampBetween(input.inspWidthAuthority.read(), input.inspMin, input.inspMax),
      navMin: input.navMin,
      navMax: input.navMax,
      inspMin: input.inspMin,
      inspMax: input.inspMax,
      navDynamic: input.navDynamic,
      inspDynamic: input.inspDynamic,
    });
  };

  const navResize: PanelResizeConfig = useMemo(
    () => ({
      enabled: navigationResizable,
      width: geometry.navWidth,
      customWidth: navCustomWidth,
      defaultWidth: navDefault,
      minWidth: navMin,
      maxWidth: navMax,
      effectiveMaxWidth: geometry.navEffectiveMax,
      effectiveMax: () => readLiveGeometry().navEffectiveMax,
      clamp: (value) => clampBetween(value, navMin, readLiveGeometry().navEffectiveMax),
      readWidth: () => readLiveGeometry().navWidth,
      onResize: (next, detail) => {
        setNavUserResized(true);
        geometryInputRef.current.navWidthAuthority.propose(next);
        resizeCallbacksRef.current.onNavigationWidthChange?.(next, detail);
      },
      onResizeEnd: (next, detail) => {
        resizeCallbacksRef.current.onNavigationResizeEnd?.(next, detail);
      },
    }),
    [
      navigationResizable,
      geometry.navWidth,
      geometry.navEffectiveMax,
      navCustomWidth,
      navDefault,
      navMin,
      navMax,
    ],
  );
  const inspResize: PanelResizeConfig = useMemo(
    () => ({
      enabled: inspectorResizable,
      width: geometry.inspWidth,
      customWidth: inspCustomWidth,
      defaultWidth: inspDefault,
      minWidth: inspMin,
      maxWidth: inspMax,
      effectiveMaxWidth: geometry.inspEffectiveMax,
      effectiveMax: () => readLiveGeometry().inspEffectiveMax,
      clamp: (value) => clampBetween(value, inspMin, readLiveGeometry().inspEffectiveMax),
      readWidth: () => readLiveGeometry().inspWidth,
      onResize: (next, detail) => {
        setInspUserResized(true);
        geometryInputRef.current.inspWidthAuthority.propose(next);
        resizeCallbacksRef.current.onInspectorWidthChange?.(next, detail);
      },
      onResizeEnd: (next, detail) => {
        resizeCallbacksRef.current.onInspectorResizeEnd?.(next, detail);
      },
    }),
    [
      inspectorResizable,
      geometry.inspWidth,
      geometry.inspEffectiveMax,
      inspCustomWidth,
      inspDefault,
      inspMin,
      inspMax,
    ],
  );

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
