import type { Position } from './TreeWindow.js';
import '../List/drag.css';
import { useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { warnOnce } from '../../core/devWarning.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import type { RovingItemProps } from '../../core/collections/useRovingFocus.js';
import { CaretGlyph } from '../../internal/glyphs/index.js';
import type { NavigationNode } from '../../internal/navigation/collection.js';
import { isPrimaryActivation } from '../../internal/navigation/links.js';
import { RowContent } from '../../internal/navigation/RowContent.js';
import { TooltipView } from '../Tooltip/Tooltip.js';
import { TreeGlyph } from '../../internal/glyphs/tree.js';
import type { TreeItemProps } from './types.js';

/** Declares one selectable row and its optional descendants within a TreeView. */
export const TreeItem: (props: TreeItemProps) => null = () => {
  warnOnce('TreeItem.parent', 'Declare TreeItem inside a TreeView.');
  return null;
};

interface TreeRowProps {
  readonly position?: Position | undefined;
  readonly last: boolean;
  readonly movable: boolean;
  readonly item: NavigationNode<TreeItemProps>;
  readonly elements: Map<string, HTMLDivElement>;
  readonly roving: RovingItemProps<HTMLDivElement>;
  readonly selected: boolean;
  readonly expanded: boolean;
  readonly truncate: boolean;
  readonly formatCount: (count: number) => string;
  readonly emptyBranch: string;
  readonly children: ReactNode;
  readonly onToggle: () => void;
  readonly onSelect: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}

export function TreeRow({
  item,
  last,
  movable,
  position,
  elements,
  roving,
  selected,
  expanded,
  truncate,
  formatCount,
  emptyBranch,
  children,
  onToggle,
  onSelect,
  onKeyDown,
}: TreeRowProps): ReactElement {
  const {
    value,
    label,
    icon,
    expandedIcon,
    count,
    branch,
    disabled,
    className,
    onClick,
    onKeyDown: userKeyDown,
    ...attrs
  } = item.props;
  const isBranch = branch === true || item.children.length > 0;
  const open = isBranch && expanded;
  const id = useId();
  const labelRef = useRef<HTMLSpanElement>(null);
  const [clipped, setClipped] = useState(false);
  const ref = useMemo(
    () =>
      mergeRefs(roving.ref, (node: HTMLDivElement | null) => {
        if (node) {
          elements.set(value, node);
          return () => {
            elements.delete(value);
          };
        }
      }),
    [elements, value, roving.ref],
  );

  useIsoLayoutEffect(() => {
    const node = labelRef.current;
    if (!node) {
      return;
    }
    const measure = (): void => {
      setClipped(
        (node.clientHeight > 0 && node.scrollHeight > node.clientHeight) ||
          (node.clientWidth > 0 && node.scrollWidth > node.clientWidth),
      );
    };
    const Observer = node.ownerDocument.defaultView?.ResizeObserver;
    const observer = Observer && new Observer(measure);
    observer?.observe(node);
    const fonts = node.ownerDocument.fonts;
    fonts?.addEventListener('loadingdone', measure);
    measure();
    return () => {
      observer?.disconnect();
      fonts?.removeEventListener('loadingdone', measure);
    };
  }, [label, truncate]);

  return (
    <div
      className="unica-tree-node"
      role="none"
      data-unica-tree-last={dataFlag(last)}
      style={position?.style}
    >
      <TooltipView
        focusOnAriaDisabled
        label={clipped ? label : ''}
        side="end"
        align="start"
        disabled={!clipped}
      >
        <div
          {...attrs}
          {...roving}
          ref={ref}
          className={cx('unica-navigation-row', 'unica-tree-item', className)}
          role="treeitem"
          data-unica-tree-key={value}
          data-unica-tree-movable={dataFlag(movable)}
          aria-keyshortcuts={movable ? 'Control+Space' : attrs['aria-keyshortcuts']}
          aria-posinset={position?.pos ?? attrs['aria-posinset']}
          aria-setsize={position?.size ?? attrs['aria-setsize']}
          aria-level={position?.level ?? attrs['aria-level']}
          aria-label={count === undefined ? label : `${label}, ${formatCount(count)}`}
          aria-expanded={isBranch ? open : undefined}
          aria-selected={selected}
          aria-disabled={disabled || undefined}
          aria-owns={open && item.children.length ? id : undefined}
          aria-describedby={
            [attrs['aria-describedby'], open && !item.children.length ? id : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onClick={(event) => {
            onClick?.(event);
            if (isPrimaryActivation(event.nativeEvent)) {
              event.currentTarget.focus();
              if (!disabled) {
                onSelect();
              }
            }
          }}
          onKeyDown={(event) => {
            userKeyDown?.(event);
            if (!event.defaultPrevented) {
              onKeyDown(event);
            }
          }}
        >
          {isBranch ? (
            <span
              className="unica-tree-disclosure"
              aria-hidden="true"
              onClick={(event) => {
                event.stopPropagation();
                if (!isPrimaryActivation(event.nativeEvent)) {
                  return;
                }
                elements.get(value)?.focus();
                if (!disabled) {
                  onToggle();
                }
              }}
            >
              <CaretGlyph direction={open ? 'down' : 'right'} className="unica-navigation-caret" />
            </span>
          ) : (
            <span aria-hidden="true" className="unica-tree-spacer" />
          )}
          <RowContent
            label={label}
            icon={open ? (expandedIcon ?? icon) : icon}
            count={count}
            labelRef={labelRef}
            fallbackIcon={<TreeGlyph branch={isBranch} expanded={open} />}
          />
        </div>
      </TooltipView>
      {open &&
        (item.children.length > 0 ? (
          <div role="group" id={id} className="unica-tree-group">
            {children}
          </div>
        ) : (
          <p className="unica-tree-group unica-tree-empty" id={id}>
            {emptyBranch}
          </p>
        ))}
    </div>
  );
}
