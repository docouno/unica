// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import {
  CommandPalette,
  CommandPaletteFooter,
  CommandPaletteGroup,
  CommandPaletteHint,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandTrigger,
  Kbd,
} from '../src/index.js';

it('renders CommandTrigger and closed CommandPalette deterministically under SSR', () => {
  expect(typeof document).toBe('undefined');

  const renderMarkup = (): string =>
    renderToString(
      <>
        <CommandTrigger
          aria-keyshortcuts="Meta+K"
          placeholder="Search workspace…"
          shortcut={['⌘', 'K']}
        />
        <CommandPalette open onOpenChange={vi.fn()} aria-label="Workspace commands">
          <CommandPaletteInput placeholder="Type a command…" />
          <CommandPaletteList>
            <CommandPaletteGroup label="Actions">
              <CommandPaletteItem value="new" title="New document" />
            </CommandPaletteGroup>
          </CommandPaletteList>
          <CommandPaletteFooter>
            <CommandPaletteHint align="end">
              <Kbd size="s">Esc</Kbd> Close
            </CommandPaletteHint>
          </CommandPaletteFooter>
        </CommandPalette>
      </>,
    );

  const html = renderMarkup();
  expect(renderMarkup()).toBe(html);
  expect(html).toContain('unica-command-trigger');
  expect(html).toContain('Search workspace…');
  expect(html).toContain('aria-keyshortcuts="Meta+K"');
  expect(html).not.toMatch(/<dialog|Type a command/);
});
