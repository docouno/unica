import { DatabaseIcon } from '@phosphor-icons/react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Icon,
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemMeta,
  ListItemTitle,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@docouno/unica';

const longName = 'regional-customer-managed-exports.example/retention/immutable-archive/kafka';

function Rows() {
  return (
    <List size="s" markers={false} reserveLeading dividers aria-label="Archives">
      <ListItem>
        <ListItemContent as="a" href="#elsewhere" aria-current="page">
          <ListItemMedia>
            <Icon icon={DatabaseIcon} usage="slot" />
          </ListItemMedia>
          <ListItemTitle>{longName}</ListItemTitle>
          <ListItemDescription>
            Reviewed yesterday. Requires an operations reviewer.
          </ListItemDescription>
        </ListItemContent>
        <ListItemActions>
          <Button size="s" tone="neutral">
            Assign operations reviewer
          </Button>
        </ListItemActions>
      </ListItem>
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Static archive</ListItemTitle>
          <ListItemDescription>Expires in two days</ListItemDescription>
        </ListItemContent>
      </ListItem>
      <ListItem>
        <ListItemContent as="a" href="#elsewhere" disabled>
          <ListItemTitle>Archived export</ListItemTitle>
          <ListItemDescription>Only Vault owners can open this archive.</ListItemDescription>
        </ListItemContent>
      </ListItem>
    </List>
  );
}

export default function ListLayoutFixture() {
  return (
    <div style={{ padding: 16, minInlineSize: 0 }}>
      <Card data-testid="base" style={{ inlineSize: 'min(100%, 520px)' }}>
        <Rows />
      </Card>
      <Card
        data-testid="meta-card"
        style={{ inlineSize: 'min(100%, 520px)', marginBlockStart: 16 }}
      >
        <CardBody>
          <List size="m" markers={false} dividers aria-label="Recent records">
            <ListItem data-testid="meta-row-1">
              <ListItemContent as="a" href="#elsewhere">
                <ListItemTitle>Architecture notes</ListItemTitle>
                <ListItemDescription>Updated by Maya</ListItemDescription>
                <ListItemMeta>2h ago</ListItemMeta>
              </ListItemContent>
            </ListItem>
            <ListItem data-testid="meta-row-2">
              <ListItemContent as="a" href="#elsewhere">
                <ListItemTitle>Release checklist</ListItemTitle>
                <ListItemMeta>
                  <Badge size="s" status="success">
                    Published
                  </Badge>
                  <span>14 revisions</span>
                </ListItemMeta>
              </ListItemContent>
            </ListItem>
            <ListItem data-testid="meta-row-3">
              <ListItemContent as="a" href="#elsewhere">
                <ListItemTitle>Sync runbook</ListItemTitle>
              </ListItemContent>
            </ListItem>
          </List>
        </CardBody>
      </Card>
      <Popover>
        <PopoverTrigger>Show archive overlay</PopoverTrigger>
        <PopoverContent
          aria-label="Archive overlay"
          style={{ inlineSize: 'min(520px, calc(100vw - 32px))' }}
        >
          <PopoverTitle>Archive overlay</PopoverTitle>
          <Rows />
        </PopoverContent>
      </Popover>
      <div id="elsewhere">End</div>
    </div>
  );
}
