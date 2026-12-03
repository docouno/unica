import { Autocomplete, Combobox } from '@docouno/unica';
import { useState } from 'react';
import type { JSX } from 'react';

const sizes = ['s', 'm', 'l'] as const;
const options = [
  { value: 'east', label: 'Entry East' },
  { value: 'west', label: 'Entry West' },
];

export default function EditablePickerChrome(): JSX.Element {
  const [loading, setLoading] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 12, inlineSize: 'min(100%, 300px)', margin: 16 }}>
      {sizes.map((size) => (
        <Combobox
          key={size}
          aria-label={`Catalog ${size}`}
          data-testid={`catalog-${size}`}
          size={size}
          status="danger"
          loading={loading}
          options={options}
        />
      ))}
      <Autocomplete
        aria-label="Suggestions"
        data-testid="suggestions"
        status="danger"
        variant="ghost"
        browsable
        loading={loading}
        options={options}
      />
      <button type="button" onClick={() => setLoading((current) => !current)}>
        Toggle search loading
      </button>
    </div>
  );
}
