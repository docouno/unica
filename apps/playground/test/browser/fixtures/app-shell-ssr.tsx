import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellStage,
  AppShellTopRail,
} from '@docouno/unica';
import type { ReactElement } from 'react';

function ArchiveTopRail(): ReactElement {
  return <AppShellTopRail hidden>Archive actions</AppShellTopRail>;
}

function ArchiveRail(): ReactElement {
  return (
    <AppShellLeftRail hidden aria-label="Archive destinations">
      Archive
    </AppShellLeftRail>
  );
}

function ArchiveHeader(): ReactElement {
  return <AppShellHeader hidden>Archive heading</AppShellHeader>;
}

function ArchiveInspector(): ReactElement {
  return (
    <>
      <AppShellAside hidden title="Archive settings">
        Archive editor
      </AppShellAside>
      <aside popover="manual">Archive preview</aside>
      <input type="hidden" name="archiveId" defaultValue="A-17" />
      <dialog aria-label="Archive details" data-testid="archive-details">
        Archive details
      </dialog>
      <template />
      <datalist>
        <option value="A-17" />
      </datalist>
    </>
  );
}

export default function AppShellSsr(): ReactElement {
  return (
    <form aria-label="Server workspace">
      <AppShell
        topRail={<AppShellTopRail>Library</AppShellTopRail>}
        leftRail={
          <AppShellLeftRail aria-label="Destinations">
            <a href="#projects">Projects</a>
          </AppShellLeftRail>
        }
      >
        <AppShellStage
          header={<AppShellHeader>Workspace details</AppShellHeader>}
          inspector={
            <AppShellAside title="Inspector settings">
              <label>
                Title <input name="title" defaultValue="Overview" />
              </label>
            </AppShellAside>
          }
        >
          Document contents
        </AppShellStage>
      </AppShell>
      <AppShell
        data-testid="secondary-shell"
        style={{ width: 480 }}
        topRail={<ArchiveTopRail />}
        leftRail={<ArchiveRail />}
      >
        <AppShellStage
          canvasAs="section"
          canvasLabel="Secondary canvas"
          header={<ArchiveHeader />}
          navigation={<AppShellAside title="Collections">Recent work</AppShellAside>}
          inspector={<ArchiveInspector />}
        >
          Recent changes
        </AppShellStage>
      </AppShell>
    </form>
  );
}
