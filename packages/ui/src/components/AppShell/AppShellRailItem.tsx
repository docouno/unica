import { use } from 'react';
import type { ComponentPropsWithRef, ReactElement } from 'react';
import { Slot, requireSlotChild, resolveSlotProps } from '../../core/Slot.js';
import { cx, dataFlag } from '../../core/cx.js';
import { guardActivation } from '../../core/guardActivation.js';
import { Icon } from '../Icon/Icon.js';
import { Kbd } from '../Kbd/Kbd.js';
import { Tooltip } from '../Tooltip/Tooltip.js';
import { RailContext } from './context.js';
import type { AppShellRailItemProps } from './types.js';
import './app-shell.css';

type AnchorProps = ComponentPropsWithRef<'a'>;

function stripAsChild<Props extends { readonly asChild?: boolean | undefined }>(
  props: Props,
): Omit<Props, 'asChild'> {
  const rest = { ...props };
  delete (rest as { asChild?: boolean | undefined }).asChild;
  return rest;
}

/** Renders a workspace rail destination that adapts automatically between icon rail and navigation sheet modes. */
export function AppShellRailItem({
  icon,
  label,
  shortcut,
  active = false,
  badge,
  disabled = false,
  mode: modeProp,
  tooltipSide = 'end',
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-current': ariaCurrent,
  ...host
}: AppShellRailItemProps): ReactElement {
  const contextMode = use(RailContext);

  const mode = modeProp ?? contextMode;
  const isRail = mode === 'rail';
  const hasBadge = badge !== undefined && badge !== null && badge !== false;
  const primitiveBadge =
    typeof badge === 'string' || typeof badge === 'number' ? String(badge).trim() : '';
  const current = ariaCurrent ?? (active ? 'page' : undefined);
  const resolvedAriaLabel = isRail
    ? (ariaLabel ??
      (ariaLabelledBy ? undefined : primitiveBadge ? `${label}, ${primitiveBadge}` : label))
    : ariaLabel;
  const classes = cx('unica-app-shell-rail-item', className);
  const dataAttrs = {
    'data-unica-app-shell-rail-item-mode': mode,
    'data-unica-app-shell-rail-item-active': dataFlag(active),
    'data-unica-app-shell-rail-item-disabled': dataFlag(disabled),
  };

  const content = isRail ? (
    <>
      <span className="unica-app-shell-rail-item-icon" aria-hidden="true">
        <Icon icon={icon} usage="slot" size="m" />
      </span>
      {hasBadge && (
        <span className="unica-app-shell-rail-item-badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </>
  ) : (
    <>
      <span className="unica-app-shell-rail-item-icon" aria-hidden="true">
        <Icon icon={icon} usage="slot" size="m" />
      </span>
      <span className="unica-app-shell-rail-item-label" dir="auto">
        {label}
      </span>
      {shortcut && (
        <span className="unica-app-shell-rail-item-shortcut" aria-hidden="true" dir="ltr">
          <Kbd size="s">{shortcut}</Kbd>
        </span>
      )}
      {hasBadge && <span className="unica-app-shell-rail-item-badge">{badge}</span>}
    </>
  );

  let trigger: ReactElement;
  if (host.asChild) {
    const { children, ref, ...slotProps } = stripAsChild(host);
    const child = requireSlotChild<HTMLAnchorElement>(children, 'AppShellRailItem asChild');
    const merged = disabled
      ? (resolveSlotProps({ slotProps, childProps: { ...child.props } }) as AnchorProps)
      : undefined;
    trigger = (
      <Slot<HTMLAnchorElement>
        {...slotProps}
        ref={ref}
        className={classes}
        aria-label={resolvedAriaLabel}
        aria-labelledby={ariaLabelledBy}
        slotContent={content}
        slotOwned={{
          ...dataAttrs,
          'aria-current': current,
          ...(merged && {
            href: undefined,
            target: undefined,
            download: undefined,
            rel: undefined,
            ping: undefined,
            hrefLang: undefined,
            referrerPolicy: undefined,
            role: 'link',
            tabIndex: -1,
            'aria-disabled': true,
            ...guardActivation(merged, () => true),
          }),
        }}
      >
        {child}
      </Slot>
    );
  } else {
    const { type = 'button', ref, ...buttonProps } = stripAsChild(host);
    delete (buttonProps as { children?: unknown }).children;
    trigger = (
      <button
        {...buttonProps}
        {...dataAttrs}
        ref={ref}
        type={type}
        disabled={disabled}
        className={classes}
        aria-label={resolvedAriaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-current={current}
      >
        {content}
      </button>
    );
  }

  return isRail ? (
    <Tooltip label={label} shortcut={shortcut} side={tooltipSide} disabled={disabled}>
      {trigger}
    </Tooltip>
  ) : (
    trigger
  );
}
