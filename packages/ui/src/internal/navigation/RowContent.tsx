import type { ReactElement, ReactNode, Ref } from 'react';
import type { GlyphSource } from '../../core/glyph.js';
import { Icon } from '../../components/Icon/Icon.js';
import './navigation.css';

export function countLabel(count: number): string {
  return `${count} ${count === 1 ? 'item' : 'items'}`;
}

export function RowContent({
  label,
  icon,
  fallbackIcon,
  count,
  labelRef,
}: {
  readonly label: string;
  readonly icon?: GlyphSource | undefined;
  readonly fallbackIcon?: ReactNode | undefined;
  readonly count?: number | undefined;
  readonly labelRef?: Ref<HTMLSpanElement> | undefined;
}): ReactElement {
  return (
    <>
      {icon ? <Icon usage="slot" icon={icon} className="unica-navigation-icon" /> : fallbackIcon}
      <span className="unica-navigation-label" dir="auto" ref={labelRef}>
        {label}
      </span>
      {count !== undefined && (
        <span className="unica-navigation-count" dir="ltr" aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </>
  );
}
