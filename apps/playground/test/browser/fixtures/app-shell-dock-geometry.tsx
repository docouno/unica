import { useState } from 'react';
import type { ReactElement } from 'react';
import { AppShell, AppShellAside, AppShellStage } from '@docouno/unica';

export default function AppShellDockGeometryFixture(): ReactElement {
  const [resizable, setResizable] = useState(true);
  const [controlled, setControlled] = useState(false);
  const [accept, setAccept] = useState(false);
  const [explicit, setExplicit] = useState(false);
  const [navWidth, setNavWidth] = useState(550);
  const [proposal, setProposal] = useState(0);
  const [commit, setCommit] = useState(0);
  return (
    <>
      <AppShell style={{ inlineSize: 1100 }}>
        <AppShellStage
          key={`${controlled}-${explicit}`}
          data-testid="stage"
          navigationWidth={controlled ? navWidth : undefined}
          defaultNavigationWidth={explicit ? 550 : undefined}
          defaultInspectorWidth={explicit ? 420 : undefined}
          onInspectorWidthChange={setProposal}
          onInspectorResizeEnd={setCommit}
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
      <button type="button" onClick={() => setAccept(!accept)}>
        {accept ? 'Keep navigation widths' : 'Round navigation widths'}
      </button>
      <button type="button" onClick={() => setExplicit(true)}>
        Use explicit dock defaults
      </button>
      <output data-testid="proposal">{proposal}</output>
      <output data-testid="commit">{commit}</output>
    </>
  );
}
