import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Code,
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandTrigger,
  Empty,
  EmptyTitle,
  Stack,
  Text,
} from '@docouno/unica';
import { Fragment, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { HighlightText } from '../../prototypes/highlight-text/highlight-text.proto.js';
import { literalQuery } from '../../prototypes/highlight-text/literal-query.js';
import type { PreviewProps } from '../../workbench/types.js';
import { DialogStudy } from '../shared/dialog-study.js';

export function LiteralMatches({ ctx }: PreviewProps): ReactElement {
  const query = ctx.story?.controls.query;
  return (
    <Text size="body-m" as="p">
      <HighlightText
        {...ctx.subject}
        dir="auto"
        text="[A] aA <em>"
        query={query === 'clear' ? '' : typeof query === 'string' ? query : 'a'}
      />
    </Text>
  );
}

const unicodeExamples = [
  { text: 'Straße', query: 'STRASSE' },
  { text: 'İa', query: 'a' },
  { text: 'ааа', query: 'аа' },
] as const;

export function UnicodeMatches({ ctx }: PreviewProps): ReactElement {
  return (
    <dl
      style={{
        display: 'grid',
        gridTemplateColumns: 'max-content minmax(0, 1fr)',
        rowGap: 'var(--space-8)',
        columnGap: 'var(--space-16)',
        margin: 0,
        inlineSize: 'min(100%, 20rem)',
        alignItems: 'baseline',
      }}
    >
      {unicodeExamples.map(({ text, query }) => (
        <Fragment key={text}>
          <dt>
            <Code>{query}</Code>
          </dt>
          <dd style={{ marginInlineStart: 0 }}>
            <Text as="span" size="body-m">
              <HighlightText {...ctx.subject} text={text} query={query} />
            </Text>
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}

const sampleCommands = [
  { id: 'open', title: 'Open release notes', meta: 'Document' },
  { id: 'draft', title: 'Draft a release summary', meta: 'Action' },
  { id: 'publish', title: 'Publish an update', meta: 'Action' },
] as const;

function SearchCommands({ ctx }: PreviewProps): ReactElement {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('release');
  const [selected, setSelected] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const pattern = literalQuery(query);
  const matches = sampleCommands.filter(({ title }) => title.search(pattern) >= 0);

  return (
    <>
      <Stack gap={8} align="start">
        <CommandTrigger ref={trigger} placeholder="Search commands" onClick={() => setOpen(true)} />
        {selected && (
          <Text size="caption-l" role="status">
            {selected}
          </Text>
        )}
      </Stack>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        returnFocus={trigger}
        aria-label="Release commands"
      >
        <CommandPaletteInput
          placeholder="Search commands"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <CommandPaletteList>
          {matches.map(({ id, title, meta }) => (
            <CommandPaletteItem
              key={id}
              value={id}
              title={<HighlightText {...ctx.subject} text={title} query={query} />}
              meta={meta}
              onSelect={() => {
                setSelected(title);
                setOpen(false);
              }}
            />
          ))}
          {!matches.length && (
            <CommandPaletteEmpty>
              <Empty size="s">
                <EmptyTitle>No matching commands</EmptyTitle>
              </Empty>
            </CommandPaletteEmpty>
          )}
        </CommandPaletteList>
      </CommandPalette>
    </>
  );
}

export function ActiveCommand({ ctx }: PreviewProps): ReactElement {
  return (
    <DialogStudy ctx={ctx} height={260} title="Highlights in the command palette">
      <SearchCommands ctx={ctx} />
    </DialogStudy>
  );
}

const excerpt = 'Keep the previous snapshot until the new snapshot passes verification.';

export function SearchExcerpt({ ctx }: PreviewProps): ReactElement {
  return (
    <Card variant="subtle" style={{ inlineSize: 'min(100%, 26rem)' }}>
      <CardHeader>
        <CardTitle>Backup retention guide</CardTitle>
      </CardHeader>
      <CardBody>
        <Text size="body-s" color="secondary">
          <HighlightText {...ctx.subject} dir="auto" text={excerpt} query="snapshot" />
        </Text>
      </CardBody>
    </Card>
  );
}

export const searchExcerptCode = `import { Card, CardBody, CardHeader, CardTitle, Text } from '@docouno/unica';
import { HighlightText } from '../../prototypes/highlight-text/highlight-text.proto.js';

<Card variant="subtle">
  <CardHeader><CardTitle>Backup retention guide</CardTitle></CardHeader>
  <CardBody>
    <Text size="body-s" color="secondary">
      <HighlightText dir="auto" text=${JSON.stringify(excerpt)} query="snapshot" />
    </Text>
  </CardBody>
</Card>`;

export const activeCommandCode = `import { useState } from 'react';
import { CommandPalette, CommandPaletteInput, CommandPaletteItem, CommandPaletteList, CommandTrigger } from '@docouno/unica';
import { HighlightText } from '../../prototypes/highlight-text/highlight-text.proto.js';
import { literalQuery } from '../../prototypes/highlight-text/literal-query.js';

const commands = [
  { id: 'open', title: 'Open release notes' },
  { id: 'draft', title: 'Draft a release summary' },
  { id: 'publish', title: 'Publish an update' },
];

export function ReleaseCommands({ onSelect }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('release');
  const pattern = literalQuery(query);
  const results = commands.filter(({ title }) => title.search(pattern) >= 0);

  return (
    <>
      <CommandTrigger placeholder="Search commands" onClick={() => setOpen(true)} />
      <CommandPalette open={open} onOpenChange={setOpen} aria-label="Release commands">
        <CommandPaletteInput placeholder="Search commands" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
        <CommandPaletteList>
          {results.map(({ id, title }) => (
            <CommandPaletteItem
              key={id}
              value={id}
              title={<HighlightText text={title} query={query} />}
              onSelect={() => { onSelect(id); setOpen(false); }}
            />
          ))}
        </CommandPaletteList>
      </CommandPalette>
    </>
  );
}`;
