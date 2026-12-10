import { useState } from 'react';
import type { ReactElement } from 'react';
import {
  CommandPalette,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
} from '@docouno/unica';

export default function CommandPaletteResetFixture(): ReactElement {
  const [open, setOpen] = useState(true);
  const [selections, setSelections] = useState(0);
  return (
    <>
      <form id="command-search-form" />
      <CommandPalette open={open} onOpenChange={setOpen}>
        <CommandPaletteInput form="command-search-form" defaultValue="Initial query" />
        <CommandPaletteList>
          <CommandPaletteItem
            value="match"
            title="Result"
            onSelect={() => setSelections((count) => count + 1)}
          />
        </CommandPaletteList>
        <output data-testid="selections">{selections}</output>
      </CommandPalette>
    </>
  );
}
