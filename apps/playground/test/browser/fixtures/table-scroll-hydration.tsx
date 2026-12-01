import { StrictMode, useRef } from 'react';
import type { JSX } from 'react';
import { hydrateRoot } from 'react-dom/client';
import TableScrollFixture from './table-scroll.js';

export default function TableScrollHydration(): JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        onClick={() => {
          if (host.current) {
            hydrateRoot(
              host.current,
              <StrictMode>
                <TableScrollFixture />
              </StrictMode>,
              {
                onRecoverableError: (error) => console.error(error),
              },
            );
          }
        }}
      >
        Hydrate records
      </button>
      <div id="server-html" ref={host} />
    </>
  );
}
