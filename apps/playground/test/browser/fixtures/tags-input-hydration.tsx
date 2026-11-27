import { useRef } from 'react';
import type { ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import TagsInputSsr from './tags-input-ssr.js';

export default function TagsInputHydration(): ReactElement {
  const target = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (target.current) {
            hydrateRoot(target.current, <TagsInputSsr />);
          }
        }}
      >
        Connect TagsInput
      </button>
      <div ref={target} data-testid="ssr-root" />
    </>
  );
}
