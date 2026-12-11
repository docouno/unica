import { useRef } from 'react';
import type { JSX } from 'react';
import { hydrateRoot } from 'react-dom/client';
import BreadcrumbCollapseSsr from './breadcrumb-collapse-ssr.js';

export default function BreadcrumbCollapseHydration(): JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (host.current) {
            hydrateRoot(host.current, <BreadcrumbCollapseSsr />);
          }
        }}
      >
        Connect breadcrumb
      </button>
      <div ref={host} data-testid="hydration-root" />
    </>
  );
}
