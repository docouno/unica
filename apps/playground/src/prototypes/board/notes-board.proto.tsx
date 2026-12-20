import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  Icon,
  IconButton,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuTrigger,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  StatusDot,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  Text,
} from '@docouno/unica';
import {
  CalendarBlankIcon,
  CaretLeftIcon,
  CaretRightIcon,
  DotsThreeIcon,
  KanbanIcon,
  SlidersHorizontalIcon,
  TableIcon,
} from '@phosphor-icons/react';
import { Board, BoardCard } from './board.proto.js';
import './notes-board.css';

const groups = [
  { id: 'draft', title: 'Draft', status: 'neutral' },
  { id: 'review', title: 'In review', status: 'warning' },
  { id: 'accepted', title: 'Accepted', status: 'success' },
  { id: 'deprecated', title: 'Deprecated', status: 'danger' },
] as const;
type Group = (typeof groups)[number];
type Note = {
  id: string;
  title: string;
  group: Group['id'];
  area: string;
  team?: string;
  due?: string;
  summary: string;
  architecture?: boolean;
};
const notes: readonly Note[] = [
  {
    id: 'restore',
    title: 'Restore a workspace from backup',
    group: 'review',
    area: 'Recovery',
    team: 'Database',
    due: 'Dec 16',
    summary:
      'Verify document history, attachments and links in a clean workspace before enabling writes.',
  },
  {
    id: 'offline',
    title: 'Offline sync and conflict recovery',
    group: 'draft',
    area: 'Sync',
    team: 'Platform',
    due: 'Dec 18',
    architecture: true,
    summary: 'Resolve changes from two offline devices without losing local edits.',
  },
  {
    id: 'storage',
    title: 'Canonical storage',
    group: 'accepted',
    area: 'Storage',
    team: 'Database',
    architecture: true,
    summary: 'Separate durable documents and attachments from rebuildable search indexes.',
  },
  {
    id: 'hybrid',
    title: 'Hybrid search ranking',
    group: 'review',
    area: 'Search',
    team: 'Discovery',
    due: 'Dec 17',
    architecture: true,
    summary: 'Compare exact matches with semantic results on the release collection.',
  },
  {
    id: 'shell',
    title: 'Workspace shell',
    group: 'accepted',
    area: 'Interface',
    team: 'Web',
    summary: 'Keep the active document and selection when the navigation rail collapses.',
  },
  {
    id: 'migration',
    title: 'Import existing workspaces',
    group: 'draft',
    area: 'Migration',
    due: 'Dec 21',
    summary: 'Preview skipped files and naming conflicts before confirming an import.',
  },
  {
    id: 'failover',
    title: 'Database failover without downtime',
    group: 'review',
    area: 'Reliability',
    team: 'Platform',
    due: 'Dec 19',
    architecture: true,
    summary: 'Check how the change stream resumes after a database switch.',
  },
  {
    id: 'identity',
    title: 'Document identity and links',
    group: 'accepted',
    area: 'Documents',
    team: 'Core',
    architecture: true,
    summary: 'Keep references stable when a folder moves or a note is renamed.',
  },
  {
    id: 'upgrade',
    title: 'Desktop update channels',
    group: 'draft',
    area: 'Desktop',
    team: 'Desktop',
    summary: 'Keep preview updates opt-in and allow a safe return to the stable channel.',
  },
  {
    id: 'editor',
    title: 'Keyboard navigation in the editor',
    group: 'review',
    area: 'Accessibility',
    team: 'Web',
    due: 'Dec 20',
    summary: 'Review tab order across the outline, editor and document properties.',
  },
  {
    id: 'retention',
    title: 'Snapshot retention',
    group: 'accepted',
    area: 'Recovery',
    team: 'Database',
    due: 'Jan 8',
    summary: 'Define when a snapshot expires and how a restore affects its retention period.',
  },
  {
    id: 'events',
    title: 'Change stream ordering',
    group: 'accepted',
    area: 'Sync',
    team: 'Core',
    architecture: true,
    summary: 'Deliver changes in a stable sequence across reconnects.',
  },
];
const fields = { area: 'Area', team: 'Owner', due: 'Review date' };
type Field = keyof typeof fields;
const fieldKeys: Field[] = ['area', 'team', 'due'];

function MoveMenu({
  note,
  move,
  ordered,
}: {
  note: Note;
  move: (note: Note, group: Group, beforeId?: string | null) => void;
  ordered?: readonly Note[] | undefined;
}): ReactElement {
  return (
    <Menu size="s">
      <MenuTrigger asChild>
        <IconButton
          data-move={note.id}
          aria-label={'Move ' + note.title}
          icon={DotsThreeIcon}
          variant="ghost"
          tone="neutral"
          size="s"
        />
      </MenuTrigger>
      <MenuContent align="end">
        <MenuGroup>
          <MenuLabel>Move to</MenuLabel>
          {groups.map((group) => {
            const members = ordered?.filter((item) => item.group === group.id);
            const peers = members?.filter((item) => item.id !== note.id);
            if (peers?.length) {
              return (
                <MenuSub key={group.id}>
                  <MenuSubTrigger>{group.title}</MenuSubTrigger>
                  <MenuSubContent>
                    {[...peers, null].map((next, index) => (
                      <MenuItem
                        key={next?.id ?? 'end'}
                        disabled={members?.[index]?.id === note.id}
                        onClick={() => move(note, group, next?.id ?? null)}
                      >
                        {!next
                          ? 'At the bottom'
                          : index === 0
                            ? 'At the top'
                            : 'Before ' + next.title}
                      </MenuItem>
                    ))}
                  </MenuSubContent>
                </MenuSub>
              );
            }
            return (
              <MenuItem
                key={group.id}
                disabled={group.id === note.group}
                onClick={() => move(note, group, ordered ? null : undefined)}
              >
                {group.title}
              </MenuItem>
            );
          })}
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}

function Owner({ team }: { team: string }): ReactElement {
  return (
    <span className="notes-fact">
      <Avatar
        size="2xs"
        alt=""
        fallback={team === 'Database' ? 'DB' : team.slice(0, 2).toUpperCase()}
      />
      {team}
    </span>
  );
}
function Due({ due }: { due: string }): ReactElement {
  return (
    <span className="notes-fact notes-due" title={'Review by ' + due}>
      <Icon usage="slot" size="s" icon={CalendarBlankIcon} />
      {due}
    </span>
  );
}

type Sample = 'release' | 'architecture' | 'empty' | 'long';
function initialNotes(sample: Sample): readonly Note[] {
  if (sample === 'architecture') {
    return notes.filter((note) => note.architecture);
  }
  if (sample === 'empty') {
    return [];
  }
  if (sample === 'long') {
    return notes
      .slice(0, 4)
      .map((note) =>
        note.id === 'offline'
          ? { ...note, title: 'WorkspaceSnapshotReconciliationAndRecoveryPolicy.md' }
          : note,
      );
  }
  return notes;
}

export function NotesBoard({
  sample = 'release',
  compact = false,
  manual = false,
  readOnly = false,
  views = false,
  embedded = false,
  subject,
}: {
  sample?: Sample;
  compact?: boolean;
  manual?: boolean;
  readOnly?: boolean;
  views?: boolean;
  embedded?: boolean;
  subject?: { readonly 'data-wb-subject': '' } | undefined;
}): ReactElement {
  const [records, setRecords] = useState(() => initialNotes(sample));
  const [selected, select] = useState<Note>();
  const [receipt, setReceipt] = useState('');
  const [view, setView] = useState('board');
  const [visible, setVisible] = useState({
    area: true,
    team: true,
    due: sample !== 'architecture',
  });
  const root = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  function open(note: Note) {
    const active = root.current?.ownerDocument.activeElement;
    opener.current = active?.closest('button') ?? null;
    select(note);
  }
  function move(note: Note, group: Group, beforeId?: string | null, restoreFocus = true) {
    const rest = records.filter((record) => record.id !== note.id);
    const index =
      beforeId === undefined
        ? 0
        : beforeId === null
          ? rest.length
          : rest.findIndex((record) => record.id === beforeId);
    if (index < 0) {
      return;
    }
    rest.splice(index, 0, { ...note, group: group.id });
    setRecords(rest);
    const position =
      rest.filter((item) => item.group === group.id).findIndex((item) => item.id === note.id) + 1;
    setReceipt(
      note.title + ' moved to ' + group.title + (manual ? ', position ' + position : '') + '.',
    );
    if (!restoreFocus) {
      return;
    }
    root.current?.ownerDocument.defaultView?.requestAnimationFrame(() => {
      const button = root.current?.querySelector<HTMLButtonElement>(
        '[data-move="' + note.id + '"]',
      );
      button?.focus({ preventScroll: true });
      button
        ?.closest('article')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    });
  }
  const show = {
    area: !compact && visible.area,
    team: !compact && visible.team,
    due: !compact && visible.due,
  };
  const board = (
    <Board
      label="Notes by status"
      navigation={
        embedded
          ? undefined
          : {
              jump: 'Jump to column',
              previous: { label: 'Previous column', icon: CaretLeftIcon },
              next: { label: 'Next column', icon: CaretRightIcon },
            }
      }
      subject={subject}
      order={manual ? 'manual' : 'sorted'}
      onMove={
        readOnly
          ? undefined
          : (id, destination, beforeId) => {
              const note = records.find((item) => item.id === id);
              const group = groups.find((item) => item.id === destination);
              if (note && group && (manual || group.id !== note.group)) {
                move(note, group, beforeId, false);
              }
            }
      }
      columns={groups.map((group) => ({
        ...group,
        empty: 'No notes',
        cards: records
          .filter((note) => note.group === group.id)
          .map((note) => {
            const team = show.team && note.team;
            const due = show.due && note.due;
            return (
              <BoardCard
                key={note.id}
                cardId={readOnly ? undefined : note.id}
                title={note.title}
                onOpen={() => open(note)}
                actions={
                  !readOnly && (
                    <MoveMenu note={note} move={move} ordered={manual ? records : undefined} />
                  )
                }
                context={show.area && <Badge size="s">{note.area}</Badge>}
                footer={
                  (team || due) && (
                    <>
                      {team && <Owner team={team} />}
                      {due && <Due due={due} />}
                    </>
                  )
                }
              />
            );
          }),
      }))}
    />
  );
  return (
    <div ref={root} className="notes-view">
      {views ? (
        <Tabs value={view} onValueChange={setView} size="s">
          <div className="notes-toolbar">
            <TabsList aria-label="Note views">
              <TabsTrigger value="board" iconLeft={KanbanIcon}>
                Board
              </TabsTrigger>
              <TabsTrigger value="table" iconLeft={TableIcon}>
                Table
              </TabsTrigger>
            </TabsList>
            <div className="notes-options">
              <Text size="caption-l" color="secondary">
                {records.length} notes
              </Text>
              <Menu size="s">
                <MenuTrigger asChild>
                  <Button size="s" variant="ghost" tone="neutral" iconLeft={SlidersHorizontalIcon}>
                    Fields
                  </Button>
                </MenuTrigger>
                <MenuContent align="end">
                  <MenuGroup>
                    <MenuLabel>Visible fields</MenuLabel>
                    {fieldKeys.map((field) => (
                      <MenuCheckboxItem
                        key={field}
                        checked={visible[field]}
                        onCheckedChange={(checked) =>
                          setVisible((old) => ({ ...old, [field]: checked }))
                        }
                      >
                        {fields[field]}
                      </MenuCheckboxItem>
                    ))}
                  </MenuGroup>
                </MenuContent>
              </Menu>
            </div>
          </div>
          <TabsPanel value="board" tabIndex={-1}>
            {board}
          </TabsPanel>
          <TabsPanel value="table" tabIndex={-1}>
            <TableContainer aria-label="Notes by last edit">
              <Table size="s" className="notes-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Note</TableHead>
                    <TableHead>Status</TableHead>
                    {fieldKeys.map(
                      (field) => show[field] && <TableHead key={field}>{fields[field]}</TableHead>,
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((note) => {
                    const group = groups.find((g) => g.id === note.group);
                    return (
                      <TableRow key={note.id}>
                        <TableCell>
                          <button
                            type="button"
                            className="board-card-title"
                            onClick={() => open(note)}
                          >
                            {note.title}
                          </button>
                        </TableCell>
                        <TableCell>
                          {group && (
                            <span className="notes-fact">
                              <StatusDot status={group.status} />
                              {group.title}
                            </span>
                          )}
                        </TableCell>
                        {show.area && <TableCell>{note.area}</TableCell>}
                        {show.team && (
                          <TableCell>{note.team ? <Owner team={note.team} /> : '—'}</TableCell>
                        )}
                        {show.due && <TableCell>{note.due ?? '—'}</TableCell>}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </TabsPanel>
        </Tabs>
      ) : (
        board
      )}
      <span className="notes-announcement" role="status">
        {receipt}
      </span>
      <Drawer
        open={!!selected}
        onOpenChange={(value) => {
          if (!value) {
            select(undefined);
          }
        }}
      >
        <DrawerContent
          side={{ wide: 'end', narrow: 'bottom' }}
          width="s"
          returnFocus={opener}
          dismissOnBackdrop
        >
          <DrawerHeader>
            <DrawerTitle>{selected?.title}</DrawerTitle>
            <DrawerClose aria-label="Close preview" />
          </DrawerHeader>
          <DrawerBody>
            {selected && (
              <div className="notes-preview">
                <div className="notes-fact">
                  <Badge size="s">
                    {groups.find((group) => group.id === selected.group)?.title}
                  </Badge>
                  <Text size="body-s" color="secondary">
                    {selected.area}
                  </Text>
                </div>
                <Text size="body-m">{selected.summary}</Text>
                {selected.team && <Owner team={selected.team} />}
                {selected.due && <Text size="body-s">Review by {selected.due}</Text>}
              </div>
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
