import { createContext, use } from 'react';
import type { Context, RefObject } from 'react';
import type { CommandPaletteMessages } from '../../core/messages.js';
import type { CommandNavigation } from './navigation.js';

export interface CommandPaletteContextValue {
  readonly messages: CommandPaletteMessages;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly defaultListId: string;
  readonly listId: string | null;
  readonly setListId: (id: string | null) => void;
  readonly navigation: CommandNavigation;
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
