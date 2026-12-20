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
