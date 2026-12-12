import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import './stat-tile.css';

interface StatTileProps extends ComponentPropsWithoutRef<'dl'> {
  label: string;
  value: string | number;
  total?: number | string | undefined;
  detail?: ReactNode;
}

export function StatTilePreview({ label, value, total, detail, ...list }: StatTileProps) {
  return (
    <dl {...list} className="stat-tile-preview">
      <dt>{label}</dt>
      <dd>
        <strong dir="auto">
          {value}
          {total !== undefined && <span className="stat-tile-preview-total"> / {total}</span>}
        </strong>
        {detail}
      </dd>
    </dl>
  );
}
