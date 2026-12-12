import { panelWidth } from '../filter-section/filter-sidebar-controls.js';
import { propertyOwner } from '../inline-field/property-controls.js';
import { Inspector } from './inspector.js';

const inspectorControls = {
  width: panelWidth,
  rejectResize: { kind: 'boolean', label: 'Keep pane size', default: false },
  rejectEdit: propertyOwner,
  rejectTags: { kind: 'boolean', label: 'Decline tag assignments', default: false },
  create: { kind: 'boolean', label: 'Allow creating tags', default: false },
} as const;

export const inspectorComposition = {
  id: 'inspector',
  title: 'Document inspector',
  mode: 'live',
  controls: inspectorControls,
  reset: true,
  caption:
    'Edit values and tags in the upper pane. Move the divider with the pointer or arrow keys. Scroll the revision history independently.',
  render: Inspector,
  code: `import { AppShellAside, useAdaptivePanelSize } from '@docouno/unica';
import { SplitPanePreview } from '../../prototypes/split-pane/split-pane.proto.js';

export function DocumentInspector({ properties, tags, history }) {
  const sizing = useAdaptivePanelSize({
    id: 'document-inspector:properties',
    axis: 'vertical',
    defaultSize: 268,
    min: 96,
    max: 360,
  });
  return (
    <AppShellAside title="Document properties" bodyLayout="panes"
      style={{ blockSize: 480, inlineSize: 300, maxInlineSize: '100%' }}>
      <SplitPanePreview axis="vertical" firstLabel="Properties"
        secondLabel="Revision history" first={<>{properties}{tags}</>} second={history}
        defaultSize={268} firstMin={96} firstMax={360} secondMin={96}
        size={sizing.size} onResize={sizing.onResize} onResizeEnd={sizing.onResizeEnd} />
    </AppShellAside>
  );
}`,
} as const;
