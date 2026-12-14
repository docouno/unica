import type { ReactElement } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import type { PreviewProps } from '../../workbench/types.js';
import { ShellSample } from './app-shell.sample.js';
import type { ShellSampleProps } from './app-shell.sample.js';

export function AppShellPreview({ ctx, ...sample }: PreviewProps & ShellSampleProps): ReactElement {
  return (
    <OverlayExampleFrame
      ctx={ctx}
      title="Workspace frame"
      height={sample.floatingHeader ? 440 : 360}
      modal
      documentScroll={sample.scrollMode === 'document'}
    >
      <ShellSample {...sample} subject={ctx.subject} />
    </OverlayExampleFrame>
  );
}
