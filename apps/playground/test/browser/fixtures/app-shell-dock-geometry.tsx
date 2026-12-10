import { useState } from 'react';
import type { ReactElement } from 'react';
import { AppShell, AppShellAside, AppShellStage } from '@docouno/unica';

export default function AppShellDockGeometryFixture(): ReactElement {
  const [resizable, setResizable] = useState(true);
  return (
    <>
      <AppShell style={{ inlineSize: 1100 }}>
        <AppShellStage
          data-testid="stage"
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
    </>
  );
}
