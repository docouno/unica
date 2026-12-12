import { useId, useState } from 'react';
import type { Suggestion } from './suggestion-menu.proto.js';

interface NavigationOptions {
  readonly open: boolean;
  readonly options: readonly Suggestion[];
  readonly onChoose: (key: string) => void;
  readonly onDismiss: () => void;
}

export function useSuggestionNavigation({ open, options, onChoose, onDismiss }: NavigationOptions) {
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
    if (!activeKey) {
      return false;
    }

    if (event.key === 'Enter') {
      choose(activeKey);
      return true;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const offset = event.key === 'ArrowDown' ? 1 : -1;
      const next = Math.max(0, Math.min(available.length - 1, index + offset));
      if (next === index) {
        // Manual scrolling can hide the active option without changing the key.
        const ownerDocument = event.view?.document ?? document;
        ownerDocument
          .getElementById(optionId(activeKey))
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else {
        setStoredKey(available[next]?.key);
      }
      return true;
    }
    return false;
  }

  return { id, optionId, activeKey, choose, handleKey };
}
