import { useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import { recoverRovingKey } from '../../core/collections/navigation.js';
import type { CollectionItem } from '../../core/collections/navigation.js';
import { useRovingFocus } from '../../core/collections/useRovingFocus.js';
import { cx, dataFlag } from '../../core/cx.js';
import { getComputedStyleSafe } from '../../core/dom.js';
import { markKeyboardNavigation } from '../../core/focus-origin.js';
import { observeFocusTransfer } from '../../core/focus-transfer.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useUnicaMessages } from '../../core/messages.js';
import { useControllableState } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { readNavigation } from '../../internal/navigation/collection.js';
import type { NavigationNode } from '../../internal/navigation/collection.js';
import { countLabel } from '../../internal/navigation/RowContent.js';
import { TreeItem, TreeRow } from './TreeItem.js';
import type { TreeItemProps, TreeViewProps } from './types.js';
import './tree-view.css';

type Node = NavigationNode<TreeItemProps>;
const noExpansion: readonly string[] = [];

function hasRenderableNode(node: ReactNode): boolean {
  if (node === undefined || node === null || typeof node === 'boolean') {
    return false;
  }
  if (typeof node === 'string') {
    return node.trim().length > 0;
  }
  return true;
}

function visibleNodes(nodes: readonly Node[], expanded: ReadonlySet<string>): Node[] {
  return nodes.flatMap((node) =>
    expanded.has(node.key) ? [node, ...visibleNodes(node.children, expanded)] : [node],
  );
}

// Prefer the former row's visible ancestor before looking for a surviving sibling.
function recover(
  visible: readonly Node[],
  previous: readonly CollectionItem[],
  key: string,
): string | null {
  let item = previous.find((candidate) => candidate.key === key);
  while (item && 'parentKey' in item && typeof item.parentKey === 'string') {
    const parentKey = item.parentKey;
    if (visible.some((node) => node.key === parentKey)) {
      return parentKey;
    }
    item = previous.find((node) => node.key === parentKey);
  }
  return recoverRovingKey(visible, previous, key);
}

/** Presents a hierarchy with independent keyboard focus, selection, and branch expansion. */
export function TreeView({
  label,
  children,
  actions,
  emptyContent,
  messages,
  value,
  defaultValue = null,
  onValueChange,
  onActivate,
  expandedValues,
  defaultExpandedValues = noExpansion,
  onExpandedValuesChange,
  formatCount = countLabel,
  selectionTone = 'neutral',
  truncate = false,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  className,
  dir,
  lang,
  hidden,
  ref,
  onBlur,
  onFocus,
  ...attrs
}: TreeViewProps): ReactElement {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMemo(() => mergeRefs(root, ref), [ref]);
  const [elements] = useState(() => new Map<string, HTMLDivElement>());
  const [current, select] = useControllableState<string | null>({
    value,
    defaultValue,
    onChange: (key) => {
      if (key !== null) {
        onValueChange?.(key);
      }
    },
  });
  const [open, requestOpen] = useControllableState<readonly string[]>({
    value: expandedValues,
    defaultValue: defaultExpandedValues,
    onChange: onExpandedValuesChange,
  });
  const expanded = useMemo(() => new Set(open), [open]);
  const nodes = useMemo(() => readNavigation(children, TreeItem, 'TreeView'), [children]);
  const visible = useMemo(() => visibleNodes(nodes, expanded), [nodes, expanded]);
  // Only keep keys and ancestry when focus leaves the collection. Old props may contain live editors or refs.
  const positions = useMemo(
    () => visible.map(({ key, label, parentKey }) => ({ key, label, parentKey })),
    [visible],
  );
  const [remembered, setRemembered] = useState<{
    key: string;
    items: readonly CollectionItem[];
  } | null>(null);
  const last =
    remembered &&
    (visible.some((n) => n.key === remembered.key)
      ? remembered.key
      : recover(visible, remembered.items, remembered.key));
  // Advance the tab stop through every displayed order, including updates while focus is outside.
  if (remembered !== null && remembered.items !== positions) {
    setRemembered(last === null ? null : { key: last, items: positions });
  }
  const roving = useRovingFocus<HTMLDivElement>({
    items: visible,
    entryKey: last ?? current,
    orientation: 'vertical',
    wrap: false,
    typeahead: true,
    resolveRecoveryKey: (key, previous) => recover(visible, previous, key),
    onRecoveryFallback: () => {
      root.current?.focus();
    },
  });
  const { captureFocusTransfer } = roving;
  useIsoLayoutEffect(() => {
    if (root.current) {
      return observeFocusTransfer(root.current, captureFocusTransfer);
    }
  }, [captureFocusTransfer]);

  function activate(key: string): void {
    if (key !== current) {
      select(key);
    }
    onActivate?.(key);
  }
  function toggle(key: string): void {
    requestOpen(expanded.has(key) ? open.filter((value) => value !== key) : [...open, key]);
  }
  function keyDown(event: KeyboardEvent<HTMLDivElement>, item: Node): void {
    if (
      event.target !== event.currentTarget ||
      event.nativeEvent.isComposing ||
      event.nativeEvent.keyCode === 229 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const { key } = event;
    if (key !== 'Enter' && key !== ' ' && key !== 'ArrowLeft' && key !== 'ArrowRight') {
      roving.onKeyDown(event);
      return;
    }
    if (event.shiftKey) {
      return;
    }
    event.preventDefault();
    roving.clearTypeahead();
    if (key === 'Enter' || key === ' ') {
      if (!item.props.disabled && !event.repeat) {
        activate(item.key);
      }
      return;
    }
    const rtl = getComputedStyleSafe(event.currentTarget)?.direction === 'rtl';
    const forward = key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const branch = item.props.branch === true || item.children.length > 0;
    const isOpen = branch && expanded.has(item.key);
    markKeyboardNavigation(event.currentTarget);
    if (forward) {
      const first = item.children[0];
      if (isOpen && first) {
        elements.get(first.key)?.focus();
      } else if (branch && !isOpen && !item.props.disabled) {
        toggle(item.key);
      }
    } else if (isOpen && !item.props.disabled) {
      toggle(item.key);
    } else if (item.parentKey !== null) {
      elements.get(item.parentKey)?.focus();
    }
  }

  const providerMessages = useUnicaMessages('treeView');
  const emptyBranchText = messages?.emptyBranch ?? providerMessages?.emptyBranch ?? 'Empty folder';
  const emptyTreeText = messages?.emptyTree ?? providerMessages?.emptyTree ?? 'No documents yet';

  const hasLabel = hasRenderableNode(label);
  const hasActions = hasRenderableNode(actions);

  function rows(items: readonly Node[]): ReactElement[] {
    return items.map((item) => (
      <TreeRow
        key={item.key}
        item={item}
        elements={elements}
        roving={roving.getItemProps(item.key, item.props)}
        formatCount={formatCount}
        selected={item.key === current}
        expanded={expanded.has(item.key)}
        truncate={truncate}
        emptyBranch={emptyBranchText}
        onKeyDown={(event) => keyDown(event, item)}
        onToggle={() => toggle(item.key)}
        onSelect={() => activate(item.key)}
      >
        {expanded.has(item.key) && rows(item.children)}
      </TreeRow>
    ));
  }

  return (
    <div
      className="unica-tree-view"
      data-unica-tree-truncate={dataFlag(truncate)}
      hidden={hidden}
      dir={dir}
      lang={lang}
    >
      {(hasLabel || hasActions) && (
        <div className="unica-navigation-heading">
          {hasLabel && (
            <span className="unica-navigation-heading-label" id={id}>
              {label}
            </span>
          )}
          {hasActions && <div className="unica-navigation-actions">{actions}</div>}
        </div>
      )}
      <div
        {...attrs}
        ref={rootRef}
        className={cx('unica-navigation-list', className)}
        data-unica-navigation-selection-tone={selectionTone}
        role={nodes.length ? 'tree' : 'group'}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy ?? (ariaLabel || !hasLabel ? undefined : id)}
        tabIndex={-1}
        onFocus={(event) => {
          onFocus?.(event);
          const key = roving.getItemKey(event.target);
          if (!event.defaultPrevented && key !== null) {
            setRemembered({ key, items: positions });
          }
        }}
        onBlur={(event) => {
          onBlur?.(event);
          roving.onBlur(event);
        }}
      >
        {nodes.length ? (
          rows(nodes)
        ) : (
          <div className="unica-tree-empty">{emptyContent ?? emptyTreeText}</div>
        )}
      </div>
    </div>
  );
}
