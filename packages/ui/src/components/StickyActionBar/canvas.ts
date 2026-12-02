import { createContext } from 'react';
import type { Context, RefObject } from 'react';

interface StickyCanvas {
  readonly ref: RefObject<HTMLElement | null>;
  readonly contained: boolean;
}

export const StickyCanvasContext: Context<StickyCanvas | null> = createContext<StickyCanvas | null>(
  null,
);
