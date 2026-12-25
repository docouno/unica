import type { DragItem } from '../core/collections/drag.js';
export type BoardMove = {
  readonly cardId: string;
  readonly columnId: string;
} & ({ readonly beforeId?: never } | { readonly beforeId: string | null });

export interface BoardDragOptions {
  readonly order?: 'manual' | 'sorted' | undefined;
  readonly disabled?: boolean | undefined;
  readonly onMove: (move: BoardMove) => void;
}

export interface Column {
  node: HTMLElement;
  id: string;
  stack: HTMLElement;
  heading: HTMLElement;
  cards: HTMLElement[];
}

export interface ListMove {
  readonly id: string;
  readonly beforeId: string | null;
}
export interface TreeMove {
  readonly id: string;
  readonly parentId: string | null;
  readonly beforeId?: string | null;
}

interface DragOptions<M> {
  readonly disabled?: boolean | undefined;
  readonly onMove: (move: M) => void;
  readonly canMove?: ((move: M) => boolean) | undefined;
}

export interface ListDragOptions extends DragOptions<ListMove> {
  readonly items: readonly DragItem[];
}

export interface TreeDragOptions extends DragOptions<TreeMove> {
  readonly order?: 'sorted' | 'manual' | undefined;
  readonly canDrag?: ((id: string) => boolean) | undefined;
}
