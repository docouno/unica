import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cx } from '../../core/cx.js';
import './stat-tile.css';
export interface StatTileProps extends Omit<ComponentPropsWithRef<'dl'>, 'children'> {
  readonly label: string;
  readonly value: number | string;
  readonly total?: number | string | undefined;
  readonly detail?: ReactNode;
}

/** A passive metric with an optional total and supporting status or trend. */
export function StatTile({
  label,
  value,
  total,
  detail,
  className,
  ...props
}: StatTileProps): ReactElement {
  return (
    <dl {...props} className={cx('unica-stat-tile', className)}>
      <dt>{label}</dt>
      <dd>
        <strong dir="auto">
          {value}
          {total !== undefined && <span className="unica-stat-tile-total"> / {total}</span>}
        </strong>
        {detail}
      </dd>
    </dl>
  );
}
