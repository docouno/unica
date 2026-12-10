import { useId, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  BellSimpleIcon,
  CalendarDotsIcon,
  DatabaseIcon,
  DotsThreeIcon,
  FileTextIcon,
  KeyIcon,
  ShieldCheckIcon,
} from '@phosphor-icons/react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  IconButton,
  Link,
  Stack,
  Switch,
  Text,
  Title,
} from '@docouno/unica';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@docouno/unica';
import {
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemMeta,
  ListItemTitle,
} from '@docouno/unica';
import type { PreviewContext, PreviewProps, Surface } from '../../workbench/types.js';
import { ExampleSurface } from '../shared/example-surface.js';
import { CredentialNotes } from './credential-notes.js';
import { RouterPreview } from './document-list.js';

export function ProseExamples({ ctx }: PreviewProps) {
  return (
    <div style={{ inlineSize: 'min(100%, 50ch)' }}>
      <ExampleSurface surface={ctx.surface}>
        <CredentialNotes subject={ctx.subject} />
      </ExampleSurface>
    </div>
  );
}

export function SizeExamples({ ctx }: PreviewProps): ReactElement {
  return (
    <div
      style={{
        inlineSize: 'min(100%, 512px)',
        paddingInline: 'var(--space-16)',
        boxSizing: 'border-box',
      }}
    >
      <ExampleSurface surface={ctx.surface} gap={16}>
        <section aria-label="Compact rows">
          <Stack gap={16}>
            <Title as="h3" size="body-m">
              Compact · S
            </Title>
            <List {...ctx.subject} size="s" markers={false} dividers reserveLeading>
              <ListItem {...ctx.subject}>
                <ListItemContent>
                  <ListItemMedia>
                    <ShieldCheckIcon aria-hidden="true" />
                  </ListItemMedia>
                  <ListItemTitle>Snapshot verified</ListItemTitle>
                </ListItemContent>
                <ListItemActions>
                  <Badge size="s" status="success">
                    Verified
                  </Badge>
                </ListItemActions>
              </ListItem>
              <ListItem {...ctx.subject}>
                <ListItemContent>
                  <ListItemTitle>Retention period</ListItemTitle>
                </ListItemContent>
                <ListItemActions>30 days</ListItemActions>
              </ListItem>
            </List>
          </Stack>
        </section>
        <section aria-label="Standard rows">
          <Stack gap={16}>
            <Title as="h3" size="body-m">
              Standard · M
            </Title>
            <List {...ctx.subject} size="m" markers={false} dividers reserveLeading>
              <ListItem {...ctx.subject}>
                <ListItemContent>
                  <ListItemMedia>
                    <Avatar size="s" fallback="ST" alt="" />
                  </ListItemMedia>
                  <ListItemTitle>Storage maintenance</ListItemTitle>
                  <ListItemDescription>Snapshot history and export keys</ListItemDescription>
                </ListItemContent>
                <ListItemActions>{<Badge status="info">Managed</Badge>}</ListItemActions>
              </ListItem>
              <ListItem {...ctx.subject}>
                <ListItemContent>
                  <ListItemTitle>Regional backups</ListItemTitle>
                  <ListItemDescription>Next run at 02:00 UTC</ListItemDescription>
                </ListItemContent>
              </ListItem>
            </List>
          </Stack>
        </section>
        <section aria-label="Spacious rows">
          <Stack gap={16}>
            <Title as="h3" size="body-m">
              Spacious · L
            </Title>
            <List {...ctx.subject} size="l" markers={false} dividers reserveLeading>
              <ListItem {...ctx.subject}>
                <ListItemContent>
                  <ListItemMedia>
                    <Avatar size="m" fallback="OP" alt="" />
                  </ListItemMedia>
                  <ListItemTitle>Operations calendar</ListItemTitle>
                  <ListItemDescription>
                    {'Scheduled maintenance and verification windows'}
                  </ListItemDescription>
                </ListItemContent>
                <ListItemActions>{<Badge size="l">Team</Badge>}</ListItemActions>
              </ListItem>
              <ListItem {...ctx.subject}>
                <ListItemContent>
                  <ListItemMedia>
                    <CalendarDotsIcon aria-hidden="true" />
                  </ListItemMedia>
                  <ListItemTitle>Audit schedule</ListItemTitle>
                  <ListItemDescription>Quarterly review</ListItemDescription>
                </ListItemContent>
              </ListItem>
            </List>
          </Stack>
        </section>
      </ExampleSurface>
    </div>
  );
}

export function LiveRows({
  surface = 'base',
  subject,
}: {
  readonly surface?: Surface;
  readonly subject?: PreviewContext['subject'];
}): ReactElement {
  const handoff = useId();
  const history = useId();
  const heading = useId();
  const [message, setMessage] = useState('');
  const [logging, setLogging] = useState(true);
  const [verified, setVerified] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const contents = (
    <>
      <Title id={heading} as="h3" size="body-m">
        Service configuration
      </Title>
      <List {...subject} aria-labelledby={heading} size="s" markers={false} reserveLeading dividers>
        <ListItem>
          <ListItemContent>
            <ListItemMedia>
              <BellSimpleIcon aria-hidden="true" />
            </ListItemMedia>
            <ListItemTitle>Export activity</ListItemTitle>
            <ListItemDescription>Notify the operations team</ListItemDescription>
          </ListItemContent>
          <ListItemActions>
            <Switch
              size="s"
              checked={logging}
              onCheckedChange={setLogging}
              aria-label="Notify the operations team about exports"
            />
          </ListItemActions>
        </ListItem>
        <ListItem>
          <ListItemContent as="a" href={`#${handoff}`} disclosure={false}>
            <ListItemMedia>
              <FileTextIcon aria-hidden="true" />
            </ListItemMedia>
            <ListItemTitle>Credential handoff</ListItemTitle>
            <ListItemDescription>
              {pinned
                ? 'Pinned instructions for the next maintainer'
                : 'Instructions for the next maintainer'}
            </ListItemDescription>
            <ListItemMeta>2h ago</ListItemMeta>
          </ListItemContent>
          <ListItemActions>
            <Menu size="s">
              <MenuTrigger asChild>
                <IconButton size="s" icon={DotsThreeIcon} aria-label="Credential handoff actions" />
              </MenuTrigger>
              <MenuContent>
                <MenuItem
                  onClick={() => {
                    setShowLink(true);
                    setMessage('Handoff link ready.');
                  }}
                >
                  Show note link
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    setPinned(!pinned);
                    setMessage(pinned ? 'Handoff notes unpinned.' : 'Handoff notes pinned.');
                  }}
                >
                  {pinned ? 'Unpin notes' : 'Pin notes'}
                </MenuItem>
              </MenuContent>
            </Menu>
          </ListItemActions>
        </ListItem>
        <ListItem>
          <ListItemContent asChild>
            <RouterPreview
              href={`#${history}`}
              onNavigate={() => {
                window.location.hash = history;
                setMessage('Rotation history opened.');
              }}
            >
              <ListItemMedia>
                <KeyIcon aria-hidden="true" />
              </ListItemMedia>
              <ListItemTitle>Rotation history</ListItemTitle>
              <ListItemDescription>Reviewed changes to export keys</ListItemDescription>
              <ListItemMeta>4 Jun</ListItemMeta>
            </RouterPreview>
          </ListItemContent>
        </ListItem>
        <ListItem>
          <ListItemContent
            as="button"
            onClick={() => {
              setVerified(true);
              setMessage('Cold storage connection verified.');
            }}
          >
            <ListItemMedia>
              <DatabaseIcon aria-hidden="true" />
            </ListItemMedia>
            <ListItemTitle>Verify connection</ListItemTitle>
            <ListItemDescription>
              {'Check whether exports can reach cold storage.'}
            </ListItemDescription>
            {verified && (
              <ListItemMeta>
                <Badge size="s" status="success">
                  Verified
                </Badge>
              </ListItemMeta>
            )}
          </ListItemContent>
        </ListItem>
      </List>
      <Text id={handoff} size="caption-l" color="muted">
        <bdi>Keep the previous credential available until verification ends.</bdi>
      </Text>
      {showLink && <Link href={'#' + handoff}>Handoff notes link</Link>}
      <Text id={history} size="caption-l" color="muted">
        <bdi>Last key rotation: 4 June.</bdi>
      </Text>
      <Text size="caption-l" color="secondary" role="status">
        <bdi>{message}</bdi>
      </Text>
    </>
  );

  return (
    <div style={{ inlineSize: 'min(100%, 420px)' }}>
      {surface === 'overlay' ? (
        <ExampleSurface surface={surface}>
          <section aria-labelledby={heading}>
            <Stack gap={12}>{contents}</Stack>
          </section>
        </ExampleSurface>
      ) : (
        <Card aria-labelledby={heading}>
          <Stack gap={12}>{contents}</Stack>
        </Card>
      )}
    </div>
  );
}

export function StateExamples({ ctx }: PreviewProps): ReactElement {
  const [message, setMessage] = useState('');
  const [requestSent, setRequestSent] = useState(false);
  const receipt = useRef<HTMLParagraphElement>(null);
  const section = useId();
  const history = section + '-history';
  const backup = section + '-backup';
  const access = section + '-access';
  return (
    <div style={{ inlineSize: 'min(100%, 480px)' }}>
      <ExampleSurface surface={ctx.surface} gap={16}>
        <List
          {...ctx.subject}
          aria-label="Action states"
          size="s"
          markers={false}
          dividers
          reserveLeading
        >
          <ListItem>
            <ListItemContent as="a" href={`#${history}`}>
              <ListItemMedia>
                <FileTextIcon aria-hidden="true" />
              </ListItemMedia>
              <ListItemTitle>Rotation history</ListItemTitle>
              <ListItemMeta>Rest</ListItemMeta>
            </ListItemContent>
          </ListItem>
          <ListItem>
            <ListItemContent as="a" href={`#${backup}`}>
              <ListItemTitle>Backup policy</ListItemTitle>
              <ListItemMeta>Policy</ListItemMeta>
            </ListItemContent>
          </ListItem>
          <ListItem>
            <ListItemContent
              as="button"
              onClick={() => setMessage('Cold storage connection verified.')}
            >
              <ListItemTitle>Verify connection</ListItemTitle>
              <ListItemMeta>Command</ListItemMeta>
            </ListItemContent>
          </ListItem>
          <ListItem>
            <ListItemContent as="a" href={`#${access}`} aria-current="page">
              <ListItemTitle>Access policy</ListItemTitle>
              <ListItemMeta>Current</ListItemMeta>
            </ListItemContent>
          </ListItem>
          <ListItem>
            <ListItemContent as="a" href={`#${access}`} disabled>
              <ListItemTitle>Archived export keys</ListItemTitle>
              <ListItemDescription>
                {'Vault access is required to open the archive.'}
              </ListItemDescription>
            </ListItemContent>
            <ListItemActions>
              <Button
                size="s"
                variant="secondary"
                tone="neutral"
                aria-label={
                  requestSent
                    ? 'Access requested for archived export keys'
                    : 'Request access to archived export keys'
                }
                disabled={requestSent}
                onClick={() => {
                  receipt.current?.focus();
                  setRequestSent(true);
                  setMessage('Access request recorded.');
                }}
              >
                {requestSent ? 'Requested' : 'Request access'}
              </Button>
            </ListItemActions>
          </ListItem>
          <ListItem hidden>
            <ListItemContent>
              <ListItemTitle>Hidden revision</ListItemTitle>
            </ListItemContent>
          </ListItem>
          <ListItem>
            <ListItemContent as="button" onClick={() => undefined} disabled>
              <ListItemTitle>Edit retention policy</ListItemTitle>
              <ListItemDescription>Managed by the storage administrator.</ListItemDescription>
            </ListItemContent>
          </ListItem>
          <ListItem>
            <ListItemContent asChild disabled>
              <RouterPreview href={`#${history}`} onNavigate={() => undefined}>
                <ListItemTitle>Legacy export history</ListItemTitle>
                <ListItemDescription>The archive has been removed.</ListItemDescription>
              </RouterPreview>
            </ListItemContent>
          </ListItem>
          <ListItem hidden>
            <ListItemContent>
              <ListItemTitle>Hidden last revision</ListItemTitle>
            </ListItemContent>
          </ListItem>
        </List>
        <Stack gap={4}>
          <Text id={history} size="caption-l" color="secondary">
            <bdi>Rotation history: the last key rotation was on 4 June.</bdi>
          </Text>
          <Text id={backup} size="caption-l" color="secondary">
            <bdi>Backup policy: retain snapshots for 30 days.</bdi>
          </Text>
          <Text id={access} size="caption-l" color="secondary">
            <bdi>Access policy: only vault maintainers can open the archive.</bdi>
          </Text>
        </Stack>
        <Text ref={receipt} tabIndex={-1} size="caption-l" color="secondary" role="status">
          <bdi>{message}</bdi>
        </Text>
      </ExampleSurface>
    </div>
  );
}

export function OverflowExamples({ ctx }: PreviewProps): ReactElement {
  const [message, setMessage] = useState('');
  const [assigned, setAssigned] = useState(false);
  const receipt = useRef<HTMLParagraphElement>(null);
  return (
    <div style={{ inlineSize: 'min(100%, 480px)' }}>
      <ExampleSurface surface={ctx.surface} gap={16}>
        <List
          {...ctx.subject}
          size="m"
          markers={false}
          dividers
          reserveLeading
          aria-label="Long content and controls"
        >
          <ListItem>
            <ListItemContent
              as="button"
              onClick={() => setMessage('Two export destinations need updated retention rules.')}
            >
              <ListItemMedia>
                <Avatar size="s" fallback="ET" alt="" />
              </ListItemMedia>
              <ListItemTitle>
                {
                  'Review retention exceptions for regional and customer-managed export destinations'
                }
              </ListItemTitle>
              <ListItemDescription>
                {assigned
                  ? 'Platform operations is reviewing the retention exceptions.'
                  : 'Access was reviewed after the last rotation. Assign a reviewer before backups resume.'}
              </ListItemDescription>
            </ListItemContent>
            <ListItemActions>
              <Button
                variant="ghost"
                tone="neutral"
                disabled={assigned}
                onClick={() => {
                  receipt.current?.focus();
                  setAssigned(true);
                  setMessage('Platform operations assigned as reviewer.');
                }}
              >
                {assigned ? 'Reviewer assigned' : 'Assign reviewer'}
              </Button>
            </ListItemActions>
          </ListItem>
          <ListItem>
            <ListItemContent>
              <ListItemTitle>
                {'regional-customer-managed-exports.example/retention/immutable-archive/kafka'}
              </ListItemTitle>
              <ListItemDescription>
                {'Full identifier remains readable when space is limited.'}
              </ListItemDescription>
            </ListItemContent>
            <ListItemActions>Next check tomorrow at 02:00 UTC</ListItemActions>
          </ListItem>
        </List>
        <Text ref={receipt} tabIndex={-1} size="caption-l" color="secondary" role="status">
          <bdi>{message}</bdi>
        </Text>
      </ExampleSurface>
    </div>
  );
}
