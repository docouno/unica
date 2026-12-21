import { useMemo, useRef, type FocusEventHandler, type RefCallback } from 'react';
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
  onFocusCapture: FocusEventHandler;
  onBlurCapture: FocusEventHandler;
} {
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  // React can move a focused button before running its ref cleanup.
  const active = useRef<EventTarget | null>(null);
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
                  active.current = null;
                  onDisable();
                }
              })
            : undefined;
        return () => {
          stop?.();
          if (
            active.current === node ||
            getRootActiveElement(getRootNodeSafe(node), node.ownerDocument) === node
          ) {
            pending.current = { node, key, previous: keys };
          }
          nodes.current.delete(key);
        };
      }),
    [keys, onDisable],
  );
  useIsoLayoutEffect(() => {
    const focused = pending.current;
    pending.current = null;
    if (!focused) {
      return;
    }
    if (!focused.node.isConnected && active.current === focused.node) {
      active.current = null;
    }
    const doc = focused.node.ownerDocument;
    if (getDocumentActiveElement(doc) !== doc.body) {
      return;
    }
    // Moving a connected button can also drop focus inside a shadow root.
    const target = nodes.current.has(focused.key)
      ? focused.key
      : recoverRovingKey(keys.map(item), focused.previous.map(item), focused.key);
    if (target) {
      nodes.current.get(target)?.focus({ preventScroll: true });
    }
  });
  return {
    refs,
    get: (key: string) => nodes.current.get(key),
    onFocusCapture: (event) => {
      active.current = event.target;
    },
    onBlurCapture: () => {
      active.current = null;
    },
  };
}
