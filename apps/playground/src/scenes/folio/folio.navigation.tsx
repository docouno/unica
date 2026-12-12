import {
  AppShellLeftRail,
  defineGlyph,
  Icon,
  IconButton,
  Indicator,
  NavItem,
  NavList,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
  Tooltip,
  TreeItem,
  TreeView,
} from '@docouno/unica';
import type { GlyphSource } from '@docouno/unica';
import {
  ArrowLeftIcon,
  BellIcon,
  BookOpenIcon,
  BooksIcon,
  CaretDownIcon,
  FileTextIcon,
  FolderIcon,
  GearIcon,
  GitBranchIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  PuzzlePieceIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
  TrashIcon,
  UserCircleIcon,
  UsersIcon,
} from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { folioSceneHref } from './folio.routes.js';
import './folio.navigation.css';

const ArrowLeftGlyph = defineGlyph(ArrowLeftIcon, 'phosphor');
const BellGlyph = defineGlyph(BellIcon, 'phosphor');
const BookOpenGlyph = defineGlyph(BookOpenIcon, 'phosphor');
const BooksGlyph = defineGlyph(BooksIcon, 'phosphor');
const CaretDownGlyph = defineGlyph(CaretDownIcon, 'phosphor');
const FileTextGlyph = defineGlyph(FileTextIcon, 'phosphor');
const FolderGlyph = defineGlyph(FolderIcon, 'phosphor');
const GearGlyph = defineGlyph(GearIcon, 'phosphor');
const GitBranchGlyph = defineGlyph(GitBranchIcon, 'phosphor');
const KeyGlyph = defineGlyph(KeyIcon, 'phosphor');
const MagnifyingGlassGlyph = defineGlyph(MagnifyingGlassIcon, 'phosphor');
const PuzzlePieceGlyph = defineGlyph(PuzzlePieceIcon, 'phosphor');
const ShieldCheckGlyph = defineGlyph(ShieldCheckIcon, 'phosphor');
const SlidersHorizontalGlyph = defineGlyph(SlidersHorizontalIcon, 'phosphor');
const SquaresFourGlyph = defineGlyph(SquaresFourIcon, 'phosphor');
const TrashGlyph = defineGlyph(TrashIcon, 'phosphor');
const UserCircleGlyph = defineGlyph(UserCircleIcon, 'phosphor');
const UsersGlyph = defineGlyph(UsersIcon, 'phosphor');

export function BrandMark({ decorative = false }: { readonly decorative?: boolean }): ReactElement {
  return (
    <span className="folio-brand">
      {decorative ? (
        <Icon usage="slot" icon={BooksGlyph} size="inherit" />
      ) : (
        <Icon icon={BooksGlyph} size="inherit" aria-label="Folio" />
      )}
    </span>
  );
}

interface Destination {
  readonly value: string;
  readonly label: string;
  readonly icon: GlyphSource;
  readonly scene?: string;
  readonly unread?: number;
}

const destinations = [
  { value: 'overview', label: 'Overview', icon: SquaresFourGlyph, scene: '02-workspace-overview' },
  { value: 'notifications', label: 'Notifications', icon: BellGlyph, unread: 3 },
  { value: 'documents', label: 'Documents', icon: FileTextGlyph, scene: '03-document-collection' },
  {
    value: 'extensions',
    label: 'Extensions',
    icon: PuzzlePieceGlyph,
    scene: '08-extensions-empty',
  },
] as const satisfies readonly Destination[];

const utilities = [
  {
    value: 'admin',
    label: 'Workspace admin',
    icon: SlidersHorizontalGlyph,
    scene: '10-workspace-admin',
  },
  { value: 'preferences', label: 'Preferences', icon: GearGlyph, scene: '09-user-preferences' },
] as const satisfies readonly Destination[];

export type RailDestination = (typeof destinations | typeof utilities)[number]['value'];
export interface ShortcutHint {
  readonly label: string;
  readonly shortcut?: string | ReactElement;
}

function RailAccount({ inNavigation }: { readonly inNavigation: boolean }): ReactElement {
  const trigger = (
    <PopoverTrigger
      className={inNavigation ? 'folio-rail-destination folio-rail-text' : 'folio-rail-account'}
      aria-label="Account"
    >
      {inNavigation ? (
        <>
          <Icon usage="slot" icon={UserCircleGlyph} />
          Account
        </>
      ) : (
        'PE'
      )}
    </PopoverTrigger>
  );
  return (
    <Popover>
      {inNavigation ? (
        trigger
      ) : (
        <Tooltip side="end" label="Account">
          {trigger}
        </Tooltip>
      )}
      <PopoverContent
        size="s"
        width="auto"
        side={inNavigation ? 'bottom' : 'end'}
        align="end"
        aria-label="Account details"
      >
        <PopoverHeader>
          <span className="folio-account-label">
            <Icon usage="slot" icon={UserCircleGlyph} /> Platform engineer
          </span>
          <PopoverClose />
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  );
}

export function FolioRail({
  active,
  showBrand = false,
  preferencesShortcutHint,
}: {
  readonly active: RailDestination;
  readonly showBrand?: boolean;
  readonly preferencesShortcutHint?: ShortcutHint | undefined;
}): ReactElement {
  function item(destination: Destination, inNavigation: boolean): ReactElement {
    const { value, label, icon, unread, scene } = destination;
    const hint = value === 'preferences' ? preferencesShortcutHint : undefined;
    const contents = (
      <>
        {unread === undefined ? (
          <Icon usage="slot" icon={icon} />
        ) : (
          <Indicator count={unread} max={9} size="s" className="folio-rail-indicator">
            <Icon usage="slot" icon={icon} />
          </Indicator>
        )}
        {inNavigation && <span>{label}</span>}
      </>
    );
    const props = {
      'aria-label': unread === undefined ? label : `${label}, ${unread} unread`,
      'aria-current': active === value ? ('page' as const) : undefined,
      className: inNavigation ? 'folio-rail-destination folio-rail-text' : 'folio-rail-destination',
    };
    const control = scene ? (
      <a key={value} {...props} href={folioSceneHref(scene)}>
        {contents}
      </a>
    ) : (
      <button key={value} type="button" {...props}>
        {contents}
      </button>
    );
    return inNavigation ? (
      control
    ) : (
      <Tooltip key={value} side="end" label={hint?.label ?? label} shortcut={hint?.shortcut}>
        {control}
      </Tooltip>
    );
  }
  return (
    <AppShellLeftRail
      aria-label="Workspace sections"
      brand={showBrand && <BrandMark />}
      footer={(mode) => (
        <>
          {utilities.map((destination) => item(destination, mode === 'navigation'))}
          <RailAccount inNavigation={mode === 'navigation'} />
        </>
      )}
    >
      {(mode) => (
        <>
          {destinations.map((destination) => item(destination, mode === 'navigation'))}
          {showBrand &&
            item(
              { value: 'search', label: 'Search workspace', icon: MagnifyingGlassGlyph },
              mode === 'navigation',
            )}
        </>
      )}
    </AppShellLeftRail>
  );
}

export function WorkspaceStatus(): ReactElement {
  return (
    <div className="folio-workspace-status">
      <span className="folio-branch">
        <Icon usage="slot" icon={GitBranchGlyph} /> main · eu-central-1
      </span>
      <span>Platform Eng</span>
    </div>
  );
}

export function WorkspaceBadge(): ReactElement {
  return (
    <span className="folio-workspace-badge" aria-hidden="true">
      PE
    </span>
  );
}

export function WorkspaceSwitcher(): ReactElement {
  return (
    <IconButton
      size="s"
      variant="ghost"
      tone="neutral"
      icon={CaretDownGlyph}
      aria-label="Switch workspace"
    />
  );
}

export function WorkspaceTrash(): ReactElement {
  return (
    <button type="button" className="folio-trash">
      <Icon usage="slot" icon={TrashGlyph} />
      Trash
      <span>3</span>
    </button>
  );
}

export function BackToWorkspace(): ReactElement {
  return (
    <a
      className="folio-back"
      href={folioSceneHref('02-workspace-overview')}
      aria-label="Back to workspace"
    >
      <Icon usage="slot" icon={ArrowLeftGlyph} directional />
    </a>
  );
}

export function AdminNavigation(): ReactElement {
  const [value, setValue] = useState('members');
  return (
    <>
      <NavList label="Workspace admin" value={value} onValueChange={setValue}>
        <NavItem value="general" label="General" icon={GearGlyph} />
        <NavItem
          value="members"
          label="Members & roles"
          count={14}
          icon={UsersGlyph}
          href={folioSceneHref('07-invite-access-modal')}
        />
        <NavItem value="metadata" label="Metadata schema" count={6} icon={FileTextGlyph} />
        <NavItem value="projects" label="Projects" count={5} icon={FolderGlyph} />
      </NavList>
      <NavList label="Portability & audit" value={value} onValueChange={setValue}>
        <NavItem
          value="import"
          label="Batch import"
          icon={BooksGlyph}
          href={folioSceneHref('10-workspace-admin')}
        />
        <NavItem value="export" label="Export archive" icon={BookOpenGlyph} />
        <NavItem value="audit" label="Audit log" icon={ShieldCheckGlyph} />
      </NavList>
    </>
  );
}

export function ConnectorNavigation({
  value,
  onActivate,
}: {
  readonly value: string;
  readonly onActivate: (value: string) => void;
}): ReactElement {
  return (
    <>
      <NavList label="Categories" value={value} onActivate={onActivate}>
        <NavItem value="all" label="All connectors" count={8} icon={SquaresFourGlyph} />
        <NavItem value="source-control" label="Source control" count={3} icon={GitBranchGlyph} />
        <NavItem value="incident-response" label="Incident response" count={3} icon={BellGlyph} />
        <NavItem value="webhooks" label="Webhooks & API" count={2} icon={PuzzlePieceGlyph} />
      </NavList>
      <NavList label="Runtime" value={value} onActivate={onActivate}>
        <NavItem value="schedules" label="Sync schedules" icon={SlidersHorizontalGlyph} />
        <NavItem value="keys" label="Signing keys" icon={KeyGlyph} />
      </NavList>
    </>
  );
}

export function SettingsNavigation(): ReactElement {
  const [value, setValue] = useState('appearance');
  return (
    <>
      <NavList label="Personal" value={value} onValueChange={setValue}>
        <NavItem value="appearance" label="Appearance & editor" icon={SlidersHorizontalGlyph} />
        <NavItem value="notifications" label="Notifications" icon={BellGlyph} />
        <NavItem value="shortcuts" label="Keyboard shortcuts" icon={SquaresFourGlyph} />
      </NavList>
      <NavList label="Security" value={value} onValueChange={setValue}>
        <NavItem value="sessions" label="Sessions & passkeys" icon={ShieldCheckGlyph} />
        <NavItem value="tokens" label="Personal API tokens" icon={KeyGlyph} />
      </NavList>
    </>
  );
}

export function WorkspaceDocuments({
  value,
  expanded,
  onActivate,
}: {
  readonly value: string | null;
  readonly expanded: readonly string[];
  readonly onActivate: (value: string) => void;
}): ReactElement {
  return (
    <TreeView
      label="Workspace documents"
      defaultValue={value}
      defaultExpandedValues={expanded}
      onActivate={onActivate}
    >
      <TreeItem value="architecture" label="Architecture" count={34}>
        <TreeItem value="adr-014" label="ADR-014 Traffic Draining" />
        <TreeItem value="service-mesh" label="Service Mesh v3" />
        <TreeItem value="cold-storage" label="Cold Storage Tiering" />
      </TreeItem>
      <TreeItem value="runbooks" label="Runbooks" count={28}>
        <TreeItem value="pg-failover" label="Zero-Downtime PG Failover" />
        <TreeItem value="redis" label="Redis Eviction Policy" />
        <TreeItem value="tls" label="Edge TLS Rotation" />
      </TreeItem>
      <TreeItem value="incidents" label="Incidents" count={19} />
      <TreeItem value="rfcs" label="RFCs" count={24} />
      <TreeItem value="onboarding" label="Onboarding" count={15} />
    </TreeView>
  );
}
