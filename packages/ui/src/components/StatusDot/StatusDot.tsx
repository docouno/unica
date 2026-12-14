import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import type { StatusDotProps } from './types.js';
import './status-dot.css';
/** A filled or hollow marker, decorative unless given its own label. */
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
      className={cx('unica-status-dot', className)}
      data-unica-status-dot-active={dataFlag(active)}
      data-unica-mark-status={status}
      role={name ? 'img' : undefined}
    />
  );
}
