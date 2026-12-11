import { AppShellAside, Divider, Stack, Text, useAdaptivePanelSize } from '@docouno/unica';
import type { PanelResizeDetail } from '@docouno/unica';
import { SplitPanePreview } from '../../prototypes/split-pane/split-pane.proto.js';
import type { PreviewProps } from '../../workbench/types.js';
import { AssignedTags } from '../tag/assigned-tags.js';
import { MetadataFields } from '../inline-field/metadata-fields.js';
import './split-pane.examples.css';

const defaultHeight = 208;
const firstMin = 96;
const secondMin = 96;

export function Inspector({ ctx }: PreviewProps) {
  const size = useAdaptivePanelSize({
    id: `workbench:document-inspector:${ctx.theme.id}`,
    defaultSize: defaultHeight,
    axis: 'vertical',
    min: firstMin,
    max: 360,
  });
  const width = Number(ctx.story?.controls.width ?? 300);
  const rejected = ctx.story?.controls.rejectResize === true;

  function resize(value: number, detail: PanelResizeDetail) {
    ctx.action('Resize properties')({ value, ...detail });
    return rejected ? null : size.onResize(value, detail);
  }

  return (
    <AppShellAside
      title="Document inspector"
      aria-label="Document inspector"
      bodyLayout="panes"
      className={
        ctx.surface === 'overlay'
          ? 'split-pane-inspector-preview unica-overlay-surface'
          : 'split-pane-inspector-preview'
      }
      data-surface={ctx.surface}
      style={{ inlineSize: width, maxInlineSize: '100%', blockSize: 480, marginInline: 'auto' }}
    >
      <SplitPanePreview
        {...ctx.subject}
        axis="vertical"
        firstLabel="Properties"
        secondLabel="Tags and classification"
        defaultSize={defaultHeight}
        size={size.size}
        firstMin={firstMin}
        firstMax={360}
        secondMin={secondMin}
        onResize={resize}
        onResizeEnd={(value, detail) => {
          size.onResizeEnd(value, detail);
          ctx.action('Finish resizing')({ value, ...detail });
        }}
        first={
          <Stack gap={8} style={{ paddingBlock: 12 }}>
            <Text as="p" size="body-s" weight="semibold" style={{ paddingInline: 12 }}>
              Properties
            </Text>
            <MetadataFields ctx={ctx} />
            <Text as="p" size="body-xs" color="secondary" style={{ paddingInline: 12 }}>
              Metadata is included in exports.
            </Text>
          </Stack>
        }
        second={
          <Stack gap={12} style={{ padding: 12 }}>
            <AssignedTags
              canCreate={ctx.story?.controls.create === true}
              rejectAssignment={ctx.story?.controls.rejectTags === true}
            />
            <Divider />
            <Text as="p" size="body-xs" color="secondary">
              Assigned tags are visible to the workspace.
            </Text>
          </Stack>
        }
      />
    </AppShellAside>
  );
}
