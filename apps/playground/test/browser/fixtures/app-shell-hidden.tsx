import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellStage,
  AppShellTopRail,
} from '@docouno/unica';
import type { AppShellPanel } from '@docouno/unica';
import { createContext, use, useState } from 'react';
import type { ReactElement } from 'react';

const Hidden = createContext(false);

function Properties({ popover }: { popover?: 'manual' | undefined }): ReactElement {
  return (
    <AppShellAside
      data-testid="properties"
      popover={popover}
      hidden={use(Hidden)}
      title="Document properties"
    >
      <label>
        Reference <input name="draft" defaultValue="RS-104" />
      </label>
    </AppShellAside>
  );
}

function Destinations(): ReactElement {
  return (
    <AppShellLeftRail hidden={use(Hidden)} aria-label="Destinations">
      <button type="button">Library</button>
    </AppShellLeftRail>
  );
}

export default function AppShellHiddenFixture(): ReactElement {
  const [hidden, setHidden] = useState(false);
  const [nativePopover, setNativePopover] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [panel, setPanel] = useState<AppShellPanel | null>(null);
  const [requests, setRequests] = useState<(AppShellPanel | null)[]>([]);
  return (
    <Hidden value={hidden}>
      <form aria-label="Workspace form">
        <AppShell
          data-testid="shell"
          topRail={<AppShellTopRail hidden={hidden}>Workspace actions</AppShellTopRail>}
          leftRail={<Destinations />}
        >
          <AppShellStage
            data-testid="stage"
            canvasAs="section"
            navigation={
              <>
                <aside hidden={hidden}>Projects</aside>
              </>
            }
            header={<AppShellHeader hidden={headerHidden}>Document</AppShellHeader>}
            inspector={<Properties popover={nativePopover ? 'manual' : undefined} />}
            compactPanel={panel}
            onCompactPanelChange={(value) => {
              setRequests((previous) => [...previous, value]);
              if (value) {
                setPanel(value);
              }
            }}
          >
            Content
          </AppShellStage>
        </AppShell>
      </form>
      <button type="button" onClick={() => setHidden(!hidden)}>
        Toggle workspace parts
      </button>
      <button type="button" onClick={() => setHeaderHidden(!headerHidden)}>
        Toggle header
      </button>
      <button type="button" onClick={() => setPanel(null)}>
        Clear request
      </button>
      <button
        type="button"
        onClick={() => {
          setHidden(false);
          setPanel('inspector');
        }}
      >
        Reveal and inspect
      </button>
      <button type="button" onClick={() => setNativePopover(true)}>
        Use native popover
      </button>
      <output data-testid="requests">{JSON.stringify(requests)}</output>
    </Hidden>
  );
}
