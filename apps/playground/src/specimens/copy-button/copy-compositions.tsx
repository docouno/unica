import {
  Code,
  FormField,
  Input,
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemTitle,
  Stack,
} from '@docouno/unica';
import type { ReactElement } from 'react';
import { CopyButton } from '../../prototypes/copy-button/copy-button.proto.js';
import type { PreviewProps } from '../../workbench/types.js';

export function ShareLink({ ctx }: PreviewProps): ReactElement {
  const url = 'https://example.com/guide/installation';

  return (
    <Stack {...ctx.subject} gap={12} align="start" style={{ inlineSize: 'min(100%, 30rem)' }}>
      <FormField label="Share link" style={{ inlineSize: '100%' }}>
        <Input readOnly value={url} dir="ltr" />
      </FormField>
      <CopyButton text={url} label="Copy link" />
    </Stack>
  );
}

const references = [
  { title: 'Release branch', value: 'release/2026.12' },
  { title: 'Build reference', value: 'build-2741' },
];

export function ReleaseReferences({ ctx }: PreviewProps): ReactElement {
  return (
    <List
      {...ctx.subject}
      aria-label="Release references"
      markers={false}
      dividers
      size="s"
      style={{ inlineSize: 'min(100%, 30rem)' }}
    >
      {references.map(({ title, value }) => (
        <ListItem key={value}>
          <ListItemContent>
            <ListItemTitle>{title}</ListItemTitle>
            <ListItemDescription>
              <Code>{value}</Code>
            </ListItemDescription>
          </ListItemContent>
          <ListItemActions>
            <CopyButton text={value} label={`Copy ${title.toLowerCase()}`} compact />
          </ListItemActions>
        </ListItem>
      ))}
    </List>
  );
}
