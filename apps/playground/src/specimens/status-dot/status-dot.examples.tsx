import {
  Flex,
  Link,
  List,
  ListItem,
  ListItemContent,
  ListItemMeta,
  ListItemTitle,
  Stack,
  Text,
} from '@docouno/unica';
import type { ReactElement } from 'react';
import { StatusDot } from '../../prototypes/status-dot/status-dot.proto.js';
import type { PreviewProps } from '../../workbench/types.js';

export function FeedPresence({ ctx }: PreviewProps): ReactElement {
  return (
    <Stack gap={8} style={{ inlineSize: 'min(100%, 22rem)' }}>
      <Flex gap={12} align="center" justify="space-between">
        <Text size="body-s" as="span">
          Event feed
        </Text>
        <StatusDot {...ctx.subject} status="success" label="Receiving events" />
      </Flex>
      <Flex gap={12} align="center" justify="space-between">
        <Text size="body-s" as="span">
          Archive feed
        </Text>
        <StatusDot {...ctx.subject} status="success" active={false} label="Paused" />
      </Flex>
    </Stack>
  );
}

export function DeliveryResults({ ctx }: PreviewProps): ReactElement {
  return (
    <List
      size="s"
      markers={false}
      dividers
      aria-label="Delivery results"
      style={{ inlineSize: 'min(100%, 26rem)' }}
    >
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Delivery retry</ListItemTitle>
          <ListItemMeta>
            <StatusDot {...ctx.subject} status="success" />
            Delivered
          </ListItemMeta>
        </ListItemContent>
      </ListItem>
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Delivery retry</ListItemTitle>
          <ListItemMeta>
            <StatusDot {...ctx.subject} status="danger" />
            Failed
          </ListItemMeta>
        </ListItemContent>
      </ListItem>
    </List>
  );
}

export function InlineAvailability({ ctx }: PreviewProps): ReactElement {
  const detailsId = `${ctx.id}-sync-schedule`;

  return (
    <Stack gap={8} style={{ inlineSize: 'min(100%, 26rem)' }}>
      <Text size="body-s">
        <bdi>
          Archive sync is <StatusDot {...ctx.subject} status="info" active={false} />
          {'\u00a0'}paused. <Link href={`#${detailsId}`}>See the sync schedule</Link>.
        </bdi>
      </Text>
      <Text id={detailsId} size="caption-l" color="secondary">
        <bdi>The next scheduled run starts at 08:00 UTC.</bdi>
      </Text>
    </Stack>
  );
}

export const deliveryResultsCode = `import { List, ListItem, ListItemContent, ListItemMeta, ListItemTitle } from '@docouno/unica';
import { StatusDot } from '../../prototypes/status-dot/status-dot.proto.js';

<List size="s" markers={false} dividers aria-label="Delivery results">
  <ListItem>
    <ListItemContent>
      <ListItemTitle>Delivery retry</ListItemTitle>
      <ListItemMeta><StatusDot status="success" />Delivered</ListItemMeta>
    </ListItemContent>
  </ListItem>
  <ListItem>
    <ListItemContent>
      <ListItemTitle>Delivery retry</ListItemTitle>
      <ListItemMeta><StatusDot status="danger" />Failed</ListItemMeta>
    </ListItemContent>
  </ListItem>
</List>`;

export const inlineAvailabilityCode = `import { Link, Stack, Text } from '@docouno/unica';
import { StatusDot } from '../../prototypes/status-dot/status-dot.proto.js';

<Stack gap={8}>
  <Text size="body-s">
    <bdi>Archive sync is <StatusDot status="info" active={false} />
    {'\\u00a0'}paused. <Link href="#sync-schedule">See the sync schedule</Link>.</bdi>
  </Text>
  <Text id="sync-schedule" size="caption-l" color="secondary">
    <bdi>The next scheduled run starts at 08:00 UTC.</bdi>
  </Text>
</Stack>`;
