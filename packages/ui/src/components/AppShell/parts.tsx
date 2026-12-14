import { use, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { AsideContext, FrameContext, HeaderContext } from './context.js';
import type {
  AppShellAsideProps,
  AppShellHeaderProps,
  AppShellPaneProps,
  AppShellPresentation,
  AppShellSubbarProps,
} from './types.js';
import { useFloatingHeaderHeight, useScrollLift } from './useScrollLift.js';
import './app-shell.css';

/** Keeps panel actions and footer in view around a separately scrolling body. */
export function AppShellAside(props: AppShellAsideProps): ReactElement {
  return <AsideFrame {...props} pane={false} />;
}

/** Adds a scrolling section beside the shell's primary aside without repeating its controls. */
export function AppShellPane(props: AppShellPaneProps): ReactElement {
  return <AsideFrame {...props} pane />;
}

function AsideFrame({
  pane,
  title,
  leading,
  actions,
  footer,
  floatingHeader = false,
  bodyLayout = 'scroll',
  children,
  className,
  onPresentationChange,
  ref,
  ...props
}: AppShellAsideProps & { readonly pane: boolean }): ReactElement {
  const Root = pane ? 'section' : 'aside';
  const frame = use(FrameContext);
  const panel = use(AsideContext);
  const titleId = useId();
  const asideRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const previous = useRef<AppShellPresentation | null>(null);
  const [asideEl, setAsideEl] = useState<HTMLElement | null>(null);
  const [asideHeaderEl, setAsideHeaderEl] = useState<HTMLDivElement | null>(null);
  const [asideBodyEl, setAsideBodyEl] = useState<HTMLDivElement | null>(null);
  const assignAside = useMemo(() => mergeRefs<HTMLElement>(asideRef, setAsideEl, ref), [ref]);
  const mode = panel?.presentation;
  const inspector = pane ? undefined : panel?.inspectorSheet;
  const sheetHeader = inspector?.header?.id === titleId ? inspector.header : undefined;
  const register = inspector?.register;
  const hasDockControl = !pane && Boolean(panel?.control || panel?.hasDockControl);
  const hasHeader = Boolean(
    (title !== undefined && title !== null) || leading || actions || hasDockControl || sheetHeader,
  );
  const panelScroller = panel?.panelScroller;
  const asideUsesWindowScroll = Boolean(frame && !frame.contained && mode !== 'drawer-open');
  const activeFloatingHeader =
    floatingHeader &&
    hasHeader &&
    (bodyLayout === 'scroll' || asideUsesWindowScroll || Boolean(panelScroller));

  useIsoLayoutEffect(() => {
    if (register && asideRef.current && titleRef.current) {
      return register({ aside: asideRef.current, title: titleRef.current });
    }
  }, [register]);

  useIsoLayoutEffect(() => {
    if (mode && mode !== previous.current) {
      previous.current = mode;
      onPresentationChange?.(mode);
    }
  }, [mode, onPresentationChange]);

  useScrollLift({
    enabled: activeFloatingHeader,
    source: panelScroller ?? asideBodyEl,
    target: asideHeaderEl,
    windowScroll: asideUsesWindowScroll,
  });
  useFloatingHeaderHeight({
    enabled: activeFloatingHeader,
    header: asideHeaderEl,
    target: asideEl,
    property: '--_shell-aside-header-height',
  });

  const leadingContent = leading && (
    <div key="leading" className="unica-app-shell-aside-leading">
      {leading}
    </div>
  );
  const titleContent = (
    <div
      key="title"
      ref={titleRef}
      id={titleId}
      role={sheetHeader?.supplyHeadingRole ? 'heading' : undefined}
      aria-level={sheetHeader?.supplyHeadingRole ? 2 : undefined}
      className="unica-app-shell-aside-title-content"
      hidden={sheetHeader?.kind === 'empty' || undefined}
    >
      {title}
    </div>
  );

  return (
    <Root
      aria-label={pane ? undefined : panel?.name}
      {...props}
      ref={assignAside}
      className={cx('unica-app-shell-aside', className)}
      data-unica-app-shell-floating-header={dataFlag(activeFloatingHeader)}
      data-unica-app-shell-pane={dataFlag(pane)}
      data-unica-app-shell-aside-layout={bodyLayout === 'panes' ? 'panes' : undefined}
    >
      {(hasHeader || inspector) && (
        <div
          ref={setAsideHeaderEl}
          className="unica-app-shell-aside-header"
          hidden={!hasHeader || undefined}
          data-unica-app-shell-floating-header={dataFlag(activeFloatingHeader)}
          data-unica-app-shell-has-dock-control={dataFlag(hasDockControl || Boolean(sheetHeader))}
          data-unica-app-shell-aside-sheet-header={dataFlag(Boolean(sheetHeader))}
        >
          <div className="unica-app-shell-aside-title">
            {sheetHeader?.kind === 'static'
              ? [titleContent, inspector?.close, leadingContent]
              : [sheetHeader && inspector?.close, leadingContent, titleContent]}
            {sheetHeader?.kind === 'empty' && (
              <h2 className="unica-app-shell-sheet-title">{panel?.name}</h2>
            )}
          </div>
          {actions && <div className="unica-app-shell-aside-actions">{actions}</div>}
          {!pane && panel?.control}
        </div>
      )}
      <div
        ref={setAsideBodyEl}
        className={cx('unica-app-shell-aside-body', bodyLayout !== 'panes' && 'unica-scrollbar')}
      >
        {children}
      </div>
      {footer && <div className="unica-app-shell-aside-footer">{footer}</div>}
    </Root>
  );
}

/** Aligns the stage's dock controls with the workspace title and actions. */
export function AppShellHeader({
  children,
  actions,
  className,
  ref,
  ...props
}: AppShellHeaderProps): ReactElement {
  const controls = use(HeaderContext);
  const assignHeader = useMemo(
    () => mergeRefs<HTMLDivElement>(controls?.headerRef, ref),
    [controls?.headerRef, ref],
  );
  return (
    <div
      {...props}
      ref={assignHeader}
      className={cx('unica-app-shell-header', className)}
      data-unica-app-shell-floating-header={dataFlag(controls?.floating)}
    >
      <div className="unica-app-shell-header-content">
        {controls?.navigation}
        {children}
      </div>
      {actions && <div className="unica-app-shell-header-actions">{actions}</div>}
      {controls?.inspector}
    </div>
  );
}

/** Places a wrapping row of related tools between the header and canvas. */
export function AppShellSubbar({
  children,
  actions,
  className,
  ...props
}: AppShellSubbarProps): ReactElement {
  return (
    <div {...props} className={cx('unica-app-shell-subbar', className)}>
      <div className="unica-app-shell-subbar-content">{children}</div>
      {actions && <div className="unica-app-shell-subbar-actions">{actions}</div>}
    </div>
  );
}
