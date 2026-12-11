import type { BadgeStatus } from '@docouno/unica';
import type { ComponentPropsWithoutRef, ReactElement } from 'react';
import './status-dot.css';

interface StatusDotProps extends Omit<
  ComponentPropsWithoutRef<'span'>,
  | 'aria-hidden'
  | 'aria-label'
  | 'aria-labelledby'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'role'
  | 'tabIndex'
> {
  readonly status?: BadgeStatus;
  readonly active?: boolean;
  readonly label?: string;
}

export function StatusDot({
  status = 'neutral',
  active = true,
  label,
  className,
  ...props
}: StatusDotProps): ReactElement {
  const name = label?.trim();

  return (
    <span
      {...props}
      aria-hidden={name ? undefined : true}
      aria-label={name || undefined}
      className={['status-dot-preview', className].filter(Boolean).join(' ')}
      data-active={active ? '' : undefined}
      data-unica-mark-status={status}
      role={name ? 'img' : undefined}
    />
  );
}
