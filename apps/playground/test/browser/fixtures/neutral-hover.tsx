import type { ReactElement } from 'react';
import {
  Button,
  DatePicker,
  Input,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  NumberInput,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Select,
  Stack,
  TagGroup,
  TagsInput,
  Textarea,
} from '@docouno/unica';

export default function NeutralHoverFixture(): ReactElement {
  return (
    <Stack gap={8} style={{ maxInlineSize: 280 }}>
      <Button variant="ghost" tone="neutral">
        Edit
      </Button>
      <Input variant="ghost" aria-label="Name" placeholder="Name" />
      <Input variant="ghost" aria-label="Locked" placeholder="Locked" readOnly />
      <NumberInput variant="ghost" aria-label="Pages" placeholder="Pages" />
      <Select
        variant="ghost"
        aria-label="Edition"
        placeholder="Edition"
        options={[{ value: '1', label: 'First', description: 'First printing' }]}
      />
      <TagsInput variant="ghost" aria-label="Topics" placeholder="Topics" />
      <Textarea variant="ghost" aria-label="Summary" placeholder="Summary" />
      <Popover>
        <PopoverTrigger>Details</PopoverTrigger>
        <PopoverContent aria-label="Details">
          <PopoverBody>
            <Button>Back</Button>
            <Input variant="ghost" aria-label="Location" placeholder="Location" suffix="kg" />
            <NumberInput variant="ghost" aria-label="Length" suffix="cm" />
            <Select
              aria-label="Languages"
              multiple
              variant="ghost"
              style={{ width: 148 }}
              options={[
                { value: 'a', label: 'Portuguese' },
                { value: 'b', label: 'Dutch' },
                { value: 'c', label: 'English' },
              ]}
              defaultValue={['a', 'b', 'c']}
            />
            <DatePicker aria-label="Release" variant="ghost" />
            <TagGroup
              aria-label="Labels"
              onRemove={() => {}}
              maxVisible={1}
              items={[
                { id: 'one', label: 'Recent', removeLabel: 'Remove Recent' },
                { id: 'two', label: 'Archive', removeLabel: 'Remove Archive' },
              ]}
            />
          </PopoverBody>
        </PopoverContent>
      </Popover>
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem description="Includes the current revision">Open</MenuItem>
        </MenuContent>
      </Menu>
    </Stack>
  );
}
