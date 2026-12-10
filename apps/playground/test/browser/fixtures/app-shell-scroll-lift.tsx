import { AppShell, AppShellAside, AppShellHeader, AppShellStage } from '@docouno/unica';
import type { ReactElement } from 'react';
import { useState } from 'react';

export default function AppShellScrollLiftFixture(): ReactElement {
  const [documentScroll, setDocumentScroll] = useState(false);
  return (
    <>
      <button onClick={() => setDocumentScroll(true)}>Use document scrolling</button>
      <AppShell
        scrollMode={documentScroll ? 'document' : 'contained'}
        style={documentScroll ? undefined : { blockSize: '80vh' }}
      >
        <AppShellStage
          floatingHeader
          header={<AppShellHeader>Workspace</AppShellHeader>}
          navigation={
            <AppShellAside title="Contents" bodyLayout="panes" floatingHeader>
              <div data-testid="pane" style={{ maxBlockSize: 320, overflowY: 'auto' }}>
                <div style={{ blockSize: 900 }}>Independent pane</div>
              </div>
            </AppShellAside>
          }
          inspector={
            <AppShellAside title="Properties" floatingHeader>
              <div style={{ minBlockSize: 900 }}>Inspector body</div>
            </AppShellAside>
          }
        >
          <div style={{ minBlockSize: 1200 }}>Canvas</div>
        </AppShellStage>
      </AppShell>
    </>
  );
}
