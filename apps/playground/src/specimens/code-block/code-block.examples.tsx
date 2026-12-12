import {
  Alert,
  AlertDescription,
  AlertTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@docouno/unica';
import type { ReactElement, ReactNode } from 'react';
import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';
import type { PreviewProps } from '../../workbench/types.js';

import { longSource } from './query-source.js';

export const configSource =
  '[sync]\n\tinterval = "15m"\n\tmax_attempts = 3\n\n[archive]\n\tcompress = true';

function decorateLine(line: string): ReactNode {
  const match = /^(\s*)(SELECT|FROM|WHERE|ORDER BY)(.*)$/u.exec(line);
  return match ? (
    <>
      {match[1]}
      <span style={{ color: 'var(--status-info-soft-fg)' }}>{match[2]}</span>
      {match[3]}
    </>
  ) : (
    line
  );
}

export function BoundedListing({ ctx }: PreviewProps): ReactElement {
  return (
    <CodeBlock
      {...ctx.subject}
      source={longSource}
      language="SQL · revision history"
      lineNumbers
      maxBlockSize="8rem"
      renderLine={ctx.story?.controls.syntax === false ? undefined : decorateLine}
    />
  );
}

export function RetryCommand({ ctx }: PreviewProps): ReactElement {
  return (
    <div style={{ inlineSize: 'min(100%, 36rem)', display: 'grid', gap: 'var(--space-12)' }}>
      <Alert size="s" status="warning" role="none">
        <AlertTitle>Archive transfer paused</AlertTitle>
        <AlertDescription>
          <bdi>Check that the archive directory is writable before retrying.</bdi>
        </AlertDescription>
      </Alert>
      <CodeBlock
        {...ctx.subject}
        language="Shell"
        source="archive sync --resume --target ./exports"
        scrollLabel="Archive retry command"
        copyLabel="Copy retry command"
        copyMessages={{ success: 'Command copied', error: 'Could not copy the command' }}
      />
    </div>
  );
}

export function ExpandQuery({ ctx }: PreviewProps): ReactElement {
  return (
    <Collapsible defaultOpen size="s" style={{ inlineSize: 'min(100%, 36rem)' }}>
      <CollapsibleTrigger>Show the source query</CollapsibleTrigger>
      <CollapsibleContent>
        <CodeBlock
          {...ctx.subject}
          language="SQL"
          source={longSource}
          lineNumbers
          renderLine={decorateLine}
        />
      </CollapsibleContent>
    </Collapsible>
  );
}
