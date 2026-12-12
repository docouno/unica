import { useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { ArchiveIcon, FileTextIcon, PlusIcon } from '@phosphor-icons/react';
import {
  Badge,
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteFooter,
  CommandPaletteGroup,
  CommandPaletteHint,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandTrigger,
  Empty,
  EmptyTitle,
  Kbd,
  KbdGroup,
} from '@docouno/unica';
import type { CommandPaletteSelectDetail } from '@docouno/unica';

interface CommandItemData {
  readonly id: string;
  readonly group: 'Actions' | 'Documents';
  readonly title: string;
  readonly meta: string;
  readonly description: string;
  readonly shortcut: string;
  readonly icon?: typeof PlusIcon;
  readonly disabled?: boolean;
}

const ITEMS: readonly CommandItemData[] = [
  {
    id: 'new-page',
    group: 'Actions',
    title: 'Create a new workspace architecture specification document',
    meta: 'Workspace',
    description: 'Start a fresh document in the current space with team defaults',
    shortcut: '⌘N',
    icon: PlusIcon,
  },
  {
    id: 'archive-workspace',
    group: 'Actions',
    title: 'Archive workspace',
    meta: 'Admin only',
    description: 'Requires owner role',
    shortcut: 'A',
    icon: ArchiveIcon,
    disabled: true,
  },
  {
    id: 'release-notes',
    group: 'Documents',
    title: 'Q4 Release Notes',
    meta: 'Updated 2h ago',
    description:
      'Highlights, migration steps, rollout checklist and outstanding issues for the next release',
    shortcut: '↵',
    icon: FileTextIcon,
  },
  {
    id: 'settings',
    group: 'Actions',
    title: 'Workspace settings',
    meta: 'Preferences',
    description: 'Themes, shortcuts, and members',
    shortcut: 'S',
  },
];

export default function CommandPaletteFixture(): ReactElement {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [lastSelect, setLastSelect] = useState('none');
  const triggerRef = useRef<HTMLButtonElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return ITEMS;
    }
    return ITEMS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q),
    );
  }, [query]);

  const actions = filtered.filter((item) => item.group === 'Actions');
  const docs = filtered.filter((item) => item.group === 'Documents');

  const handleSelect = (detail: CommandPaletteSelectDetail): void => {
    const mods = [
      detail.modifiers.meta ? 'meta' : '',
      detail.modifiers.ctrl ? 'ctrl' : '',
      detail.modifiers.shift ? 'shift' : '',
      detail.modifiers.alt ? 'alt' : '',
    ]
      .filter(Boolean)
      .join('+');
    setLastSelect(mods ? `${detail.value}:${mods}` : detail.value);
    setOpen(false);
  };

  return (
    <div style={{ padding: 24, display: 'grid', gap: 16, maxInlineSize: 480 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <CommandTrigger hidden placeholder="Unavailable search" />
        <CommandTrigger
          aria-keyshortcuts="Meta+K"
          data-testid="trigger-s"
          onClick={() => setOpen(true)}
          placeholder="Search commands…"
          ref={triggerRef}
          shortcut={['⌘', 'K']}
          size="s"
        />
        <CommandTrigger
          data-testid="trigger-m"
          onClick={() => setOpen(true)}
          placeholder="Search workspace…"
          shortcut={['⌘', 'K']}
          size="m"
        />
        <CommandTrigger
          data-testid="trigger-l"
          onClick={() => setOpen(true)}
          placeholder="Search everything…"
          shortcut={['⌘', 'K']}
          size="l"
          width="full"
        />
        {(['s', 'm', 'l'] as const).map((size) => (
          <CommandTrigger
            key={size}
            data-testid={`custom-trigger-${size}`}
            onClick={() => setOpen(true)}
            placeholder="Search"
            shortcut={<Kbd size="l">K</Kbd>}
            size={size}
          />
        ))}
      </div>

      <output data-testid="last-select">{lastSelect}</output>

      <CommandPalette
        aria-label="Workspace commands"
        onOpenChange={setOpen}
        open={open}
        returnFocus={triggerRef}
        width="m"
      >
        <CommandPaletteInput
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Type a command or search…"
          value={query}
        />
        <CommandPaletteList>
          <CommandPaletteEmpty hidden={filtered.length > 0}>
            <Empty size="s">
              <EmptyTitle>No matching commands</EmptyTitle>
            </Empty>
          </CommandPaletteEmpty>
          {actions.length > 0 && (
            <CommandPaletteGroup label="Actions">
              {actions.map((item) => (
                <CommandPaletteItem
                  description={item.description}
                  disabled={item.disabled}
                  icon={item.icon}
                  key={item.id}
                  meta={item.meta}
                  onSelect={handleSelect}
                  title={item.title}
                  trailing={
                    item.id === 'archive-workspace' ? (
                      <KbdGroup size="s">
                        <Kbd>Ctrl</Kbd>
                        <Kbd>Shift</Kbd>
                        <Kbd>{item.shortcut}</Kbd>
                      </KbdGroup>
                    ) : item.id === 'settings' ? (
                      <KbdGroup size="s" separator="then">
                        <Kbd>G</Kbd>
                        <KbdGroup>
                          <Kbd>Ctrl</Kbd>
                          <Kbd>{item.shortcut}</Kbd>
                        </KbdGroup>
                      </KbdGroup>
                    ) : (
                      <Kbd size="s">{item.shortcut}</Kbd>
                    )
                  }
                  value={item.id}
                />
              ))}
            </CommandPaletteGroup>
          )}
          {docs.length > 0 && (
            <CommandPaletteGroup label="Documents">
              {docs.map((item) => (
                <CommandPaletteItem
                  description={item.description}
                  disabled={item.disabled}
                  icon={item.icon}
                  key={item.id}
                  meta={item.meta}
                  onSelect={handleSelect}
                  title={item.title}
                  trailing={<Badge size="s">Report</Badge>}
                  value={item.id}
                />
              ))}
            </CommandPaletteGroup>
          )}
        </CommandPaletteList>
        <CommandPaletteFooter>
          <CommandPaletteHint>
            <Kbd size="s">↑↓</Kbd> Navigate
          </CommandPaletteHint>
          <CommandPaletteHint>
            <Kbd size="s">↵</Kbd> Open
          </CommandPaletteHint>
          <CommandPaletteHint align="end">
            <Kbd size="s">Esc</Kbd> Close
          </CommandPaletteHint>
        </CommandPaletteFooter>
      </CommandPalette>
    </div>
  );
}
