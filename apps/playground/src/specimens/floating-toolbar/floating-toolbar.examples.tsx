import {
  Button,
  Card,
  FormField,
  Input,
  Modal,
  ModalBody,
  ModalClose,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  Stack,
  Text,
  Title,
} from '@docouno/unica';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { useStoryAction } from '../../workbench/storyFrameState.js';
import type { PreviewProps } from '../../workbench/types.js';
import { FormattingEditor } from './formatting-editor.js';

export function AuthorDraft({ ctx }: PreviewProps): ReactElement {
  return (
    <Stack gap={16} style={{ inlineSize: 'min(100%, 30rem)' }}>
      <FormattingEditor
        subject={ctx.subject}
        disableItalic={ctx.story?.controls.italicUnavailable === true}
      />
      <FormField label="Revision note">
        <Input placeholder="Summarize your changes" />
      </FormField>
    </Stack>
  );
}

export function ScrollingDraft({ ctx }: PreviewProps): ReactElement {
  const [revision, setRevision] = useState(0);
  useStoryAction(ctx, (id) => {
    if (id === 'load-revision') {
      setRevision((value) => value + 1);
    }
  });

  return (
    <div
      className="unica-scrollbar formatting-editor-scroll"
      role="region"
      aria-label="Draft revisions"
      tabIndex={0}
    >
      <Stack gap={16}>
        <Title as="h3" size="body-m">
          Export instructions
        </Title>
        <FormattingEditor
          key={revision}
          subject={ctx.subject}
          passage={revision % 2 ? 'the signed approval' : 'the original receipt'}
        />
        <Text size="body-s" color="secondary">
          <bdi>
            Attach verification notes before handing the export to the next reviewer. A reviewer
            should be able to trace the request, compare the affected documents and see who
            acknowledged the delivery.
          </bdi>
        </Text>
        <Text size="body-s" color="secondary">
          <bdi>
            Reopen the last reviewed export when the destination or required attachments change. The
            revised copy can link back to the existing request.
          </bdi>
        </Text>
      </Stack>
    </div>
  );
}

export function ReviewEditor({ ctx }: PreviewProps): ReactElement {
  return (
    <Card style={{ inlineSize: 'min(100%, 30rem)' }}>
      <Stack gap={16}>
        <Title as="h3" size="body-m">
          Archive instructions
        </Title>
        <FormattingEditor subject={ctx.subject} label="Archive instructions" />
        <FormField label="Delivery note">
          <Input placeholder="Add context for the reviewer" />
        </FormField>
      </Stack>
    </Card>
  );
}

export function ModalEditor({ ctx }: PreviewProps): ReactElement {
  return (
    <Modal>
      <ModalTrigger asChild>
        <Button size="s" tone="neutral" variant="secondary">
          Edit handoff
        </Button>
      </ModalTrigger>
      <ModalContent width="s" size="s">
        <ModalHeader>
          <ModalTitle>Handoff note</ModalTitle>
          <ModalClose />
        </ModalHeader>
        <ModalBody>
          <FormattingEditor subject={ctx.subject} label="Handoff note" />
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
