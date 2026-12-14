import { CopyButton, Flex, FormField, Input, Stack, Text } from '@docouno/unica';
import type { ReactElement } from 'react';
import { useEffect, useRef } from 'react';
import { useStoryAction } from '../../workbench/storyFrameState.js';
import type { PreviewProps } from '../../workbench/types.js';

interface PendingWrite {
  readonly resolve: () => void;
  readonly reject: (reason: Error) => void;
}

const firstReference = 'build-41';
const secondReference = 'build-42';

export function ClipboardLifecycle({ ctx }: PreviewProps): ReactElement {
  const writes = useRef<PendingWrite[]>([]);
  const text = ctx.story?.controls.source === 'second' ? secondReference : firstReference;

  useStoryAction(ctx, (actionId) => {
    const write = actionId === 'resolve-oldest' ? writes.current.shift() : writes.current.pop();
    if (actionId === 'reject-latest') {
      write?.reject(new Error('The preview declined the clipboard write'));
    } else {
      write?.resolve();
    }
  });

  function simulateWrite(): Promise<void> {
    return new Promise((resolve, reject) => {
      writes.current.push({ resolve, reject });
    });
  }

  return (
    <Stack gap={12} align="start">
      <FormField label="Build reference" style={{ maxInlineSize: '100%' }}>
        <Input readOnly value={text} dir="ltr" />
      </FormField>
      <CopyButton {...ctx.subject} text={text} label="Copy reference" writeText={simulateWrite} />
    </Stack>
  );
}

function FeedbackSample({
  phase,
  compact,
}: {
  readonly phase: 'pending' | 'success' | 'error';
  readonly compact: boolean;
}): ReactElement {
  const button = useRef<HTMLButtonElement>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) {
      return;
    }
    started.current = true;
    button.current?.click();
  }, []);
  return (
    <CopyButton
      ref={button}
      inert
      compact={compact}
      text="Example"
      style={{ minBlockSize: 'var(--size-m-height)' }}
      writeText={() =>
        new Promise<void>((resolve, reject) => {
          if (phase === 'success') {
            resolve();
          }
          if (phase === 'error') {
            reject(new Error('Example denial'));
          }
        })
      }
    />
  );
}

export function CopyFeedback({ ctx }: PreviewProps): ReactElement {
  return (
    <Flex {...ctx.subject} gap={24} align="start" wrap="wrap">
      {[
        { label: 'Labelled action', compact: false },
        { label: 'Compact action', compact: true },
      ].map(({ label, compact }) => (
        <Stack key={label} gap={8}>
          <Text size="caption-l" color="muted">
            {label}
          </Text>
          {(['pending', 'success', 'error'] as const).map((phase) => (
            <FeedbackSample key={phase} phase={phase} compact={compact} />
          ))}
        </Stack>
      ))}
    </Flex>
  );
}
