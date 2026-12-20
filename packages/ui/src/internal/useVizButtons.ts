import { useRef } from 'react';
import { useIsoLayoutEffect } from '../core/useIsoLayoutEffect.js';

// Remember focus before React removes a button. Reflow and external focus
// changes must never pull focus back into the visualization.
export function useVizButtons(keys: readonly string[]): {
  register: (key: string, index: number) => (node: HTMLButtonElement | null) => void | (() => void);
  get: (key: string) => HTMLButtonElement | undefined;
} {
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  const pending = useRef<{ node: HTMLButtonElement; index: number } | null>(null);
  useIsoLayoutEffect(() => {
    const removed = pending.current;
    pending.current = null;
    if (!removed || removed.node.isConnected) {
      return;
    }
    const doc = removed.node.ownerDocument;
    const target = keys[Math.min(removed.index, keys.length - 1)];
    if (target && doc.activeElement === doc.body) {
      nodes.current.get(target)?.focus({ preventScroll: true });
    }
  });
  return {
    register: (key, index) => (node) => {
      if (!node) {
        return;
      }
      nodes.current.set(key, node);
      return () => {
        if (node.ownerDocument.activeElement === node) {
          pending.current = { node, index };
        }
        nodes.current.delete(key);
      };
    },
    get: (key) => nodes.current.get(key),
  };
}
