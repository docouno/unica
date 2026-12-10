import {
  AppShell,
  AppShellAside,
  AppShellStage,
  NavItem,
  NavList,
  TreeItem,
  TreeView,
} from '@docouno/unica';
import type { ReactElement } from 'react';

function Contents(): ReactElement {
  return (
    <>
      <NavList label="Sections">
        <NavItem label="Files" value="files" href="#files" />
      </NavList>
      <TreeView label="Files">
        <TreeItem label="Report" value="report" />
      </TreeView>
      <div data-testid="regular">Section note</div>
    </>
  );
}

export default function AppShellAsidePaddingFixture(): ReactElement {
  return (
    <AppShell scrollMode="contained" style={{ blockSize: '80vh' }}>
      <AppShellStage
        navigation={
          <AppShellAside title="Contents" floatingHeader data-testid="scroll">
            <Contents />
          </AppShellAside>
        }
        inspector={
          <AppShellAside title="Inspector" bodyLayout="panes" data-testid="panes">
            <Contents />
          </AppShellAside>
        }
      >
        Canvas
      </AppShellStage>
    </AppShell>
  );
}
