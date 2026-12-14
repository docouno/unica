import { useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { ArchiveIcon, FileTextIcon, GearIcon, PlusIcon } from '@phosphor-icons/react';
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
  Stack,
} from '@docouno/unica';
import type { CommandPaletteWidth, CommandTriggerSize } from '@docouno/unica';
import { defineComponent } from '../../workbench/types.js';
import { choice, eventProp, toggle } from '../control-props.js';
import { DialogStudy } from '../shared/dialog-study.js';

const paletteWidths = ['s', 'm', 'l'] as const;
const triggerSizes = ['s', 'm', 'l'] as const;

interface SampleCommand {
  readonly id: string;
  readonly group: 'Actions' | 'Documents';
  readonly title: string;
  readonly meta: string;
  readonly description: string;
  readonly shortcut?: string;
  readonly icon: typeof PlusIcon;
  readonly disabled?: boolean;
}

const sampleCommands: readonly SampleCommand[] = [
  {
    id: 'new-page',
    group: 'Actions',
    title: 'New document',
    meta: 'Workspace',
    description: 'Create a blank document in the current folder',
    shortcut: '⌘N',
    icon: PlusIcon,
  },
  {
    id: 'release-notes',
    group: 'Documents',
    title: 'Q4 Release Notes',
    meta: 'Updated 2h ago',
    description:
      'Highlights, migration steps, rollout checklist and compatibility notes for the next release',
    icon: FileTextIcon,
  },
  {
    id: 'settings',
    group: 'Actions',
    title: 'Workspace settings',
    meta: 'Preferences',
    description: 'Themes, shortcuts, and team members',
    shortcut: '⌘,',
    icon: GearIcon,
  },
  {
    id: 'archive-workspace',
    group: 'Actions',
    title: 'Archive workspace',
    meta: 'Admin only',
    description: 'Requires workspace owner permission',
    shortcut: '⇧⌘A',
    icon: ArchiveIcon,
    disabled: true,
  },
];

function LiveCommandPalette({
  width,
  dismissOnBackdrop,
  triggerSize,
  initialOpen = false,
  onSelect,
  onOpenChange,
  subject,
}: {
  readonly width: CommandPaletteWidth;
  readonly dismissOnBackdrop: boolean;
  readonly triggerSize: CommandTriggerSize;
  readonly initialOpen?: boolean | undefined;
  readonly onSelect: (value: string) => void;
  readonly onOpenChange: (open: boolean) => void;
  readonly subject: Record<string, string>;
}): ReactElement {
  const [open, setOpen] = useState(initialOpen);
  const [query, setQuery] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return sampleCommands;
    }
    return sampleCommands.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term) ||
        item.meta.toLowerCase().includes(term),
    );
  }, [query]);

  const actionItems = filtered.filter((item) => item.group === 'Actions');
  const docItems = filtered.filter((item) => item.group === 'Documents');

  return (
    <>
      <CommandTrigger
        {...subject}
        aria-keyshortcuts="Meta+K"
        onClick={() => {
          setOpen(true);
          onOpenChange(true);
        }}
        placeholder="Search commands…"
        ref={triggerRef}
        shortcut={['⌘', 'K']}
        size={triggerSize}
      />
      <CommandPalette
        aria-label="Workspace commands"
        dismissOnBackdrop={dismissOnBackdrop}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange(next);
        }}
        open={open}
        returnFocus={triggerRef}
        width={width}
      >
        <CommandPaletteInput
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Type a command or search…"
          value={query}
        />
        <CommandPaletteList>
          {filtered.length === 0 ? (
            <CommandPaletteEmpty>
              <Empty size="s">
                <EmptyTitle>No matching commands</EmptyTitle>
              </Empty>
            </CommandPaletteEmpty>
          ) : (
            <>
              {actionItems.length > 0 && (
                <CommandPaletteGroup label="Actions">
                  {actionItems.map((item) => (
                    <CommandPaletteItem
                      description={item.description}
                      disabled={item.disabled}
                      icon={item.icon}
                      key={item.id}
                      meta={item.meta}
                      onSelect={({ modifiers }) => {
                        const openInNewTab = modifiers.meta || modifiers.ctrl;
                        onSelect(openInNewTab ? `${item.id}:new-tab` : item.id);
                        setOpen(false);
                        onOpenChange(false);
                      }}
                      title={item.title}
                      trailing={<Kbd size="s">{item.shortcut}</Kbd>}
                      value={item.id}
                    />
                  ))}
                </CommandPaletteGroup>
              )}
              {docItems.length > 0 && (
                <CommandPaletteGroup label="Documents">
                  {docItems.map((item) => (
                    <CommandPaletteItem
                      description={item.description}
                      disabled={item.disabled}
                      icon={item.icon}
                      key={item.id}
                      meta={item.meta}
                      onSelect={({ modifiers }) => {
                        const openInNewTab = modifiers.meta || modifiers.ctrl;
                        onSelect(openInNewTab ? `${item.id}:new-tab` : item.id);
                        setOpen(false);
                        onOpenChange(false);
                      }}
                      title={item.title}
                      trailing={<Badge size="s">Guide</Badge>}
                      value={item.id}
                    />
                  ))}
                </CommandPaletteGroup>
              )}
            </>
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
    </>
  );
}

const launcherCompositionCode = `import { useRef, useState } from 'react';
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
} from '@docouno/unica';
import '@docouno/unica/styles.css';

export function QuickSwitcher({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const triggerRef = useRef(null);

  return (
    <>
      <CommandTrigger
        ref={triggerRef}
        aria-keyshortcuts="Meta+K"
        placeholder="Search workspace…"
        shortcut={['⌘', 'K']}
        onClick={() => setOpen(true)}
      />
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        returnFocus={triggerRef}
        aria-label="Quick switcher"
      >
        <CommandPaletteInput
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Jump to a document or run a command…"
        />
        <CommandPaletteList>
          <CommandPaletteGroup label="Actions">
            <CommandPaletteItem
              value="new-document"
              title="New document"
              meta="Workspace"
              trailing={<Kbd size="s">⌘N</Kbd>}
              onSelect={({ value, modifiers }) => {
                onNavigate(value, modifiers.meta || modifiers.ctrl);
                setOpen(false);
              }}
            />
          </CommandPaletteGroup>
        </CommandPaletteList>
        <CommandPaletteFooter>
          <CommandPaletteHint>
            <Kbd size="s">↵</Kbd> Open
          </CommandPaletteHint>
          <CommandPaletteHint align="end">
            <Kbd size="s">Esc</Kbd> Close
          </CommandPaletteHint>
        </CommandPaletteFooter>
      </CommandPalette>
    </>
  );
}`;

export default defineComponent({
  id: 'command-palette',
  title: 'CommandPalette',
  category: 'Overlays',
  status: 'UI',
  form: 'inline',
  summary:
    'Top-positioned keyboard-first command palette paired with a neutral CommandTrigger launcher.',
  defaultSurface: 'overlay',
  props: {
    width: choice(
      'Geometry',
      'Palette width ceiling. S, M and L use 24, 36 and 52rem within the viewport.',
      paletteWidths,
      'm',
    ),
    dismissOnBackdrop: toggle(
      'Interaction',
      'Dismiss the palette when a primary click lands on the backdrop.',
      true,
    ),
    triggerSize: {
      ...choice('Geometry', 'CommandTrigger height density.', triggerSizes, 's'),
      demo: true,
    },
    onOpenChange: eventProp(
      'Reports requests to open or close the command palette.',
      '(open) => console.log(open)',
      '(open: boolean) => void',
    ),
  },
  render: ({ values, ctx }) => (
    <DialogStudy ctx={ctx} height={360} title="Command palette example">
      <LiveCommandPalette
        dismissOnBackdrop={values.dismissOnBackdrop}
        onOpenChange={ctx.action('onOpenChange')}
        onSelect={ctx.action('onSelect')}
        subject={ctx.subject}
        triggerSize={values.triggerSize}
        width={values.width}
      />
    </DialogStudy>
  ),
  code: ({ width, dismissOnBackdrop, triggerSize }) => `import { useRef, useState } from 'react';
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
} from '@docouno/unica';
import '@docouno/unica/styles.css';

export function WorkspaceCommands() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const triggerRef = useRef(null);

  return (
    <>
      <CommandTrigger
        ref={triggerRef}
        size=${JSON.stringify(triggerSize)}
        placeholder="Search commands…"
        shortcut={['⌘', 'K']}
        onClick={() => setOpen(true)}
      />
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        returnFocus={triggerRef}
        width=${JSON.stringify(width)}
        dismissOnBackdrop={${String(dismissOnBackdrop)}}
        aria-label="Workspace commands"
      >
        <CommandPaletteInput
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Type a command or search…"
        />
        <CommandPaletteList>
          <CommandPaletteGroup label="Actions">
            <CommandPaletteItem
              value="new-page"
              title="New document"
              meta="Workspace"
              trailing={<Kbd size="s">⌘N</Kbd>}
              onSelect={() => setOpen(false)}
            />
          </CommandPaletteGroup>
        </CommandPaletteList>
        <CommandPaletteFooter>
          <CommandPaletteHint>
            <Kbd size="s">↑↓</Kbd> Navigate
          </CommandPaletteHint>
          <CommandPaletteHint align="end">
            <Kbd size="s">Esc</Kbd> Close
          </CommandPaletteHint>
        </CommandPaletteFooter>
      </CommandPalette>
    </>
  );
}`,
  cases: [
    {
      id: 'triggers',
      title: 'CommandTrigger sizes and width',
      kind: 'content',
      mode: 'live',
      caption:
        'Compare small, medium, and large CommandTrigger launchers alongside full-width and disabled states.',
      render: ({ ctx }) => (
        <Stack gap={12}>
          <CommandTrigger
            {...ctx.subject}
            onClick={ctx.action('onClick')}
            placeholder="Search…"
            shortcut={['⌘', 'K']}
            size="s"
          />
          <CommandTrigger
            onClick={ctx.action('onClick')}
            placeholder="Search documents and actions…"
            shortcut={['⌘', 'K']}
            size="m"
            width="full"
          />
          <CommandTrigger
            disabled
            placeholder="Search unavailable"
            shortcut={['⌘', 'K']}
            size="l"
            width="full"
          />
        </Stack>
      ),
    },
  ],
  compositions: [
    {
      id: 'quick-switcher',
      title: 'Top-placed command palette',
      overlayStage: true,
      mode: 'live',
      reset: true,
      caption:
        'Open the palette to filter commands, move with Arrow keys, Home, and End, clear the search query, or dismiss with Escape or a backdrop click.',
      render: ({ ctx }) => (
        <DialogStudy ctx={ctx} height={420} title="Quick switcher example">
          <LiveCommandPalette
            dismissOnBackdrop
            initialOpen
            onOpenChange={ctx.action('onOpenChange')}
            onSelect={ctx.action('onSelect')}
            subject={ctx.subject}
            triggerSize="s"
            width="m"
          />
        </DialogStudy>
      ),
      code: launcherCompositionCode,
    },
  ],
});
