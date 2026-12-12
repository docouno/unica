import { Breadcrumb, BreadcrumbLink, BreadcrumbPage, Card, CardMedia, Link } from '@docouno/unica';
import { useRef, useState } from 'react';
import { folioSceneHref } from './folio/folio.routes.js';
import type { ReactElement } from 'react';
import {
  CopyIcon,
  DotsThreeIcon,
  DownloadSimpleIcon,
  PencilSimpleIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { AppShellAside, Badge } from '@docouno/unica';
import { Button, IconButton } from '@docouno/unica';
import { DatePicker, DateRangePicker, FormField } from '@docouno/unica';
import type { DateRange } from '@docouno/unica';
import { Checkbox, ChipGroup, Progress, Switch } from '@docouno/unica';
import {
  ContextMenu,
  ContextMenuTrigger,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from '@docouno/unica';
import {
  Pagination,
  SegmentedControl,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@docouno/unica';
import { TagGroup, Text, Title } from '@docouno/unica';
import type { TagGroupItem } from '@docouno/unica';
import { DatabaseTopology, IngressTopology } from './folio/folio.diagrams.js';
import {
  DocumentName,
  FolioScene,
  FolioWorkspace,
  InspectorSection,
  Person,
} from './folio/folio.shared.js';
import { defineFolioWorkspaceScene } from './folio/folio.workbench.js';

const rows = [
  {
    title: 'Zero-Downtime PG Failover',
    tier: 'Tier-0',
    modified: '2026-09-17',
    verifiedOn: '2026-09-17',
    initials: 'DB',
    owner: 'DB team',
  },
  {
    title: 'Edge TLS Certificate Rotation',
    tier: 'Tier-0',
    modified: '2026-09-16',
    verifiedOn: '2026-09-14',
    initials: 'ED',
    owner: 'Edge SRE',
  },
  {
    title: 'Redis Cluster Eviction Policy',
    tier: 'Tier-1',
    modified: '2026-09-15',
    verifiedOn: '2026-09-13',
    initials: 'NW',
    owner: 'Core team',
  },
  {
    title: 'Kafka Partition Rebalance Drill',
    tier: 'Tier-1',
    modified: '2026-09-14',
    verifiedOn: '2026-09-11',
    initials: 'PE',
    owner: 'Platform',
  },
  {
    title: 'Regional Ingress Failback',
    tier: 'Tier-0',
    modified: '2026-09-17',
    verifiedOn: '2026-09-11',
    initials: 'ED',
    owner: 'Edge SRE',
  },
  {
    title: 'Restore the Artifact Registry',
    tier: 'Tier-1',
    modified: '2026-09-16',
    verifiedOn: '2026-09-10',
    initials: 'PE',
    owner: 'Platform',
  },
  {
    title: 'Rotate the Secrets Signing Key',
    tier: 'Tier-0',
    modified: '2026-09-22',
    verifiedOn: '2026-09-19',
    initials: 'SE',
    owner: 'Security',
  },
  {
    title: 'Replay the Billing Event Stream',
    tier: 'Tier-1',
    modified: '2026-09-11',
    verifiedOn: '2026-09-10',
    initials: 'NW',
    owner: 'Core team',
  },
  {
    title: 'Restore a Database Snapshot',
    tier: 'Tier-0',
    modified: '2026-09-17',
    verifiedOn: '',
    initials: 'DB',
    owner: 'DB team',
  },
  {
    title: 'Drain the CI Worker Pool',
    tier: 'Tier-1',
    modified: '2026-09-16',
    verifiedOn: '',
    initials: 'PE',
    owner: 'Platform',
  },
  {
    title: 'Recover a Stalled Release',
    tier: 'Tier-1',
    modified: '2026-09-15',
    verifiedOn: '',
    initials: 'PE',
    owner: 'Platform',
  },
  {
    title: 'Quarantine a Compromised Runner',
    tier: 'Tier-1',
    modified: '2026-09-14',
    verifiedOn: '',
    initials: 'SE',
    owner: 'Security',
  },
] as const;

const tierZeroRows = rows.filter((row) => row.tier === 'Tier-0');
const verifiedRows = rows.filter((row) => row.verifiedOn);
const pageSize = 4;
const initialWindow: DateRange = ['2026-09-14', '2026-09-17'];
const filterToday = '2026-09-16';
const recordDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function dateLabel(date: string): string {
  return recordDateFormat.format(new Date(date));
}

function modifiedLabel(range: DateRange): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatRange(new Date(range[0]), new Date(range[1]));
}

function RunbookMenu({
  title,
  onAction,
  target,
}: {
  readonly title: string;
  readonly onAction: (message: string) => void;
  readonly target: (actions: ReactElement) => ReactElement;
}): ReactElement {
  return (
    <ContextMenu size="s">
      <ContextMenuTrigger>
        {target(
          <>
            <MenuTrigger asChild>
              <IconButton
                size="s"
                variant="ghost"
                icon={DotsThreeIcon}
                className="folio-runbook-menu-button"
                aria-label={`Actions for ${title}`}
              />
            </MenuTrigger>
            <MenuContent align="end" aria-label={`${title} actions`}>
              <MenuItem
                icon={PencilSimpleIcon}
                onClick={() => onAction(`Rename requested for ${title}.`)}
              >
                Rename
              </MenuItem>
              <MenuItem icon={CopyIcon} onClick={() => onAction(`Link selected for ${title}.`)}>
                Copy runbook link
              </MenuItem>
              <MenuItem
                icon={DownloadSimpleIcon}
                onClick={() => onAction(`Markdown export requested for ${title}.`)}
              >
                Export Markdown
              </MenuItem>
            </MenuContent>
          </>,
        )}
      </ContextMenuTrigger>
    </ContextMenu>
  );
}

function CollectionScene(): ReactElement {
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [view, setView] = useState('list');
  const [selected, setSelected] = useState<readonly string[]>([rows[0].title, rows[1].title]);
  const [scope, setScope] = useState(true);
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [dateWindow, setDateWindow] = useState<DateRange | null>(initialWindow);
  const [verificationBaseline, setVerificationBaseline] = useState<string | null>(null);
  const [windowReset, setWindowReset] = useState(0);
  const [verificationReset, setVerificationReset] = useState(0);
  const [sort, setSort] = useState('verified');
  const [notice, setNotice] = useState('');
  const resetRef = useRef<HTMLAnchorElement>(null);
  const filters: TagGroupItem[] = [];
  if (scope) {
    filters.push({ id: 'scope', label: 'scope: prod', removeLabel: 'Remove scope: prod filter' });
  }
  if (dateWindow) {
    const label = modifiedLabel(dateWindow);
    filters.push({
      id: 'date',
      label,
      removeLabel: `Remove modified date filter: ${label}`,
    });
  }
  if (verificationBaseline) {
    const label = `Verified since ${dateLabel(verificationBaseline)}`;
    filters.push({
      id: 'verification',
      label,
      removeLabel: `Remove verification date filter: ${label}`,
    });
  }
  const filteredRows = rows
    .filter(
      (row) =>
        tab !== 'drafts' &&
        (tab !== 'tier0' || row.tier === 'Tier-0') &&
        (!(verifiedOnly || tab === 'verified') || row.verifiedOn) &&
        (!verificationBaseline || row.verifiedOn >= verificationBaseline) &&
        (!dateWindow || (row.modified >= dateWindow[0] && row.modified <= dateWindow[1])),
    )
    .sort((first, second) =>
      sort === 'name'
        ? first.title.localeCompare(second.title)
        : second.verifiedOn.localeCompare(first.verifiedOn),
    );
  const pageStart = (page - 1) * pageSize;
  const visibleRows = filteredRows.slice(pageStart, pageStart + pageSize);
  const resultSummary =
    visibleRows.length === 0
      ? 'Showing 0 runbooks'
      : visibleRows.length === 1
        ? `Showing runbook ${pageStart + 1} of ${filteredRows.length}`
        : `Showing ${pageStart + 1}–${pageStart + visibleRows.length} of ${filteredRows.length} runbooks`;
  const pageTitles: readonly string[] = visibleRows.map((row) => row.title);
  const selectedOnPage = pageTitles.filter((title) => selected.includes(title)).length;
  function changeTab(value: string): void {
    setTab(value);
    setPage(1);
  }
  const toggle = (title: string): void =>
    setSelected((current) =>
      current.includes(title) ? current.filter((item) => item !== title) : [...current, title],
    );
  return (
    <FolioScene className="folio-collection">
      <FolioWorkspace
        activeNavigation="runbooks"
        expandedNavigation={['architecture', 'runbooks']}
        breadcrumb={
          <Breadcrumb size="s">
            <BreadcrumbLink href={folioSceneHref('02-workspace-overview')}>
              Platform Eng
            </BreadcrumbLink>
            <BreadcrumbPage>Runbooks</BreadcrumbPage>
          </Breadcrumb>
        }
        minHeight={960}
        actions={
          <div className="folio-row folio-wrap folio-end">
            <SegmentedControl
              aria-label="Collection layout"
              size="s"
              value={view}
              onValueChange={setView}
              items={[
                { value: 'list', label: 'List' },
                { value: 'cards', label: 'Cards' },
              ]}
            />
            <Button
              size="s"
              variant="secondary"
              tone="neutral"
              iconLeft={DownloadSimpleIcon}
              onClick={() => setNotice('CSV export includes the currently selected runbooks.')}
            >
              Export CSV
            </Button>
            <Button
              size="s"
              iconLeft={PlusIcon}
              onClick={() => setNotice('New runbook draft created in this collection.')}
            >
              New runbook
            </Button>
          </div>
        }
        inspector={
          <AppShellAside title="Collection scope" className="folio-inspector">
            <InspectorSection title="Verification gates">
              <Switch
                size="s"
                checked={verifiedOnly}
                label="Verified only"
                onCheckedChange={(next) => {
                  setVerifiedOnly(next);
                  setPage(1);
                }}
              />
              <Switch size="s" label="Include RFCs" />
              <FormField label="Verified on or after" size="s">
                <DatePicker
                  key={verificationReset}
                  today={filterToday}
                  value={verificationBaseline}
                  onValueChange={(value) => {
                    setVerificationBaseline(value);
                    setPage(1);
                  }}
                  clearable
                />
              </FormField>
            </InspectorSection>
            <InspectorSection title="Drill readiness">
              <Progress value={84} label="Q3 drill coverage" />
            </InspectorSection>
            <InspectorSection title="Activity filters">
              <FormField label="Last modified" size="s">
                <DateRangePicker
                  key={windowReset}
                  today={filterToday}
                  messages={{ chooseRange: 'Modified date range' }}
                  value={dateWindow}
                  onValueChange={(value) => {
                    setDateWindow(value);
                    setPage(1);
                  }}
                  clearable
                />
              </FormField>
            </InspectorSection>
          </AppShellAside>
        }
      >
        <div className="folio-content folio-content-collection">
          <div className="folio-collection-intro">
            <div className="folio-row folio-between folio-wrap">
              <div className="folio-row">
                <Title as="h1" size="heading-l">
                  Runbooks & Playbooks
                </Title>
                <Badge size="s" status="success">
                  {verifiedRows.length} verified
                </Badge>
              </div>
              <Select
                className="folio-sort-control"
                size="s"
                aria-label="Sort runbooks"
                value={sort}
                onValueChange={(value) => {
                  setSort(value ?? 'verified');
                  setPage(1);
                }}
                options={[
                  { value: 'verified', label: 'Sort: Recently verified' },
                  { value: 'name', label: 'Sort: Name' },
                ]}
              />
            </div>
            <div className="folio-row folio-wrap">
              <ChipGroup
                aria-label="Runbook filter"
                size="s"
                value={tab}
                onValueChange={changeTab}
                items={[
                  { value: 'all', label: `All (${rows.length})` },
                  { value: 'tier0', label: `Tier-0 (${tierZeroRows.length})` },
                  { value: 'verified', label: `Verified (${verifiedRows.length})` },
                  { value: 'drafts', label: 'Drafts (0)' },
                ]}
              />
              <TagGroup
                size="s"
                aria-label="Applied document filters"
                items={filters}
                onRemove={(id) => {
                  if (id === 'scope') {
                    setScope(false);
                  } else if (id === 'date') {
                    setDateWindow(null);
                    setWindowReset((current) => current + 1);
                    setPage(1);
                  } else {
                    setVerificationBaseline(null);
                    setVerificationReset((current) => current + 1);
                    setPage(1);
                  }
                }}
                messages={{ empty: 'No filters applied' }}
                emptyFocusRef={resetRef}
              />
              <Link
                ref={resetRef}
                href="#reset"
                onKeyDown={(event) => {
                  if (event.repeat && event.key === 'Enter') {
                    event.preventDefault();
                  }
                }}
                onClick={(event) => {
                  event.preventDefault();
                  setScope(true);
                  setVerifiedOnly(true);
                  setDateWindow(null);
                  setWindowReset((current) => current + 1);
                  setVerificationBaseline(null);
                  setVerificationReset((current) => current + 1);
                  changeTab('all');
                }}
              >
                Reset
              </Link>
            </div>
          </div>
          <section className="folio-stack">
            <div className="folio-row folio-between">
              <Title
                as="h2"
                size="body-m"
                color="muted"
                className="folio-topology-heading folio-eyebrow"
              >
                Pinned topology playbooks
              </Title>
              <Text size="caption-l" color="muted">
                2 critical schematics
              </Text>
            </div>
            <div className="folio-grid-2">
              <Card className="folio-topology-card">
                <CardMedia>
                  <DatabaseTopology />
                </CardMedia>
                <Title as="h3" size="body-m">
                  Zero-Downtime PG Failover
                </Title>
                <Text size="caption-l" color="secondary">
                  Primary VIP fencing, WAL drain, and standby promotion.
                </Text>
                <div className="folio-row folio-between">
                  <Person name="DB team" />
                  <Badge status="success" size="s">
                    Verified
                  </Badge>
                </div>
              </Card>
              <Card className="folio-topology-card">
                <CardMedia>
                  <IngressTopology />
                </CardMedia>
                <Title as="h3" size="body-m">
                  Regional Edge Traffic Drain
                </Title>
                <Text size="caption-l" color="secondary">
                  Envoy healthcheck shedding across active ingress POPs.
                </Text>
                <div className="folio-row folio-between">
                  <Person initials="ED" name="Edge SRE" />
                  <Badge status="accent" size="s">
                    Automated
                  </Badge>
                </div>
              </Card>
            </div>
          </section>
          <section className="folio-stack folio-collection-results">
            {visibleRows.length === 0 ? (
              <Card variant="subtle">
                <Text size="body-s">No runbooks match the current filters.</Text>
              </Card>
            ) : view === 'list' ? (
              <TableContainer aria-label="Runbook directory">
                <Table aria-label="Runbook directory" className="folio-runbook-table">
                  <TableHeader>
                    <TableRow>
                      <TableCell align="center">
                        <Checkbox
                          size="s"
                          aria-label="Select all runbooks on this page"
                          checked={selectedOnPage === pageTitles.length}
                          indeterminate={selectedOnPage > 0 && selectedOnPage < pageTitles.length}
                          onChange={() =>
                            setSelected((current) =>
                              selectedOnPage === pageTitles.length
                                ? current.filter((title) => !pageTitles.includes(title))
                                : [...new Set([...current, ...pageTitles])],
                            )
                          }
                        />
                      </TableCell>
                      <th scope="col" aria-sort={sort === 'name' ? 'ascending' : undefined}>
                        Runbook
                      </th>
                      <TableHead>Tier</TableHead>
                      <TableHead>Last modified</TableHead>
                      <th scope="col" aria-sort={sort === 'verified' ? 'descending' : undefined}>
                        Last verified
                      </th>
                      <TableHead>Owner</TableHead>
                      <TableHead aria-label="Actions" className="folio-runbook-menu-cell" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleRows.map((row) => (
                      <RunbookMenu
                        key={row.title}
                        title={row.title}
                        onAction={setNotice}
                        target={(actions) => (
                          <TableRow selected={selected.includes(row.title)}>
                            <TableCell align="center">
                              <Checkbox
                                size="s"
                                aria-label={`Select ${row.title}`}
                                checked={selected.includes(row.title)}
                                onChange={() => toggle(row.title)}
                              />
                            </TableCell>
                            <TableHead scope="row">
                              <DocumentName>{row.title}</DocumentName>
                            </TableHead>
                            <TableCell>
                              <Badge
                                size="s"
                                status={row.tier === 'Tier-0' ? 'warning' : 'neutral'}
                              >
                                {row.tier}
                              </Badge>
                            </TableCell>
                            <TableCell>{dateLabel(row.modified)}</TableCell>
                            <TableCell>
                              {row.verifiedOn ? dateLabel(row.verifiedOn) : '—'}
                            </TableCell>
                            <TableCell>
                              <Person initials={row.initials} name={row.owner} />
                            </TableCell>
                            <TableCell
                              align="center"
                              control="action"
                              className="folio-runbook-menu-cell"
                            >
                              {actions}
                            </TableCell>
                          </TableRow>
                        )}
                      />
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <div className="folio-grid-2">
                {visibleRows.map((row) => (
                  <RunbookMenu
                    key={row.title}
                    title={row.title}
                    onAction={setNotice}
                    target={(actions) => (
                      <Card className="folio-runbook-menu-card">
                        <div className="folio-row folio-between">
                          <DocumentName>{row.title}</DocumentName>
                          {actions}
                        </div>
                        <Badge size="s" status="neutral">
                          {row.tier}
                        </Badge>
                        <Text size="caption-l" color="muted">
                          Modified {dateLabel(row.modified)}
                        </Text>
                        <Text size="caption-l" color="muted">
                          {row.verifiedOn ? `Verified ${dateLabel(row.verifiedOn)}` : 'Unverified'}
                        </Text>
                        <Person initials={row.initials} name={row.owner} />
                      </Card>
                    )}
                  />
                ))}
              </div>
            )}
            <div className="folio-row folio-between folio-wrap">
              <Text size="caption-l" color="muted">
                <bdi>
                  {selected.length} selected · {verifiedRows.length} verified runbooks in Platform
                  Eng
                </bdi>
              </Text>
              <Badge status="success" size="s">
                99.4% SLA
              </Badge>
            </div>
            <div className="folio-collection-footer">
              <Text size="caption-l" color="muted" role="status">
                <bdi>{resultSummary}</bdi>
              </Text>
              <Pagination
                size="s"
                aria-label="Runbook pages"
                pageCount={Math.ceil(filteredRows.length / pageSize)}
                page={page}
                onPageChange={setPage}
              />
            </div>
          </section>
          {notice && (
            <div className="folio-notice" role="status">
              {notice}
            </div>
          )}
        </div>
      </FolioWorkspace>
    </FolioScene>
  );
}

export default defineFolioWorkspaceScene({
  id: '03-document-collection',
  title: '03 · Document Collection & Date Filter',
  group: 'Folio',
  defaultViewport: 1440,
  uses: [
    'app-shell',
    'workspace-rail',
    'tree-view',
    'avatar',
    'badge',
    'breadcrumb',
    'button',
    'card',
    'checkbox',
    'chip',
    'chip-group',
    'context-menu',
    'date-picker',
    'date-range-picker',
    'form-field',
    'icon',
    'indicator',
    'input',
    'link',
    'pagination',
    'popover',
    'progress',
    'segmented-control',
    'select',
    'switch',
    'table',
    'tag-group',
    'text',
    'title',
    'tooltip',
  ],
  render: CollectionScene,
});
