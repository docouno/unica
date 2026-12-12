import { panelWidth } from '../filter-section/filter-sidebar-controls.js';
import { TagPickerStudy, TagPickerDrawer } from './tag-picker-study.js';

const controls = {
  width: panelWidth,
  create: { kind: 'boolean', label: 'Allow creating tags', default: false },
  rejectTags: { kind: 'boolean', label: 'Decline tag assignments', default: false },
  rejectRemoval: { kind: 'boolean', label: 'Decline tag removal', default: false },
} as const;

export const tagPickerDrawerCase = {
  id: 'picker-in-drawer',
  title: 'Tag picker in a drawer',
  kind: 'behavior',
  mode: 'live',
  reset: true,
  controls,
  caption:
    'Open Tags, then Add tag. Escape first closes the picker and returns focus to Add tag. Another Escape closes the drawer.',
  render: TagPickerDrawer,
} as const;

export const tagPickerComposition = {
  id: 'tag-picker',
  title: 'Open, remove and assign tags',
  mode: 'live',
  reset: true,
  controls,
  caption:
    'Each tag has a link and a separate remove button. Use Add tag to search and assign remaining options. Try a declined assignment or a query with no results.',
  render: TagPickerStudy,
  code: `import { useState } from 'react';
import { PlusIcon } from '@phosphor-icons/react/ssr';
import { IconButton, Input, Listbox, Popover, PopoverBody, PopoverClose,
  PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger, Stack } from '@docouno/unica';
import '@docouno/unica/styles.css';

const tags = [
  { value: 'source', label: 'Primary source' },
  { value: 'peer', label: 'Peer reviewed' },
];

export function AssignTags() {
  const [assigned, setAssigned] = useState([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const options = tags.filter(({ value, label }) => !assigned.includes(value)
    && label.toLowerCase().includes(query.trim().toLowerCase()));

  function assign(value) {
    const tag = options.find((option) => option.value === value);
    if (!tag) return;
    setAssigned((current) => [...current, value]);
    setQuery('');
    setMessage('Assigned ' + tag.label + '.');
  }

  return (
    <>
      <Popover onOpenChange={() => setQuery('')}>
        <PopoverTrigger asChild><IconButton size="s" tone="neutral" variant="ghost" aria-label="Add tag" title="Add tag" icon={PlusIcon} /></PopoverTrigger>
        <PopoverContent size="s" width="s" align="end">
          <PopoverHeader>
            <PopoverTitle>Assign tags</PopoverTitle>
            <PopoverClose aria-label="Close tag picker" />
          </PopoverHeader>
          <PopoverBody>
            <Stack gap={8}>
              <Input size="s" type="search" aria-label="Search tags" value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
                }} />
              <Listbox size="s" aria-label="Available tags" value={null} options={options}
                emptyState={query ? 'No matching tags' : 'All tags are assigned'}
                messages={{ selectionAnnouncement: () => '' }}
                onKeyDown={(event) => {
                  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
                }}
                onValueChange={assign} />
            </Stack>
          </PopoverBody>
        </PopoverContent>
      </Popover>
      <span role="status">{message}</span>
    </>
  );
}`,
} as const;
