import { useId, useState, useReducer } from 'react';
import type { SuggestionNavigationOptions, SuggestionNavigation } from './types.js';
/** Offer native keys to the session before invoking editor commands. */
export function useSuggestionNavigation({
  open,
  options,
  onChoose,
  onDismiss,
  loop = false,
}: SuggestionNavigationOptions): SuggestionNavigation {
  const [revision, reveal] = useReducer((n: number) => n + 1, 0);
  const id = useId();
  const [storedKey, setStoredKey] = useState<string>();
  const available = open ? options.filter(({ disabled }) => !disabled) : [];
  const foundIndex = available.findIndex(({ key }) => key === storedKey);
  const index = Math.max(0, foundIndex);
  const activeKey = available[index]?.key;
  if (activeKey !== storedKey) {
    setStoredKey(activeKey);
  }

  function optionId(key: string): string {
    return `${id}-${encodeURIComponent(key)}`;
  }

  function choose(key: string): void {
    if (available.some((option) => option.key === key)) {
      onChoose(key);
    }
  }

  function handleKey(event: KeyboardEvent): boolean {
    if (
      !open ||
      event.defaultPrevented ||
      event.isComposing ||
      event.keyCode === 229 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return false;
    }

    if (event.key === 'Escape') {
      onDismiss();
      return true;
    }
    if (activeKey === undefined) {
      return false;
    }

    if (event.key === 'Enter') {
      choose(activeKey);
      return true;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const offset = event.key === 'ArrowDown' ? 1 : -1;
      const next = loop
        ? (index + offset + available.length) % available.length
        : Math.max(0, Math.min(available.length - 1, index + offset));
      if (next === index) {
        reveal();
      } else {
        setStoredKey(available[next]?.key);
      }
      return true;
    }
    return false;
  }

  return {
    menuProps: { open, options, id, optionId, activeKey, onChoose: choose, onDismiss, revision },
    editorProps: open
      ? {
          'aria-controls': id,
          'aria-activedescendant': activeKey === undefined ? undefined : optionId(activeKey),
        }
      : {},
    handleKey,
  };
}
