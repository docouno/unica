import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import DateSsrFixture from './date-ssr.js';

export default function DateHydrationFixture(): ReactElement {
  const local = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function hydrate(root: Element | null | undefined): void {
    if (root) {
      hydrateRoot(root, <DateSsrFixture />, {
        onRecoverableError: (error) => setErrors((all) => [...all, String(error)]),
      });
    }
  }

  return (
    <>
      <div ref={local} data-testid="date-ssr-root" />
      <div ref={host} data-testid="shadow-date-root" />
      <iframe ref={frame} title="Date hydration frame" />
      <button type="button" onClick={() => hydrate(local.current)}>
        Hydrate local date fields
      </button>
      <button type="button" onClick={() => hydrate(host.current?.shadowRoot?.firstElementChild)}>
        Hydrate shadow date fields
      </button>
      <button type="button" onClick={() => hydrate(frame.current?.contentDocument?.body)}>
        Hydrate framed date fields
      </button>
      <output data-testid="date-hydration-errors">{errors.join('\n')}</output>
    </>
  );
}
