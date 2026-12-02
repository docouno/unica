import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellStage,
  AppShellTopRail,
  Avatar,
  AvatarGroup,
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Blockquote,
  Button,
  Code,
  DocumentTabs,
  Icon,
  IconButton,
  Input,
  Text,
  Title,
} from '@docouno/unica';
import type { ReactElement, ReactNode } from 'react';
import type { DocumentTabItem } from '@docouno/unica';
import { useState } from 'react';
import { CopyIcon, FileTextIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import {
  BrandMark,
  FolioRail,
  WorkspaceBadge,
  WorkspaceDocuments,
  WorkspaceStatus,
  WorkspaceSwitcher,
  WorkspaceTrash,
} from './folio.navigation.js';
import type { RailDestination, ShortcutHint } from './folio.navigation.js';
import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';
import { List, ListItem } from '../../prototypes/list/list.proto.js';
import {
  Table,
  TableBody,
  TableCell,
  TableColumnHeader,
  TableHeader,
  TableRow,
  TableRowHeader,
  TableScroll,
} from '../../prototypes/table/table.proto.js';
import { folioSceneHref } from './folio.routes.js';
import './folio.css';

export interface FolioSceneProps {
  readonly children: ReactNode;
  readonly className?: string;
}
export function FolioScene({ children, className = '' }: FolioSceneProps): ReactElement {
  return <div className={`folio-scene ${className}`}>{children}</div>;
}

export interface WorkspaceProps {
  readonly children: ReactNode;
  readonly breadcrumb: ReactNode;
  readonly actions?: ReactNode;
  readonly inspector?: ReactNode;
  readonly navigation?: ReactNode;
  readonly subbar?: ReactNode;
  readonly documentTabs?: boolean;
  readonly activeDocument?: string;
  readonly activeRail?: RailDestination;
  readonly preferencesShortcutHint?: ShortcutHint;
  readonly activeNavigation?: string;
  readonly classic?: boolean;
  readonly navigationKey?: number;
  readonly expandedNavigation?: readonly string[];
  readonly minHeight?: number;
}

function openDocuments(): readonly DocumentTabItem[] {
  return [
    {
      value: 'runbook',
      label: 'Zero-Downtime PG Failover',
      href: folioSceneHref('04-document-reader'),
    },
    {
      value: 'adr',
      label: 'ADR-014 Traffic Draining',
      href: folioSceneHref('05-rich-editor'),
      dirty: true,
    },
  ];
}

const documentScenes = new Map([
  ['adr-014', '05-rich-editor'],
  ['pg-failover', '04-document-reader'],
  ['runbooks', '03-document-collection'],
]);

export function FolioWorkspace({
  children,
  breadcrumb,
  actions,
  inspector,
  navigation,
  subbar,
  documentTabs = false,
  activeDocument = 'adr',
  activeRail = 'documents',
  preferencesShortcutHint,
  activeNavigation,
  classic = false,
  navigationKey,
  expandedNavigation,
  minHeight = 960,
}: WorkspaceProps): ReactElement {
  const [routeRevision, setRouteRevision] = useState(0);
  function openDocument(value: string): void {
    const scene = documentScenes.get(value);
    if (scene) {
      if (new URLSearchParams(window.location.search).get('item') === scene) {
        setRouteRevision((revision) => revision + 1);
      } else {
        window.location.assign(folioSceneHref(scene));
      }
    }
  }
  return (
    <AppShell
      style={{ minBlockSize: minHeight }}
      topRail={
        !classic && (
          <AppShellTopRail brand={<BrandMark />} actions={<WorkspaceStatus />}>
            {documentTabs ? (
              <DocumentTabs items={openDocuments()} value={activeDocument} />
            ) : (
              <Input
                className="folio-search"
                size="s"
                type="search"
                iconLeft={MagnifyingGlassIcon}
                placeholder="Search runbooks, ADRs, services…"
                aria-label="Search workspace"
              />
            )}
          </AppShellTopRail>
        )
      }
      leftRail={
        <FolioRail
          active={activeRail}
          showBrand={classic}
          preferencesShortcutHint={preferencesShortcutHint}
        />
      }
    >
      <AppShellStage
        canvasAs="section"
        canvasLabel="Workspace canvas"
        className="folio-workspace-stage"
        navigationKey={navigationKey ?? routeRevision}
        navigation={
          navigation === undefined ? (
            <AppShellAside
              title="Platform Eng"
              leading={<WorkspaceBadge />}
              actions={<WorkspaceSwitcher />}
              footer={<WorkspaceTrash />}
            >
              <WorkspaceDocuments
                value={
                  activeNavigation ??
                  (documentTabs ? (activeDocument === 'runbook' ? 'pg-failover' : 'adr-014') : null)
                }
                expanded={
                  expandedNavigation ??
                  (documentTabs ? ['architecture', 'runbooks'] : ['architecture'])
                }
                onActivate={openDocument}
              />
            </AppShellAside>
          ) : (
            navigation
          )
        }
        inspector={inspector}
        header={
          <AppShellHeader className="folio-workspace-header" actions={actions}>
            {breadcrumb}
          </AppShellHeader>
        }
        subbar={subbar}
      >
        {children}
      </AppShellStage>
    </AppShell>
  );
}

export function TeamMembers({ compact = false }: { readonly compact?: boolean }): ReactElement {
  return (
    <AvatarGroup
      label="Document collaborators"
      size="xs"
      max={3}
      members={[
        { id: 'platform', name: 'Platform engineer' },
        { id: 'database', name: 'Database reliability' },
        { id: 'network', name: 'Network engineer' },
        ...(!compact
          ? [
              { id: 'editor', name: 'Content editor' },
              { id: 'reviewer', name: 'Design reviewer' },
              { id: 'owner', name: 'Project owner' },
              { id: 'writer', name: 'Technical writer' },
              { id: 'security', name: 'Security engineer' },
              { id: 'release', name: 'Release coordinator' },
            ]
          : []),
      ]}
    />
  );
}

export function PageIntro({
  title,
  description,
  meta,
  children,
}: {
  readonly title: string;
  readonly description?: string;
  readonly meta?: ReactNode;
  readonly children?: ReactNode;
}): ReactElement {
  return (
    <div className="folio-page-intro">
      <div>
        <Title as="h1" size="heading-l">
          {title}
        </Title>
        {description && (
          <Text size="body-s" color="secondary">
            {description}
          </Text>
        )}
        {meta}
      </div>
      {children}
    </div>
  );
}

export function SectionHeading({
  children,
  action,
}: {
  readonly children: ReactNode;
  readonly action?: ReactNode;
}): ReactElement {
  return (
    <div className="folio-section-heading">
      <Title as="h2" size="body-m">
        {children}
      </Title>
      {action}
    </div>
  );
}

export function InspectorSection({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className="folio-inspector-section">
      <Text size="caption-m" weight="semibold" color="muted" className="folio-eyebrow">
        {title}
      </Text>
      {children}
    </section>
  );
}

export function Person({
  initials,
  name = 'Database reliability',
  size = '2xs',
}: {
  readonly initials?: string;
  readonly name?: string;
  readonly size?: '2xs' | 'xs';
}): ReactElement {
  return (
    <span className="folio-person">
      <Avatar
        name={name}
        fallback={initials?.slice(0, size === '2xs' ? 1 : 2)}
        alt=""
        size={size}
      />
      <span>{name}</span>
    </span>
  );
}

export function RecoveryTable(): ReactElement {
  return (
    <TableScroll aria-label="Recovery targets by cluster tier">
      <Table aria-label="Recovery targets by cluster tier">
        <TableHeader>
          <TableRow>
            <TableColumnHeader>Cluster tier</TableColumnHeader>
            <TableColumnHeader align="end">Target RTO</TableColumnHeader>
            <TableColumnHeader>WAL mode</TableColumnHeader>
            <TableColumnHeader>Verification probe</TableColumnHeader>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableRowHeader>Tier-0 Ledger</TableRowHeader>
            <TableCell align="end">
              <bdi>&lt; 30 sec</bdi>
            </TableCell>
            <TableCell>Synchronous</TableCell>
            <TableCell>
              <Code>SELECT pg_is_in_recovery() = false</Code>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableRowHeader>Tier-1 Product</TableRowHeader>
            <TableCell align="end">
              <bdi>&lt; 2 min</bdi>
            </TableCell>
            <TableCell>Quorum sync</TableCell>
            <TableCell>
              <Code>pg_stat_replication lag &lt; 1 MB</Code>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableRowHeader>Tier-2 Analytics</TableRowHeader>
            <TableCell align="end">
              <bdi>&lt; 15 min</bdi>
            </TableCell>
            <TableCell>Async stream</TableCell>
            <TableCell>
              <Code>replay_delay_seconds &lt; 30</Code>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableScroll>
  );
}

export function RunbookArticle({ compact = false }: { readonly compact?: boolean }): ReactElement {
  return (
    <article className={`folio-prose folio-runbook ${compact ? 'folio-runbook-compact' : ''}`}>
      <div className="folio-row folio-wrap">
        <Badge size="s" status="success" dot>
          Verified Runbook
        </Badge>
        {!compact && (
          <Text size="caption-l" color="muted">
            Tier-0 · Updated 2h ago · 5 min read
          </Text>
        )}
      </div>
      <div className="folio-stack">
        <Title as="h1" size="heading-xl">
          Zero-Downtime PG Failover
        </Title>
        <Text size="body-m" color="secondary">
          Operational procedure for promoting a synchronous standby replica during primary hardware
          degradation without dropping pooled transactions.
        </Text>
      </div>
      <Alert role="none" status="warning" size="s">
        <AlertTitle>Pre-flight quorum verification required</AlertTitle>
        <AlertDescription>
          Confirm synchronous replication lag is 0 B on pg-replica-01 and pause schema migrations
          before fencing the writer VIP.
        </AlertDescription>
      </Alert>
      {!compact && (
        <List className="folio-checklist">
          <ListItem>
            Verify <Code>pg_stat_replication</Code> reports <Code>sync_state = sync</Code> on
            standby
          </ListItem>
          <ListItem>Pause PgBouncer writer pools and confirm zero active DDL locks</ListItem>
        </List>
      )}
      {!compact && (
        <section className="folio-stack">
          <Title as="h2" size="body-m">
            1. Fence writer VIP and promote synchronous replica
          </Title>
          <Text size="body-s">
            Drain active PgBouncer pools, then execute <Code>pg_ctl promote</Code> on the target
            standby:
          </Text>
          <CodeBlock language="bash · pg-replica-01.prod">
            {
              "$ pgbouncer-adm pause --pool=core_rw --wait=5s\n$ ssh pg-replica-01 'sudo -u postgres pg_ctl promote -D /var/lib/postgresql/17'\n$ vip-manager switch --target=pg-replica-01 && pgbouncer-adm resume --pool=core_rw"
            }
          </CodeBlock>
        </section>
      )}
      <section className="folio-stack">
        <Title as="h2" size="body-m">
          {compact ? 'Recovery objectives' : '2. Recovery objectives by database tier'}
        </Title>
        <RecoveryTable />
      </section>
      {!compact && (
        <Blockquote size="s" attribution="Database Reliability Playbook · §4.2">
          Never re-attach a fenced former primary to the cluster VIP before running pg_rewind
          against the promoted timeline.
        </Blockquote>
      )}
    </article>
  );
}

export function DocumentActions({
  onEdit,
  onCopy,
  menu,
}: {
  readonly onEdit?: () => void;
  readonly onCopy?: () => void;
  readonly menu: ReactNode;
}): ReactElement {
  return (
    <div className="folio-row">
      <IconButton size="s" icon={CopyIcon} aria-label="Copy document link" onClick={onCopy} />
      <Button size="s" variant="secondary" tone="neutral" onClick={onEdit}>
        Edit
      </Button>
      {menu}
    </div>
  );
}

export function DocumentName({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <span className="folio-document-name">
      <Icon usage="slot" icon={FileTextIcon} size="s" />
      <span>{children}</span>
    </span>
  );
}
