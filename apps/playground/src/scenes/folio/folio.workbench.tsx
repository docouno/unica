import type { ReactElement } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { defineScene } from '../../workbench/types.js';
import type { SceneDefinition } from '../../workbench/types.js';

export function defineFolioWorkspaceScene(definition: SceneDefinition): SceneDefinition {
  const Scene = definition.render;
  return defineScene({
    ...definition,
    render: ({ ctx }): ReactElement =>
      ctx ? (
        <OverlayExampleFrame
          ctx={ctx}
          title={definition.title}
          height={960}
          className="folio-workspace-frame"
          modal
          fitViewport
          linksToParent
          documentScroll
        >
          <Scene ctx={ctx} />
        </OverlayExampleFrame>
      ) : (
        <Scene />
      ),
  });
}
