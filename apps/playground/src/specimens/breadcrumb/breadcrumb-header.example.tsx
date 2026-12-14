import {
  AppShell,
  AppShellHeader,
  AppShellStage,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbPage,
  IconButton,
} from '@docouno/unica';
import { BooksIcon, HouseIcon, NoteIcon } from '@phosphor-icons/react';
import '@docouno/unica/styles.css';

export function BreadcrumbHeaderExample({
  workspaceHref = '/workspace',
  runbooksHref = '/runbooks',
  guideHref = '/runbooks/restore',
  subject = {},
} = {}) {
  return (
    <AppShell style={{ inlineSize: 'min(100%, 390px)', minBlockSize: 0 }}>
      <AppShellStage
        canvasAs="section"
        canvasLabel="Runbook"
        header={
          <AppShellHeader
            actions={
              <>
                <IconButton asChild size="s" aria-label="Workspace overview" icon={HouseIcon}>
                  <a href={workspaceHref} />
                </IconButton>
                <IconButton asChild size="s" aria-label="Runbook index" icon={BooksIcon}>
                  <a href={runbooksHref} />
                </IconButton>
                <IconButton asChild size="s" aria-label="Document reader" icon={NoteIcon}>
                  <a href={guideHref} />
                </IconButton>
              </>
            }
          >
            <Breadcrumb {...subject} aria-label="Document location" overflow="collapse">
              <BreadcrumbLink href={workspaceHref}>Engineering</BreadcrumbLink>
              <BreadcrumbLink href={runbooksHref}>Runbooks</BreadcrumbLink>
              <BreadcrumbPage>Restore from snapshot backup</BreadcrumbPage>
            </Breadcrumb>
          </AppShellHeader>
        }
      />
    </AppShell>
  );
}
