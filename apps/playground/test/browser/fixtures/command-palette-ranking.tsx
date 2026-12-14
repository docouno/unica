import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  CommandPalette,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
} from '@docouno/unica';

const initial = ['Alpha', 'Beta', 'Gamma'];
const local = ['Beta', 'Gamma', 'Alpha'];
const ranked = ['Gamma', 'Beta', 'Alpha'];

export default function RankedCommands(): ReactElement {
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [rankedQuery, setRankedQuery] = useState('');
  const [selected, setSelected] = useState('');
  useEffect(() => {
    if (query) {
      const timer = setTimeout(() => setRankedQuery(query), 300);
      return () => clearTimeout(timer);
    }
  }, [query]);
  const results = !query ? initial : rankedQuery === query ? ranked : local;

  return (
    <CommandPalette open={open} onOpenChange={setOpen}>
      <CommandPaletteInput
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />
      {/* Each ranking update also replaces the consumer's callback ref. */}
      <CommandPaletteList
        ref={(node) => {
          listRef.current = node;
        }}
      >
        {results.map((value) => (
          <CommandPaletteItem
            key={value}
            value={value}
            onSelect={(detail) => setSelected(detail.value)}
          >
            {value}
          </CommandPaletteItem>
        ))}
      </CommandPaletteList>
      <output data-testid="selection">{selected}</output>
    </CommandPalette>
  );
}
