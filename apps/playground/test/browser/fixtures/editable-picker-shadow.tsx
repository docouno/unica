import { Autocomplete } from '@docouno/unica';
import styles from '@docouno/unica/styles.css?inline';
import { useLayoutEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { createPortal } from 'react-dom';

interface ShadowPicker {
  root: ShadowRoot;
  host: HTMLDivElement;
  outsideButton: HTMLButtonElement;
}

declare global {
  interface Window {
    editablePickerShadows: Record<string, ShadowPicker>;
  }
}

const options = [
  { value: 'one', label: 'Item one' },
  { value: 'two', label: 'Item two' },
];

function mountPicker(host: HTMLDivElement, nested: boolean): ShadowPicker {
  const outerRoot = host.attachShadow({ mode: 'closed' });
  const outsideButton = document.createElement('button');
  outsideButton.textContent = 'Outside picker';
  outerRoot.append(outsideButton);
  if (!nested) {
    return { root: outerRoot, host, outsideButton };
  }

  const innerHost = document.createElement('div');
  outerRoot.append(innerHost);
  return { root: innerHost.attachShadow({ mode: 'closed' }), host, outsideButton };
}

export default function EditablePickerShadowFixture(): JSX.Element {
  const single = useRef<HTMLDivElement>(null);
  const nested = useRef<HTMLDivElement>(null);
  const [pickers, setPickers] = useState<Record<string, ShadowPicker>>({});
  useLayoutEffect(() => {
    if (single.current && nested.current) {
      const roots = {
        single: mountPicker(single.current, false),
        nested: mountPicker(nested.current, true),
      };
      window.editablePickerShadows = roots;
      setPickers(roots);
    }
  }, []);

  return (
    <div
      style={{ display: 'flex', gap: 44, margin: 24 }}
      onMouseDown={(event) => event.preventDefault()}
    >
      <div ref={single} style={{ inlineSize: 290, padding: 16 }} />
      <div ref={nested} style={{ inlineSize: 290, padding: 16 }} />
      {Object.entries(pickers).map(([name, picker]) =>
        createPortal(
          <>
            <style>{styles}</style>
            <Autocomplete aria-label={name} options={options} defaultValue="Item" />
          </>,
          picker.root,
          name,
        ),
      )}
    </div>
  );
}
