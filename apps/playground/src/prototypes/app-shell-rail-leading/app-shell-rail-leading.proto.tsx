import { Kbd, Tooltip } from '@docouno/unica';
import type { AppShellRailPresentation } from '@docouno/unica';
import type { ComponentPropsWithRef, ReactElement, ReactNode, Ref } from 'react';
import './app-shell-rail-leading.css';

interface RailLeadingItemProps extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'ref'> {
  readonly mode: AppShellRailPresentation;
  readonly label: string;
  readonly leading: ReactNode;
  readonly href?: string;
  readonly active?: boolean;
  readonly badge?: number;
  readonly shortcut?: string;
  readonly ref?: Ref<HTMLButtonElement | HTMLAnchorElement>;
}

// Models the shipped rail geometry inside the live shell using semantic tokens.
export function RailLeadingItem({
  label,
  leading,
  mode,
  href,
  active,
  disabled,
  badge,
  shortcut,
  ref,
  ...buttonProps
}: RailLeadingItemProps): ReactElement {
  const rail = mode === 'rail';
  const chrome = {
    className: 'rail-leading-proto',
    'data-presentation': mode,
    'aria-current': active ? ('page' as const) : undefined,
    'aria-label': rail ? (badge === undefined ? label : `${label}, ${badge}`) : undefined,
  };
  const contents = (
    <>
      <span className="rail-leading-proto-slot" aria-hidden="true">
        {leading}
      </span>
      {!rail && (
        <span className="rail-leading-proto-label" dir="auto">
          {label}
        </span>
      )}
      {!rail && shortcut && (
        <span className="rail-leading-proto-shortcut" aria-hidden="true" dir="ltr">
          <Kbd size="s">{shortcut}</Kbd>
        </span>
      )}
      {badge !== undefined && (
        <span className="rail-leading-proto-badge" aria-hidden={rail || undefined}>
          {badge}
        </span>
      )}
    </>
  );
  const host = href ? (
    <a
      {...chrome}
      ref={ref as Ref<HTMLAnchorElement>}
      href={disabled ? undefined : href}
      role={disabled ? 'link' : undefined}
      aria-disabled={disabled || undefined}
    >
      {contents}
    </a>
  ) : (
    <button
      type="button"
      {...buttonProps}
      {...chrome}
      ref={ref as Ref<HTMLButtonElement>}
      disabled={disabled}
    >
      {contents}
    </button>
  );
  return rail ? (
    <Tooltip label={label} shortcut={shortcut} side="end" disabled={disabled}>
      {host}
    </Tooltip>
  ) : (
    host
  );
}
