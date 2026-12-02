import { createElement, useCallback } from 'react';
import type { ReactElement } from 'react';
import { getDefaultView } from '../../core/dom.js';

const RESET_TAG = 'unica-date-reset';
const RESET = /* @__PURE__ */ Symbol.for('@docouno/unica.date-reset.v1');

interface ResetElement extends HTMLElement {
  [RESET]?: (() => void) | undefined;
}

interface ResetConstructor extends CustomElementConstructor {
  readonly resetProtocol?: symbol | undefined;
}

function bindReset(node: ResetElement, onReset: () => void): (() => void) | undefined {
  const view = getDefaultView(node.ownerDocument);
  if (!view) {
    return;
  }
  const registry = view.customElements;
  const existing: ResetConstructor | undefined = registry.get(RESET_TAG);
  if (existing && existing.resetProtocol !== RESET) {
    return;
  }
  if (!existing) {
    registry.define(
      RESET_TAG,
      class extends view.HTMLElement implements ResetElement {
        static readonly formAssociated = true;
        static readonly resetProtocol = RESET;
        [RESET]?: (() => void) | undefined;

        formResetCallback(): void {
          this[RESET]?.();
        }
      },
    );
  }
  node[RESET] = onReset;
  return () => {
    delete node[RESET];
  };
}

interface DateResetProps {
  readonly form: string | undefined;
  readonly onReset: () => void;
}

export function DateReset({ form, onReset }: DateResetProps): ReactElement {
  const ref = useCallback(
    (node: ResetElement | null) => {
      if (node) {
        return bindReset(node, onReset);
      }
    },
    [onReset],
  );
  // The platform calls this only after completing a real, uncanceled form reset.
  return createElement(RESET_TAG, { ref, form, hidden: true, 'aria-hidden': true });
}
