import { use, useRef } from 'react';
import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { AsideContext, HeaderContext } from './context.js';
import type {
  AppShellAsideProps,
  AppShellHeaderProps,
  AppShellPresentation,
  AppShellSubbarProps,
} from './types.js';
import './app-shell.css';

/** Keeps panel actions and footer in view around a separately scrolling body. */
export function AppShellAside({
  title,
  leading,
  actions,
  footer,
  children,
  className,
  onPresentationChange,
  ...props
}: AppShellAsideProps): ReactElement {
  const panel = use(AsideContext);
  const previous = useRef<AppShellPresentation | null>(null);
  const mode = panel?.presentation;
  useIsoLayoutEffect(() => {
    if (mode && mode !== previous.current) {
      previous.current = mode;
      onPresentationChange?.(mode);
    }
  }, [mode, onPresentationChange]);
  return (
    <aside aria-label={panel?.name} {...props} className={cx('unica-app-shell-aside', className)}>
      {((title !== undefined && title !== null) || leading || actions || panel?.control) && (
        <div className="unica-app-shell-aside-header">
          <div className="unica-app-shell-aside-title">
            {leading}
            {title}
          </div>
          {actions && <div className="unica-app-shell-aside-actions">{actions}</div>}
          {panel?.control}
        </div>
      )}
      <div className="unica-app-shell-aside-body unica-scrollbar unica-scrollbar--compact">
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
  ...props
}: AppShellHeaderProps): ReactElement {
  const controls = use(HeaderContext);
  return (
    <div {...props} className={cx('unica-app-shell-header', className)}>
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
