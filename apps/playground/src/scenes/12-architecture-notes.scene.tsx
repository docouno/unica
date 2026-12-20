import type { ReactElement } from 'react';
import { Breadcrumb, BreadcrumbLink, BreadcrumbPage, Text, Title } from '@docouno/unica';
import { NotesBoard } from '../prototypes/board/notes-board.proto.js';
import { folioSceneHref } from './folio/folio.routes.js';
import { FolioScene, FolioWorkspace } from './folio/folio.shared.js';
import { defineFolioWorkspaceScene } from './folio/folio.workbench.js';

function ArchitectureNotes(): ReactElement {
  return (
    <FolioScene>
      <FolioWorkspace
        activeNavigation="architecture"
        breadcrumb={
          <Breadcrumb size="s">
            <BreadcrumbLink href={folioSceneHref('02-workspace-overview')}>
              Platform Eng
            </BreadcrumbLink>
            <BreadcrumbPage>Architecture</BreadcrumbPage>
          </Breadcrumb>
        }
      >
        <article
          className="folio-content folio-content-collection"
          style={{ maxInlineSize: 784, marginInline: 'auto' }}
        >
          <header className="folio-stack">
            <Title as="h1" size="heading-l">
              Architecture
            </Title>
            <Text size="body-m" color="secondary">
              Every workspace has a durable copy of its documents. Indexes and previews can be
              rebuilt from that copy after a restore.
            </Text>
          </header>
          <section className="folio-stack">
            <Title as="h2" size="heading-s">
              Specifications
            </Title>
            <NotesBoard sample="architecture" views embedded />
          </section>
          <section className="folio-stack">
            <Title as="h2" size="heading-s">
              Review policy
            </Title>
            <Text size="body-m" color="secondary">
              Before accepting a specification, link the recovery procedure and record which team
              will maintain it.
            </Text>
          </section>
        </article>
      </FolioWorkspace>
    </FolioScene>
  );
}

export default defineFolioWorkspaceScene({
  id: '12-architecture-notes',
  title: '12 · Architecture Notes',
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
    'status-dot',
    'table',
    'tabs',
    'text',
    'title',
    'tree-view',
    'workspace-rail',
  ],
  render: ArchitectureNotes,
});
