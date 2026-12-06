import { useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { useControllableState } from '../../core/useControllableState.js';
import { readNavigation } from '../../internal/navigation/collection.js';
import type { NavigationNode } from '../../internal/navigation/collection.js';
import { countLabel } from '../../internal/navigation/RowContent.js';
import { NavItem, NavigationRow } from './NavItem.js';
import type { NavItemProps, NavListProps } from './types.js';
import './nav-list.css';

function expandedPath(
  items: readonly NavigationNode<NavItemProps>[],
  value: string | null,
): Set<string> {
  const path = new Set<string>();
  function visit(item: NavigationNode<NavItemProps>): boolean {
    if (item.key === value) {
      return true;
    }
    if (item.children.some(visit)) {
      path.add(item.key);
      return true;
    }
    return false;
  }
  items.some(visit);
  return path;
}

/** Groups native destinations and collapsible lists under one navigation landmark. */
export function NavList({
  label,
  value,
  defaultValue = null,
  onValueChange,
  onActivate,
  formatCount = countLabel,
  selectionTone = 'neutral',
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  className,
  children,
  ...attrs
}: NavListProps): ReactElement {
  const id = useId();
  const [current, request] = useControllableState<string | null>({
    value,
    defaultValue,
    onChange: (key) => {
      if (key !== null) {
        onValueChange?.(key);
      }
    },
  });
  const items = useMemo(() => readNavigation(children, NavItem, 'NavList'), [children]);
  const [initialGroups] = useState(() => expandedPath(items, current));
  function select(key: string): void {
    if (key !== current) {
      request(key);
    }
  }

  return (
    <nav
      {...attrs}
      tabIndex={-1}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy ?? (!ariaLabel && label ? id : undefined)}
      className={cx('unica-nav-list', className)}
      data-unica-navigation-selection-tone={selectionTone}
    >
      {label && (
        <div className="unica-navigation-heading" id={id}>
          {label}
        </div>
      )}
      <ul className="unica-navigation-list" role="list">
        {items.map((item) => (
          <NavigationRow
            key={item.key}
            item={item}
            value={current}
            initialGroups={initialGroups}
            select={select}
            activate={onActivate}
            formatCount={formatCount}
          />
        ))}
      </ul>
    </nav>
  );
}
