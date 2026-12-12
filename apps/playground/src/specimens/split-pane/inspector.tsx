import { AppShellAside, Stack, Text, useAdaptivePanelSize } from '@docouno/unica';
import type { PanelResizeDetail } from '@docouno/unica';
import { SplitPanePreview } from '../../prototypes/split-pane/split-pane.proto.js';
import type { PreviewProps } from '../../workbench/types.js';
import { AssignedTags } from '../tag/assigned-tags.js';
import { MetadataFields } from '../inline-field/metadata-fields.js';
import './split-pane.examples.css';

const revisions = [
  ['Dec 10', 'Review requested'],
  ['Dec 8', 'Interviews added'],
  ['Dec 5', 'Summary updated'],
  ['Dec 3', 'Shared with the team'],
  ['Dec 1', 'Document created'],
] as const;
const defaultHeight = 268;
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
      title="Document properties"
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
        secondLabel="Revision history"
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
          <Stack gap={4} style={{ paddingBlock: 12 }}>
            <MetadataFields ctx={ctx} />
            <div style={{ paddingInline: 12 }}>
              <AssignedTags
                long={false}
                canCreate={ctx.story?.controls.create === true}
                rejectAssignment={ctx.story?.controls.rejectTags === true}
              />
            </div>
          </Stack>
        }
        second={
          <Stack gap={8} style={{ paddingInline: 12, paddingBlockEnd: 12 }}>
            <Text as="p" size="body-xs" weight="semibold">
              Revision history
            </Text>
            <ol className="split-pane-example-list">
              {revisions.map(([date, summary]) => (
                <li className="split-pane-revision" key={date}>
                  <Text as="span" color="muted" size="caption-l">
                    {date}
                  </Text>
                  <Text as="span" size="body-xs">
                    {summary}
                  </Text>
                </li>
              ))}
            </ol>
          </Stack>
        }
      />
    </AppShellAside>
  );
}
