import {
  Button,
  Input,
  Listbox,
  Popover,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Stack,
} from '@docouno/unica';
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react/ssr';
import { useRef, useState } from 'react';
import type { Ref } from 'react';
import { blockRepeatedActivation } from './repeat-activation.js';

export interface TagOption {
  value: string;
  label: string;
}

interface PickerProps {
  catalog: readonly TagOption[];
  assigned: readonly string[];
  addRef: Ref<HTMLButtonElement>;
  onAssign: (option: TagOption) => boolean;
  canCreate: boolean;
}

export function TagPickerPreview({ catalog, assigned, addRef, onAssign, canCreate }: PickerProps) {
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const term = query.trim().toLocaleLowerCase();
  const options = catalog.filter(
    (option) => !assigned.includes(option.value) && option.label.toLocaleLowerCase().includes(term),
  );
  const offerCreate =
    canCreate &&
    term.length > 0 &&
    !catalog.some((option) => option.label.toLocaleLowerCase() === term);

  function assign(option: TagOption) {
    if (!onAssign(option)) {
      return false;
    }
    setQuery('');
    return true;
  }

  return (
    <Popover onOpenChange={() => setQuery('')}>
      <PopoverTrigger asChild ref={addRef}>
        <Button
          size="s"
          tone="neutral"
          variant="secondary"
          iconLeft={PlusIcon}
          onKeyDown={blockRepeatedActivation}
        >
          Add tag
        </Button>
      </PopoverTrigger>
      <PopoverContent size="s" side="bottom" align="start">
        <PopoverHeader>
          <PopoverTitle>Assign tags</PopoverTitle>
          <PopoverClose aria-label="Close tag picker" />
        </PopoverHeader>
        <PopoverBody>
          <Stack gap={8}>
            <Input
              ref={search}
              size="s"
              type="search"
              aria-label="Search tags"
              placeholder="Search tags"
              iconLeft={MagnifyingGlassIcon}
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                }
              }}
            />
            <Listbox
              className="tag-picker-preview-results"
              aria-label="Available tags"
              size="s"
              options={options}
              emptyState={term ? 'No matching tags' : 'All tags are assigned'}
              value={null}
              messages={{ selectionAnnouncement: () => '' }}
              onKeyDown={blockRepeatedActivation}
              onValueChange={(id) => {
                const option = options.find((item) => item.value === id);
                if (option) {
                  assign(option);
                }
              }}
            />
            {offerCreate && (
              <Button
                size="s"
                variant="ghost"
                tone="neutral"
                onKeyDown={blockRepeatedActivation}
                onClick={() => {
                  if (assign({ value: `custom-${term}`, label: query.trim() })) {
                    search.current?.focus();
                  }
                }}
              >
                Create “{query.trim()}”
              </Button>
            )}
          </Stack>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  );
}
