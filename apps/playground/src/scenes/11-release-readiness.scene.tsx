import type { ReactElement } from 'react';
import { Breadcrumb, BreadcrumbLink, BreadcrumbPage, Text, Title } from '@docouno/unica';
import { NotesBoard } from '../prototypes/board/notes-board.proto.js';
import { folioSceneHref } from './folio/folio.routes.js';
import { FolioScene, FolioWorkspace } from './folio/folio.shared.js';
import { defineFolioWorkspaceScene } from './folio/folio.workbench.js';

function ReleaseReadiness(): ReactElement {
  return (
    <FolioScene>
      <FolioWorkspace
        breadcrumb={
          <Breadcrumb size="s">
            <BreadcrumbLink href={folioSceneHref('02-workspace-overview')}>
              Platform Eng
            </BreadcrumbLink>
            <BreadcrumbPage>Release readiness</BreadcrumbPage>
          </Breadcrumb>
        }
      >
        <div className="folio-content folio-content-collection">
          <header className="folio-stack">
            <Title as="h1" size="heading-l">
              Release readiness
            </Title>
            <Text size="body-s" color="secondary">
              Version 1.0 checklist, grouped by status and sorted by last edit.
            </Text>
          </header>
          <NotesBoard views />
        </div>
      </FolioWorkspace>
    </FolioScene>
  );
}

export default defineFolioWorkspaceScene({
  id: '11-release-readiness',
  title: '11 · Release Readiness',
  group: 'Folio',
  defaultViewport: 1440,
  uses: [
    'app-shell',
    'avatar',
    'badge',
    'board',
    'breadcrumb',
    'button',
    'card',
    'drawer',
    'icon',
    'menu',
    'select',
    'status-dot',
    'table',
    'tabs',
    'text',
    'title',
    'tree-view',
    'workspace-rail',
  ],
  render: ReleaseReadiness,
});
