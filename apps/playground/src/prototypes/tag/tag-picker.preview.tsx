import {
  Button,
  IconButton,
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

const defaultLabels = {
  add: 'Add tag',
  title: 'Assign tags',
  close: 'Close tag picker',
  search: 'Search tags',
  list: 'Available tags',
  noMatch: 'No matching tags',
  empty: 'All tags are assigned',
  create: (tag: string) => `Create “${tag}”`,
};

interface PickerProps {
  labels?: typeof defaultLabels;
  cleanQuery?: (query: string) => string;
  catalog: readonly TagOption[];
  assigned: readonly string[];
  addRef: Ref<HTMLButtonElement>;
  onAssign: (option: TagOption) => boolean;
  canCreate: boolean;
}

export function TagPickerPreview({
  catalog,
  assigned,
  addRef,
  onAssign,
  canCreate,
  labels = defaultLabels,
  cleanQuery,
}: PickerProps) {
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const candidate = (cleanQuery ? cleanQuery(query) : query).trim();
  const term = candidate.toLocaleLowerCase();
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
        <IconButton
          size="s"
          tone="neutral"
          variant="ghost"
          aria-label={labels.add}
          title={labels.add}
          icon={PlusIcon}
          onKeyDown={blockRepeatedActivation}
        />
      </PopoverTrigger>
      <PopoverContent size="s" width="s" side="bottom" align="end">
        <PopoverHeader>
          <PopoverTitle>{labels.title}</PopoverTitle>
          <PopoverClose aria-label={labels.close} />
        </PopoverHeader>
        <PopoverBody>
          <Stack gap={8}>
            <Input
              ref={search}
              size="s"
              type="search"
              aria-label={labels.search}
              placeholder={labels.search}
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
              aria-label={labels.list}
              size="s"
              options={options}
              emptyState={term ? labels.noMatch : labels.empty}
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
                  if (assign({ value: `custom-${term}`, label: candidate })) {
                    search.current?.focus();
                  }
                }}
              >
                {labels.create(candidate)}
              </Button>
            )}
          </Stack>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  );
}
