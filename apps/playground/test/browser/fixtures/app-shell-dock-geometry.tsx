import { useState } from 'react';
import type { ReactElement } from 'react';
import { AppShell, AppShellAside, AppShellStage } from '@docouno/unica';

export default function AppShellDockGeometryFixture(): ReactElement {
  const [resizable, setResizable] = useState(true);
  const [controlled, setControlled] = useState(false);
  const [accept, setAccept] = useState(false);
  const [navWidth, setNavWidth] = useState(550);
  const [proposal, setProposal] = useState(0);
  const [commit, setCommit] = useState(0);
  return (
    <>
      <AppShell style={{ inlineSize: 1100 }}>
        <AppShellStage
          key={controlled ? 'controlled' : 'local'}
          data-testid="stage"
          navigationWidth={controlled ? navWidth : undefined}
          onNavigationWidthChange={(width) => {
            setProposal(width);
            if (controlled && accept) {
              setNavWidth(Math.floor(width / 10) * 10);
            }
          }}
          onNavigationResizeEnd={setCommit}
          navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
          navigationResizable
          navigationMaxWidth={550}
          inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
          inspectorResizable={resizable}
          inspectorMinWidth={360}
        >
          Canvas
        </AppShellStage>
      </AppShell>
      <button type="button" onClick={() => setResizable(!resizable)}>
        Toggle inspector resizing
      </button>
      <button type="button" onClick={() => setControlled(true)}>
        Control navigation
      </button>
      <button type="button" onClick={() => setAccept(true)}>
        Round navigation widths
      </button>
      <output data-testid="proposal">{proposal}</output>
      <output data-testid="commit">{commit}</output>
    </>
  );
}
