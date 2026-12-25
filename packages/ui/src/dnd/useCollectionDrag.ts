import { useMemo, useState, useRef } from 'react';
import { useIsoLayoutEffect } from '../core/useIsoLayoutEffect.js';
import type {
  DragRow,
  DragWindow,
  ListDrag,
  TreeDrag,
  TreeModel,
} from '../core/collections/drag.js';
import type { ListDragOptions, TreeDragOptions, TreeMove } from './types.js';
import { attach } from './collection.js';

export interface Model extends TreeModel {
  tree: boolean;
  manual: boolean;
  allowed: (id: string) => boolean;
  permitted: (move: TreeMove) => boolean;
  submit: (move: TreeMove) => void;
}
interface State {
  activeId: string | null;
  temporary: readonly string[];
}
const idle: State = { activeId: null, temporary: [] };

function useBinding(disabled: boolean) {
  const [state, set] = useState(idle);
  const latest = useRef<Model | undefined>(undefined);
  const validate = useRef<(() => void) | undefined>(undefined);
  const binding = useMemo(() => {
    return {
      publish: (model: Model) => {
        latest.current = model;
        validate.current?.();
      },
      ref: (port: HTMLElement | null) => {
        if (!port || disabled) {
          return;
        }
        const listener = attach(
          port,
          () => latest.current,
          (activeId, temporary) => set(activeId ? { activeId, temporary } : idle),
        );
        validate.current = listener.validate;
        return () => {
          validate.current = undefined;
          listener.dispose();
        };
      },
    };
  }, [disabled]);
  return { state, binding };
}

/** Move a whole keyed record within one ordered collection. */
export function useListDrag({
  items,
  disabled = false,
  onMove,
  canMove,
}: ListDragOptions): ListDrag {
  const { state, binding } = useBinding(disabled);
  const data = useMemo(() => {
    const rows: DragRow[] = items.map((item) => ({ ...item, parentId: null, branch: false }));
    const map = new Map(rows.map((row) => [row.id, row]));
    return { rows, map, visible: rows.map((row) => row.id) };
  }, [items]);
  const adapter = useRef<DragWindow | null>(null);
  const window = useMemo(() => {
    return {
      connect: (next: DragWindow | null) => {
        adapter.current = next;
      },
      reveal: (key: string) => adapter.current?.reveal(key),
    };
  }, []);
  useIsoLayoutEffect(() => {
    binding.publish({
      tree: false,
      manual: true,
      rows: data.rows,
      visible: data.visible,
      expanded: new Set(),
      expand: () => {},
      reveal: window.reveal,
      allowed: (id) => !disabled && data.map.has(id) && !data.map.get(id)?.disabled,
      permitted: ({ id, beforeId }) => canMove?.({ id, beforeId: beforeId ?? null }) ?? true,
      submit: ({ id, beforeId }) => onMove({ id, beforeId: beforeId ?? null }),
    });
  });
  return {
    ref: binding.ref,
    activeId: state.activeId,
    connect: window.connect,
    getHandleProps(id) {
      const item = data.map.get(id);
      return {
        'data-unica-drag-id': id,
        'aria-label': 'Move ' + (item?.label ?? id),
        disabled: disabled || !item || !!item.disabled,
      };
    },
  };
}

/** Reparent a tree node, optionally with exact sibling order. */
export function useTreeDrag({
  disabled = false,
  order = 'sorted',
  onMove,
  canMove,
  canDrag,
}: TreeDragOptions): TreeDrag {
  const { state, binding } = useBinding(disabled);
  const enabled = (id: string) => !disabled && (canDrag?.(id) ?? true);
  return {
    ref: binding.ref,
    ...state,
    enabled,
    connect(model) {
      if (model) {
        binding.publish({
          ...model,
          tree: true,
          manual: order === 'manual',
          allowed: enabled,
          permitted: (move) => canMove?.(move) ?? true,
          submit: onMove,
        });
      }
    },
  };
}
