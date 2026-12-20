import { useMemo, useRef, type RefCallback } from 'react';
import { recoverRovingKey } from '../core/collections/navigation.js';
import { getDocumentActiveElement, getRootActiveElement, getRootNodeSafe } from '../core/dom.js';
import { observeControlPath } from '../core/forms/observeControlPath.js';
import { useIsoLayoutEffect } from '../core/useIsoLayoutEffect.js';

const item = (key: string) => ({ key, label: '' });

// Keep refs stable while the user moves across the same set of days or groups.
// Use the previous order only if a focused button was actually removed.
export function useVizButtons(
  keys: readonly string[],
  onDisable: () => void,
): {
  refs: readonly RefCallback<HTMLButtonElement>[];
  get: (key: string) => HTMLButtonElement | undefined;
} {
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  const pending = useRef<{
    node: HTMLButtonElement;
    key: string;
    previous: readonly string[];
  } | null>(null);
  const refs = useMemo(
    () =>
      keys.map((key, index) => (node: HTMLButtonElement | null) => {
        if (!node) {
          return;
        }
        nodes.current.set(key, node);
        // A fieldset can disable the group without a child render or a React blur.
        // All buttons share its availability, so observe just the first one.
        const stop =
          index === 0
            ? observeControlPath(node, () => {
                if (node.matches(':disabled')) {
                  onDisable();
                }
              })
            : undefined;
        return () => {
          stop?.();
          if (getRootActiveElement(getRootNodeSafe(node), node.ownerDocument) === node) {
            pending.current = { node, key, previous: keys };
          }
          nodes.current.delete(key);
        };
      }),
    [keys, onDisable],
  );
  useIsoLayoutEffect(() => {
    const removed = pending.current;
    pending.current = null;
    if (!removed || removed.node.isConnected) {
      return;
    }
    const doc = removed.node.ownerDocument;
    if (getDocumentActiveElement(doc) !== doc.body) {
      return;
    }
    const target = recoverRovingKey(keys.map(item), removed.previous.map(item), removed.key);
    if (target) {
      nodes.current.get(target)?.focus({ preventScroll: true });
    }
  });
  return { refs, get: (key: string) => nodes.current.get(key) };
}
