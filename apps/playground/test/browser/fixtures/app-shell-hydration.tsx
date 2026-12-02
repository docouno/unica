import { useRef } from 'react';
import type { ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import AppShellSsr from './app-shell-ssr.js';

export default function AppShellHydration(): ReactElement {
  const target = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (target.current) {
            hydrateRoot(target.current, <AppShellSsr />);
          }
        }}
      >
        Connect workspaces
      </button>
      <div ref={target} data-testid="ssr-root" />
    </>
  );
}
