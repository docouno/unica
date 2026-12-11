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
    'Resize Properties with the divider or arrow keys. Edit values in place, then open, remove or add a tag. Both panes scroll inside the fixed AppShellAside.',
  render: Inspector,
  code: `import { AppShellAside, useAdaptivePanelSize } from '@docouno/unica';
import { SplitPanePreview } from '../../prototypes/split-pane/split-pane.proto.js';

export function DocumentInspector({ properties, tags }) {
  const sizing = useAdaptivePanelSize({
    id: 'document-inspector:properties',
    axis: 'vertical',
    defaultSize: 208,
    min: 96,
    max: 360,
  });
  return (
    <AppShellAside title="Document inspector" bodyLayout="panes"
      style={{ blockSize: 480, inlineSize: 300, maxInlineSize: '100%' }}>
      <SplitPanePreview axis="vertical" firstLabel="Properties"
        secondLabel="Tags and classification" first={properties} second={tags}
        defaultSize={208} firstMin={96} firstMax={360} secondMin={96}
        size={sizing.size} onResize={sizing.onResize} onResizeEnd={sizing.onResizeEnd} />
    </AppShellAside>
  );
}`,
} as const;
