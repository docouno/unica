import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  Avatar,
  Badge,
  Board,
  BoardColumn,
  BoardCard,
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  Icon,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuLabel,
  MenuTrigger,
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
  VisuallyHidden,
} from '@docouno/unica';
import {
  CalendarBlankIcon,
  KanbanIcon,
  SlidersHorizontalIcon,
  TableIcon,
} from '@phosphor-icons/react';
import { useBoardDrag } from '@docouno/unica/dnd';
import { MoveMenu } from './move-menu.js';
import { useExampleMoves } from './use-example-moves.js';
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

export function NotesBoard({
  sample = 'release',
  compact = false,
  readOnly = false,
  views = false,
  subject,
}: {
  sample?: 'release' | 'architecture';
  compact?: boolean;
  readOnly?: boolean;
  views?: boolean;
  subject?: { readonly 'data-wb-subject': '' } | undefined;
}): ReactElement {
  const { root, records, receipt, move } = useExampleMoves(
    () => (sample === 'architecture' ? notes.filter((note) => note.architecture) : notes),
    groups,
  );
  const [selected, select] = useState<Note>();
  const [view, setView] = useState('board');
  const [visible, setVisible] = useState({
    area: true,
    team: true,
    due: sample !== 'architecture',
  });
  const opener = useRef<HTMLElement | null>(null);
  function open(note: Note, button: HTMLButtonElement) {
    opener.current = button;
    select(note);
  }
  const show = {
    area: !compact && visible.area,
    team: !compact && visible.team,
    due: !compact && visible.due,
  };
  const drag = useBoardDrag({
    disabled: readOnly,
    onMove: move,
  });
  const board = (
    <Board aria-label="Notes by status" ref={drag} {...subject}>
      {groups.map((group) => (
        <BoardColumn
          key={group.id}
          data-group={group.id}
          columnId={group.id}
          title={group.title}
          status={group.status}
          headingLevel={sample === 'architecture' ? 3 : 2}
          empty="No notes"
        >
          {records
            .filter((note) => note.group === group.id)
            .map((note) => {
              const team = show.team && note.team;
              const due = show.due && note.due;
              return (
                <BoardCard
                  key={note.id}
                  cardId={readOnly ? undefined : note.id}
                  title={note.title}
                  onOpen={(event) => open(note, event.currentTarget)}
                  actions={!readOnly && <MoveMenu item={note} groups={groups} move={move} />}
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
            })}
        </BoardColumn>
      ))}
    </Board>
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
                            className="notes-title"
                            onClick={(event) => open(note, event.currentTarget)}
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
      <VisuallyHidden role="status">{receipt}</VisuallyHidden>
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
