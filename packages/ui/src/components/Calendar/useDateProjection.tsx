import { useSyncExternalStore } from 'react';
import type { ReactElement } from 'react';

const noChanges = (): (() => void) => () => undefined;
const isClient = (): boolean => false;
const isServer = (): boolean => true;

function projectionIn(root: Document | ShadowRoot, id: string): string | null {
  const node = root.getElementById(id);
  if (node?.matches('script[type="application/json"]')) {
    return node.textContent;
  }
  for (const element of root.querySelectorAll('*')) {
    const scope =
      element.shadowRoot ??
      (element.localName === 'iframe' ? (element as HTMLIFrameElement).contentDocument : null);
    if (scope) {
      const nested = projectionIn(scope, id);
      if (nested !== null) {
        return nested;
      }
    }
  }
  return null;
}

// React uses the server snapshot for SSR and during the first hydration render.
export function useDateProjection<T>(
  id: string,
  build: () => T,
): readonly [T, ReactElement | null] {
  const useServerProjection = useSyncExternalStore(noChanges, isClient, isServer);
  if (!useServerProjection) {
    return [build(), null];
  }

  // useId shares the application's identifierPrefix across SSR and hydration.
  const previous = typeof document === 'undefined' ? null : projectionIn(document, id);
  const projection: T = previous ? (JSON.parse(previous) as T) : build();
  const serialized = previous || JSON.stringify(projection).replace(/</g, '\\u003c');
  return [
    projection,
    <script id={id} type="application/json" dangerouslySetInnerHTML={{ __html: serialized }} />,
  ];
}
