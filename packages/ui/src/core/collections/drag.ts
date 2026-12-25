import type { RefCallback } from 'react';

export interface DragItem {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean | undefined;
}
export interface DragRow extends DragItem {
  readonly parentId: string | null;
  readonly branch: boolean;
}
export interface DragWindow {
  readonly reveal: (key: string) => void;
}
export interface TreeModel extends DragWindow {
  readonly rows: readonly DragRow[];
  readonly visible: readonly string[];
  readonly expanded: ReadonlySet<string>;
  readonly expand: (keys: readonly string[]) => void;
}

export interface ListDrag {
  readonly ref: RefCallback<HTMLElement>;
  readonly activeId: string | null;
  readonly getHandleProps: (id: string) => {
    'aria-label': string;
    'data-unica-drag-id': string;
    disabled: boolean;
  };
  readonly connect: (window: DragWindow | null) => void;
}
export interface TreeDrag {
  readonly ref: RefCallback<HTMLElement>;
  readonly activeId: string | null;
  readonly temporary: readonly string[];
  readonly connect: (model: TreeModel | null) => void;
  readonly enabled: (id: string) => boolean;
}
