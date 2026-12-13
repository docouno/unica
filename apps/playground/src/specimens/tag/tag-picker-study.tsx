import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Stack,
} from '@docouno/unica';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import type { PreviewProps } from '../../workbench/types.js';
import { AssignedTags } from './assigned-tags.js';

export function TagPickerStudy({ ctx, inDrawer = false }: PreviewProps & { inDrawer?: boolean }) {
  const content = (
    <AssignedTags
      canCreate={ctx.story?.controls.create === true}
      rejectAssignment={ctx.story?.controls.rejectTags === true}
      rejectRemoval={ctx.story?.controls.rejectRemoval === true}
    />
  );
  return (
    <Stack
      gap={12}
      data-surface={inDrawer ? 'overlay' : ctx.surface}
      className={!inDrawer && ctx.surface === 'overlay' ? 'unica-overlay-surface' : undefined}
      style={{
        position: 'relative',
        padding: inDrawer ? 0 : 12,
        inlineSize: Number(ctx.story?.controls.width ?? 300),
        maxInlineSize: '100%',
        marginInline: 'auto',
      }}
    >
      {content}
    </Stack>
  );
}

export function TagPickerDrawer(props: PreviewProps) {
  return (
    <OverlayExampleFrame ctx={props.ctx} title="Document tags" height={420} modal>
      <Drawer>
        <DrawerTrigger asChild>
          <Button size="s" tone="neutral">
            Open tags
          </Button>
        </DrawerTrigger>
        <DrawerContent side="end" size="s">
          <DrawerHeader>
            <DrawerTitle>Document tags</DrawerTitle>
            <DrawerClose aria-label="Close document tags" />
          </DrawerHeader>
          <DrawerBody>
            <TagPickerStudy {...props} inDrawer />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </OverlayExampleFrame>
  );
}
