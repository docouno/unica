import { createContext, use } from 'react';
import type { Context, KeyboardEvent, RefObject } from 'react';
import type { CommandPaletteMessages } from '../../core/messages.js';
import type { CommandPaletteSelectDetail, CommandPaletteSelectModifiers } from './types.js';

export interface CommandItemRecord {
  readonly id: string;
  value: string;
  disabled: boolean;
  element: HTMLDivElement | null;
  onSelect: ((detail: CommandPaletteSelectDetail) => void) | undefined;
}

export type CommandPaletteNavigation = 'next' | 'prev' | 'first' | 'last';

export interface CommandPaletteContextValue {
  readonly messages: CommandPaletteMessages;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly defaultListId: string;
  readonly listId: string;
  readonly hasList: boolean;
  readonly registerList: (id: string) => () => void;
  readonly setListElement: (element: HTMLDivElement | null) => void;
  readonly subscribeActive: (listener: () => void) => () => void;
  readonly getActiveId: () => string | null;
  readonly registerItem: (record: CommandItemRecord) => () => void;
  readonly notifyItemsChanged: () => void;
  readonly setActiveFromPointer: (id: string, x: number, y: number, trusted: boolean) => void;
  readonly activateItem: (id: string) => void;
  readonly moveActive: (direction: CommandPaletteNavigation) => void;
  readonly selectActive: (
    modifiers: CommandPaletteSelectModifiers,
    event: KeyboardEvent<HTMLInputElement>,
  ) => void;
  readonly resetActive: () => void;
}

export const CommandPaletteContext: Context<CommandPaletteContextValue | null> =
  /* @__PURE__ */ createContext<CommandPaletteContextValue | null>(null);

export function useCommandPaletteContext(part: string): CommandPaletteContextValue {
  const ctx = use(CommandPaletteContext);
  if (!ctx) {
    throw new Error(`${part} must be rendered inside CommandPalette.`);
  }
  return ctx;
}
