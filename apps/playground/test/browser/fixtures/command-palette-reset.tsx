import { useState } from 'react';
import type { ReactElement } from 'react';
import { CommandPalette, CommandPaletteInput, CommandPaletteList } from '@docouno/unica';

export default function CommandPaletteResetFixture(): ReactElement {
  const [open, setOpen] = useState(true);
  return (
    <>
      <form id="command-search-form" />
      <CommandPalette open={open} onOpenChange={setOpen}>
        <CommandPaletteInput form="command-search-form" defaultValue="Initial query" />
        <CommandPaletteList />
      </CommandPalette>
    </>
  );
}
