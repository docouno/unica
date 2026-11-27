import { useRef } from 'react';
import type { JSX } from 'react';
import { flushSync } from 'react-dom';
import { hydrateRoot } from 'react-dom/client';
import ServerFields from './editable-picker-ssr.js';

export default function EditablePickerHydration(): JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          const container = host.current;
          if (container) {
            flushSync(() => hydrateRoot(container, <ServerFields />));
          }
        }}
      >
        Hydrate editable pickers
      </button>
      <div ref={host} data-testid="editable-picker-server-markup" />
    </>
  );
}
