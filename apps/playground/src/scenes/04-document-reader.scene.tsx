import {
  AppShellAside,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbPage,
  Badge,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Link,
  Progress,
  Switch,
  Text,
} from '@docouno/unica';
import { useState } from 'react';
import { folioSceneHref } from './folio/folio.routes.js';
import type { ReactElement } from 'react';
import {
  CopyIcon,
  DotsThreeIcon,
  DownloadSimpleIcon,
  GitDiffIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import {
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemTitle,
} from '@docouno/unica';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@docouno/unica';
import { IconButton } from '@docouno/unica';
import { TeamPreview } from '../examples/hover-card-content.js';
import { Tabs, TabsPanel, TabsList, TabsTrigger } from '@docouno/unica';
import {
  DocumentActions,
  FolioScene,
  FolioWorkspace,
  InspectorSection,
  Person,
  RunbookArticle,
} from './folio/folio.shared.js';
import { defineFolioWorkspaceScene } from './folio/folio.workbench.js';

function ReaderScene(): ReactElement {
  const [tab, setTab] = useState('details');
  const [notice, setNotice] = useState('');
  const revisions = (
    <InspectorSection title="Recent revisions">
      <List size="s" markers={false} dividers aria-label="Recent revisions">
        {[
          { version: 'v14', time: '2h ago', team: 'DB team', diff: '+42 −6' },
          { version: 'v13', time: '4d ago', team: 'Core team', diff: '+118 −14' },
          { version: 'v12', time: '28 Aug', team: 'Platform', diff: '+94' },
        ].map((revision) => (
          <ListItem key={revision.version}>
            <ListItemContent
              as="button"
              onClick={() => setNotice(`Revision ${revision.version} selected for comparison.`)}
            >
              <ListItemTitle>{`Compare ${revision.version}`}</ListItemTitle>
              <ListItemDescription>
                <span className="folio-row folio-wrap">
                  <span>{revision.time}</span>
                  <span>{revision.team}</span>
                </span>
              </ListItemDescription>
            </ListItemContent>
            <ListItemActions>
              <bdi className="folio-revision-diff">{revision.diff}</bdi>
            </ListItemActions>
          </ListItem>
        ))}
      </List>
    </InspectorSection>
  );
  return (
    <FolioScene className="folio-reader">
      <FolioWorkspace
        breadcrumb={
          <Breadcrumb size="s">
            <BreadcrumbLink href={folioSceneHref('02-workspace-overview')}>
              Platform Eng
            </BreadcrumbLink>
            <BreadcrumbLink href={folioSceneHref('03-document-collection')}>
              Runbooks
            </BreadcrumbLink>
            <BreadcrumbPage>Zero-Downtime PG Failover</BreadcrumbPage>
          </Breadcrumb>
        }
        documentTabs
        activeDocument="runbook"
        minHeight={1120}
        actions={
          <DocumentActions
            onCopy={() => setNotice('Document link selected for copying.')}
            menu={
              <Menu size="s">
                <MenuTrigger asChild>
                  <IconButton size="s" icon={DotsThreeIcon} aria-label="Document actions" />
                </MenuTrigger>
                <MenuContent align="end">
                  <MenuItem
                    icon={CopyIcon}
                    shortcut="⌘L"
                    onClick={() => setNotice('Document link selected for copying.')}
                  >
                    Copy document link
                  </MenuItem>
                  <MenuItem icon={GitDiffIcon} shortcut="⌘D" onClick={() => setTab('history')}>
                    Compare revisions
                  </MenuItem>
                  <MenuItem
                    icon={DownloadSimpleIcon}
                    onClick={() => setNotice('Markdown export selected for this revision.')}
                  >
                    Export Markdown
                  </MenuItem>
                  <MenuSeparator />
                  <MenuItem
                    icon={TrashIcon}
                    tone="danger"
                    onClick={() => setNotice('Move to trash requires workspace confirmation.')}
                  >
                    Move to trash
                  </MenuItem>
                </MenuContent>
              </Menu>
            }
            onEdit={() => setNotice('The current verified revision is ready to edit.')}
          />
        }
        inspector={
          <Tabs className="folio-reader-inspector-tabs" size="s" value={tab} onValueChange={setTab}>
            <AppShellAside
              aria-label="Document inspector"
              className="folio-inspector"
              title={
                <TabsList aria-label="Document inspector panels">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="history" count={3} countLabel="3 revisions">
                    History
                  </TabsTrigger>
                  <TabsTrigger value="links">Links</TabsTrigger>
                </TabsList>
              }
            >
              <TabsPanel value="details">
                <InspectorSection title="Properties">
                  <dl className="folio-inspector-properties">
                    <div>
                      <dt>Status</dt>
                      <dd>
                        <Badge status="success" size="s">
                          Verified
                        </Badge>
                      </dd>
                    </div>
                    <div>
                      <dt>Pager sync</dt>
                      <dd>
                        <Switch size="s" defaultChecked aria-label="Pager sync" />
                      </dd>
                    </div>
                    <div>
                      <dt>Tags</dt>
                      <dd className="folio-row folio-wrap">
                        <Badge size="s">runbook</Badge>
                        <Badge size="s">postgres</Badge>
                      </dd>
                    </div>
                    <div>
                      <dt>Owner</dt>
                      <dd>
                        <HoverCard defaultOpen>
                          <HoverCardTrigger asChild>
                            <Link
                              href={folioSceneHref('03-document-collection')}
                              tone="neutral"
                              underline="hover"
                            >
                              <Person name="Database reliability" />
                            </Link>
                          </HoverCardTrigger>
                          <HoverCardContent align="end">
                            <TeamPreview />
                          </HoverCardContent>
                        </HoverCard>
                      </dd>
                    </div>
                  </dl>
                </InspectorSection>
                <InspectorSection title="Quorum health">
                  <Collapsible size="s" defaultOpen>
                    <CollapsibleTrigger>Replication &amp; WAL checks</CollapsibleTrigger>
                    <CollapsibleContent>
                      <List markers={false} size="s" aria-label="Replica checks">
                        <ListItem>
                          <ListItemContent>
                            <ListItemTitle>pg-replica-01</ListItemTitle>
                            <ListItemDescription>sync_state = sync (0 B)</ListItemDescription>
                            <Progress value={100} label="WAL catch-up" />
                          </ListItemContent>
                        </ListItem>
                      </List>
                    </CollapsibleContent>
                  </Collapsible>
                </InspectorSection>
                {revisions}
              </TabsPanel>
              <TabsPanel value="history">{revisions}</TabsPanel>
              <TabsPanel value="links">
                <InspectorSection title="Linked documents">
                  <Text size="body-s">ADR-014 Traffic Draining</Text>
                  <Text size="body-s">Core Networking Charter</Text>
                  <Text size="body-s">Database Reliability Playbook</Text>
                </InspectorSection>
              </TabsPanel>
            </AppShellAside>
          </Tabs>
        }
      >
        <div className="folio-prose-stage">
          <RunbookArticle />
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
  id: '04-document-reader',
  title: '04 · Document Reader & Overlays',
  group: 'Folio',
  defaultViewport: 1440,
  uses: [
    'alert',
    'app-shell',
    'workspace-rail',
    'tree-view',
    'document-tabs',
    'avatar',
    'badge',
    'blockquote',
    'breadcrumb',
    'button',
    'code',
    'code-block',
    'copy-button',
    'collapsible',
    'hover-card',
    'icon',
    'indicator',
    'kbd',
    'link',
    'list',
    'menu',
    'popover',
    'progress',
    'switch',
    'table',
    'tabs',
    'text',
    'title',
    'tooltip',
  ],
  render: ReaderScene,
});
