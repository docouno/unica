import { flushSync } from 'react-dom';
import { TreeWindow } from './TreeWindow.js';
import type { Position } from './TreeWindow.js';
import type { DragRow } from '../../core/collections/drag.js';
import { useId, useImperativeHandle, useMemo, useRef, useState } from 'react';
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
  truncate = false,
  virtualized = false,
  drag,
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
  const rootRef = useMemo(() => mergeRefs<HTMLDivElement>(root, drag?.ref), [drag?.ref]);
  useImperativeHandle(ref, () => root.current!, []);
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
  const temporary = drag?.temporary ?? noExpansion;
  const expanded = useMemo(() => new Set([...open, ...temporary]), [open, temporary]);
  const reveal = useRef<((key: string) => void) | null>(null);
  const nodes = useMemo(() => readNavigation(children, TreeItem, 'TreeView'), [children]);
  const visible = useMemo(() => visibleNodes(nodes, expanded), [nodes, expanded]);
  const needsModel = virtualized || !!drag;
  const model = useMemo(() => {
    const rows: DragRow[] = [];
    const parents = new Map<string, string | null>();
    function visit(items: readonly Node[]) {
      for (const item of items) {
        parents.set(item.key, item.parentKey);
        rows.push({
          id: item.key,
          label: item.label,
          branch: !!item.props.branch || !!item.children.length,
          parentId: item.parentKey,
          disabled: item.props.disabled,
        });
        visit(item.children);
      }
    }
    if (needsModel) {
      visit(nodes);
    }
    return { rows, parents };
  }, [nodes, needsModel]);
  const order = useMemo(
    () => (needsModel ? visible.map((node) => node.key) : noExpansion),
    [needsModel, visible],
  );
  const connect = drag?.connect;
  useIsoLayoutEffect(() => {
    connect?.({
      rows: model.rows,
      visible: order,
      expanded,
      expand: (keys) => requestOpen([...new Set([...open, ...keys])]),
      reveal: (key) => reveal.current?.(key),
    });
  });
  const synced = useRef<string | null>(null);
  useIsoLayoutEffect(() => {
    if (!virtualized || !current) {
      synced.current = null;
      return;
    }
    if (synced.current === current || !model.parents.has(current)) {
      return;
    }
    synced.current = current;
    const path: string[] = [];
    for (let parent = model.parents.get(current); parent; parent = model.parents.get(parent)) {
      if (!expanded.has(parent)) {
        path.unshift(parent);
      }
    }
    if (path.length) {
      requestOpen([...open, ...path]);
    }
  }, [virtualized, current, model, expanded, open, requestOpen]);
  function prepare(key: string) {
    if (!virtualized) {
      return;
    }
    flushSync(() => reveal.current?.(key));
  }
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
    beforeNavigate: prepare,
    navigateOnCurrent: virtualized,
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
      if (!drag?.activeId && !item.props.disabled && !event.repeat) {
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
        prepare(first.key);
        elements.get(first.key)?.focus();
      } else if (branch && !isOpen && !item.props.disabled) {
        toggle(item.key);
      }
    } else if (isOpen && !item.props.disabled) {
      toggle(item.key);
    } else if (item.parentKey !== null) {
      prepare(item.parentKey);
      elements.get(item.parentKey)?.focus();
    }
  }

  const providerMessages = useUnicaMessages('treeView');
  const emptyBranchText = messages?.emptyBranch ?? providerMessages?.emptyBranch ?? 'Empty folder';
  const emptyTreeText = messages?.emptyTree ?? providerMessages?.emptyTree ?? 'No documents yet';

  const hasLabel = hasRenderableNode(label);
  const hasActions = hasRenderableNode(actions);

  function row(item: Node, content: ReactNode, position?: Position, last = false): ReactElement {
    return (
      <TreeRow
        key={item.key}
        item={item}
        position={position}
        last={position ? position.pos === position.size : last}
        movable={!!drag && !item.props.disabled && drag.enabled(item.key)}
        elements={elements}
        roving={roving.getItemProps(item.key, item.props)}
        formatCount={formatCount}
        selected={item.key === current}
        expanded={expanded.has(item.key)}
        truncate={truncate || virtualized}
        emptyBranch={emptyBranchText}
        onKeyDown={(event) => keyDown(event, item)}
        onToggle={() => toggle(item.key)}
        onSelect={() => activate(item.key)}
      >
        {content}
      </TreeRow>
    );
  }
  function rows(items: readonly Node[]): ReactElement[] {
    return items.map((item, index) =>
      row(
        item,
        expanded.has(item.key) && rows(item.children),
        undefined,
        index === items.length - 1,
      ),
    );
  }

  return (
    <div
      className="unica-tree-view"
      data-unica-tree-truncate={dataFlag(truncate || virtualized)}
      data-unica-tree-draggable={dataFlag(!!drag)}
      data-unica-tree-moving={dataFlag(!!drag?.activeId)}
      hidden={hidden}
      dir={dir}
      lang={lang}
    >
      {(hasLabel || hasActions) && (
        <div className="unica-navigation-heading">
          {hasLabel && (
            <div className="unica-navigation-heading-label" id={id}>
              {label}
            </div>
          )}
          {hasActions && <div className="unica-navigation-actions">{actions}</div>}
        </div>
      )}
      <div
        {...attrs}
        ref={rootRef}
        className={cx(
          'unica-navigation-list unica-scrollbar',
          virtualized && 'unica-tree-window',
          className,
        )}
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
          virtualized ? (
            <TreeWindow
              nodes={nodes}
              expanded={expanded}
              pins={[roving.tabStop, drag?.activeId]}
              reveal={reveal}
              selected={current}
              render={row}
            />
          ) : (
            rows(nodes)
          )
        ) : (
          <div className="unica-tree-empty">{emptyContent ?? emptyTreeText}</div>
        )}
      </div>
    </div>
  );
}
