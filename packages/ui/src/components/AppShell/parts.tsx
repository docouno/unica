import { use, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { AsideContext, FrameContext, HeaderContext } from './context.js';
import type {
  AppShellAsideProps,
  AppShellHeaderProps,
  AppShellPresentation,
  AppShellSubbarProps,
} from './types.js';
import { useFloatingHeaderHeight, useScrollLift } from './useScrollLift.js';
import './app-shell.css';

/** Keeps panel actions and footer in view around a separately scrolling body. */
export function AppShellAside({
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
}: AppShellAsideProps): ReactElement {
  const frame = use(FrameContext);
  const panel = use(AsideContext);
  const previous = useRef<AppShellPresentation | null>(null);
  const [asideEl, setAsideEl] = useState<HTMLElement | null>(null);
  const [asideHeaderEl, setAsideHeaderEl] = useState<HTMLDivElement | null>(null);
  const [asideBodyEl, setAsideBodyEl] = useState<HTMLDivElement | null>(null);
  const assignAside = useMemo(() => mergeRefs<HTMLElement>(setAsideEl, ref), [ref]);
  const mode = panel?.presentation;
  const hasDockControl = Boolean(panel?.control || panel?.hasDockControl);
  const hasHeader = Boolean(
    (title !== undefined && title !== null) || leading || actions || hasDockControl,
  );
  const sheetScroller = panel?.sheetScroller;
  const asideUsesWindowScroll = Boolean(frame && !frame.contained && mode !== 'drawer-open');
  const activeFloatingHeader =
    floatingHeader &&
    hasHeader &&
    (bodyLayout === 'scroll' || asideUsesWindowScroll || Boolean(sheetScroller));

  useIsoLayoutEffect(() => {
    if (mode && mode !== previous.current) {
      previous.current = mode;
      onPresentationChange?.(mode);
    }
  }, [mode, onPresentationChange]);

  useScrollLift({
    enabled: activeFloatingHeader,
    source: sheetScroller ?? asideBodyEl,
    target: asideHeaderEl,
    windowScroll: asideUsesWindowScroll,
  });
  useFloatingHeaderHeight({
    enabled: activeFloatingHeader && !asideUsesWindowScroll && !sheetScroller,
    header: asideHeaderEl,
    target: asideEl,
    property: '--_shell-aside-header-height',
  });

  return (
    <aside
      aria-label={panel?.name}
      {...props}
      ref={assignAside}
      className={cx('unica-app-shell-aside', className)}
      data-unica-app-shell-floating-header={dataFlag(activeFloatingHeader)}
      data-unica-app-shell-aside-layout={bodyLayout === 'panes' ? 'panes' : undefined}
    >
      {hasHeader && (
        <div
          ref={setAsideHeaderEl}
          className="unica-app-shell-aside-header"
          data-unica-app-shell-floating-header={dataFlag(activeFloatingHeader)}
          data-unica-app-shell-has-dock-control={dataFlag(hasDockControl)}
        >
          <div className="unica-app-shell-aside-title">
            {leading}
            {title}
          </div>
          {actions && <div className="unica-app-shell-aside-actions">{actions}</div>}
          {panel?.control}
        </div>
      )}
      <div
        ref={setAsideBodyEl}
        className={cx('unica-app-shell-aside-body', bodyLayout !== 'panes' && 'unica-scrollbar')}
      >
        {children}
      </div>
      {footer && <div className="unica-app-shell-aside-footer">{footer}</div>}
    </aside>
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
