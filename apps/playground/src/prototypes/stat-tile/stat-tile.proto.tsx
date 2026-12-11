import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import './stat-tile.css';

interface StatTileProps extends ComponentPropsWithoutRef<'dl'> {
  label: string;
  value: string | number;
  detail?: ReactNode;
}

export function StatTilePreview({ label, value, detail, ...list }: StatTileProps) {
  return (
    <dl {...list} className="stat-tile-preview">
      <dt>{label}</dt>
      <dd>
        <strong dir="auto">{value}</strong>
        {detail}
      </dd>
    </dl>
  );
}
