import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  AuthorDraft,
  ModalEditor,
  ReviewEditor,
  ScrollingDraft,
} from './floating-toolbar.examples.js';
import { FormattingEditor, PinnedFormatting } from './formatting-editor.js';

export default defineComponent({
  id: 'floating-toolbar',
  title: 'FloatingToolbar',
  category: 'Overlays',
  status: 'UI',
  summary: 'Apply formatting at a text selection while the editor keeps the target range.',
  props: {
    initialBold: {
      kind: 'boolean',
      group: 'Editor example',
      description: 'Starts with the middle phrase in bold.',
      default: false,
      demo: true,
    },
    disableItalic: {
      kind: 'boolean',
      group: 'Editor example',
      description: 'Makes Italic unavailable for this document.',
      default: false,
      demo: true,
    },
  },
  code: () => `import { FloatingToolbar } from '@docouno/unica';

<FloatingToolbar label="Formatting" actions={actions}
  anchor={{ editor, getAnchor: readSelectionRect }} open={hasSelection}
  onEscape={restoreSelection} onExit={dismiss} onAction={applyFormatting} />`,
  render: withOverlaySurface(({ ctx, values }) => {
    const { initialBold, disableItalic } = values;
    return ctx.tab === 'states' ? (
      <PinnedFormatting
        subject={ctx.subject}
        initialBold={initialBold}
        disableItalic={disableItalic}
      />
    ) : (
      <FormattingEditor
        key={String(initialBold)}
        subject={ctx.subject}
        initialBold={initialBold}
        disableItalic={disableItalic}
      />
    );
  }, 'border-box'),
  states: [
    {
      id: 'actions',
      title: 'Selected and unavailable commands',
      rows: 'initialBold',
      cols: 'disableItalic',
      caption:
        'Compare the pressed Bold and unavailable Italic treatments. Clear formatting is a separate command without a pressed state.',
    },
  ],
  cases: [
    {
      id: 'format-selection',
      title: 'Format a selection',
      caption:
        'Select a phrase and apply formatting with the pointer or press F8 to enter the toolbar. Turn on Italic unavailable to try arrow navigation past that command. Tab or click into Revision note to leave.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      controls: {
        italicUnavailable: { kind: 'boolean', label: 'Italic unavailable', default: false },
      },
      render: withOverlaySurface(AuthorDraft, 'border-box'),
    },
    {
      id: 'target-visibility',
      title: 'Selection in a scrolling editor',
      caption:
        'Select a phrase, then scroll the draft until the selection leaves the viewport. Load revised draft replaces the current document so you can select a target in the new text.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      actions: [{ id: 'load-revision', label: 'Load revised draft' }],
      render: withOverlaySurface(ScrollingDraft, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'review-editor',
      title: 'Draft and review note',
      mode: 'live',
      caption: 'Format the draft, then move focus to the separate delivery note.',
      code: `import { Card, FormField, Input, Stack, Title } from '@docouno/unica';
import { FormattingEditor } from './formatting-editor.js';

export function ReviewEditor() {
  return (
    <Card>
      <Stack gap={16}>
        <Title as="h3" size="body-m">Archive instructions</Title>
        <FormattingEditor label="Archive instructions" />
        <FormField label="Delivery note">
          <Input placeholder="Add context for the reviewer" />
        </FormField>
      </Stack>
    </Card>
  );
}`,
      render: withOverlaySurface(ReviewEditor, 'border-box'),
    },
    {
      id: 'modal-editor',
      title: 'Formatting inside a dialog',
      mode: 'live',
      caption:
        'Open the handoff note, select text and press F8. Escape returns to the selected text. Press Escape again to close the dialog.',
      code: `import {
  Button, Modal, ModalBody, ModalClose, ModalContent, ModalHeader, ModalTitle, ModalTrigger,
} from '@docouno/unica';
import { FormattingEditor } from './formatting-editor.js';

export function EditHandoff() {
  return (
    <Modal>
      <ModalTrigger asChild>
        <Button size="s" tone="neutral" variant="secondary">Edit handoff</Button>
      </ModalTrigger>
      <ModalContent width="s" size="s">
        <ModalHeader>
          <ModalTitle>Handoff note</ModalTitle>
          <ModalClose />
        </ModalHeader>
        <ModalBody>
          <FormattingEditor label="Handoff note" />
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}`,
      render: ModalEditor,
    },
  ],
});
