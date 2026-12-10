import { useState } from 'react';
import { AppShell, AppShellAside, AppShellStage, useAdaptivePanelSize } from '@docouno/unica';
import type { ReactElement } from 'react';
import type { PanelResizeDetail } from '@docouno/unica';

export default function AppShellAdaptiveDock(): ReactElement {
  const [single, setSingle] = useState(false);
  const panel = useAdaptivePanelSize({
    id: single ? 'inspector' : 'navigation',
    defaultSize: 320,
    max: 480,
  });
  const [round, setRound] = useState(false);
  const shown = round ? Math.floor(panel.size / 10) * 10 : panel.size;
  const [commit, setCommit] = useState('');
  function finish(size: number, detail: PanelResizeDetail): void {
    setCommit([size, detail.min, detail.max].join('/'));
    panel.onResizeEnd(size, detail);
  }
  return (
    <>
      <button type="button" onClick={() => setSingle(true)}>
        Use Inspector only
      </button>
      <button type="button" onClick={() => setRound(true)}>
        Round width
      </button>
      <output data-testid="commit">{commit}</output>
      <AppShell style={{ inlineSize: 1100 }}>
        <AppShellStage
          style={single ? { inlineSize: 700, maxInlineSize: 700 } : undefined}
          navigation={single ? undefined : <AppShellAside title="Navigation">Items</AppShellAside>}
          navigationResizable={!single}
          navigationMinWidth={240}
          navigationMaxWidth={480}
          navigationWidth={shown}
          onNavigationWidthChange={panel.onResize}
          onNavigationResizeEnd={finish}
          inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
          inspectorResizable={single}
          inspectorWidth={single ? shown : 420}
          inspectorMinWidth={240}
          inspectorMaxWidth={480}
          onInspectorWidthChange={panel.onResize}
          onInspectorResizeEnd={finish}
        >
          Canvas
        </AppShellStage>
      </AppShell>
    </>
  );
}
