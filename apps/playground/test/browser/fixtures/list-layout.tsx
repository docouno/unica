import { DatabaseIcon } from '@phosphor-icons/react';
import {
  Button,
  Card,
  Icon,
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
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
