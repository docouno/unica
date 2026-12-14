import {
  AppShell,
  AppShellAside,
  AppShellPane,
  AppShellStage,
  AppShellHeader,
  Button,
  Input,
} from '@docouno/unica';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { Publication } from '../../../src/specimens/app-shell/inspector-panes.js';

export default function InspectorPanesFixture(): ReactElement {
  const [uneven, setUneven] = useState<'contained' | 'document'>();
  return uneven ? (
    <AppShell
      scrollMode={uneven}
      style={{ blockSize: uneven === 'contained' ? '100dvh' : undefined }}
    >
      <AppShellStage
        header={<AppShellHeader>Guide</AppShellHeader>}
        floatingHeader
        inspector={
          <>
            <AppShellAside
              title="Publication"
              floatingHeader
              footer={<Input aria-label="Reference" />}
            >
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index}>
                  <Input aria-label={'Field ' + index} />
                </div>
              ))}
            </AppShellAside>
            <AppShellPane
              title="Files"
              actions={<Button size="s">Add</Button>}
              floatingHeader
              footer={<div style={{ height: 95 }}>Summary</div>}
            >
              <div>
                <Input aria-label="File" />
              </div>
              <div style={{ minHeight: 400 }}>Preview</div>
            </AppShellPane>
          </>
        }
      >
        Edit
      </AppShellStage>
    </AppShell>
  ) : (
    <>
      <Publication />
      <button type="button" onClick={() => setUneven('document')}>
        Uneven sections
      </button>
      <button type="button" onClick={() => setUneven('contained')}>
        Short dock
      </button>
    </>
  );
}
