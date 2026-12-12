import { Stack, Tag, Text } from '@docouno/unica';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { LinkedTagPreview } from '../../prototypes/tag/tag.proto.js';
import { TagPickerPreview } from '../../prototypes/tag/tag-picker.preview.js';
import type { TagOption } from '../../prototypes/tag/tag-picker.preview.js';

const initialCatalog = [
  { value: 'public', label: 'International research publication guidelines' },
  { value: 'internal', label: 'International research publication restrictions' },
  { value: 'source', label: 'Primary source' },
  { value: 'peer', label: 'Peer reviewed' },
  { value: 'archive', label: 'Archive' },
  { value: 'audio', label: 'Audio' },
];

export function AssignedTags({
  long = true,
  canCreate = false,
  rejectAssignment = false,
  rejectRemoval = false,
}: {
  long?: boolean;
  canCreate?: boolean;
  rejectAssignment?: boolean;
  rejectRemoval?: boolean;
}) {
  const id = useId();
  const add = useRef<HTMLButtonElement>(null);
  const removals = useRef(new Map<string, HTMLButtonElement>());
  const pending = useRef<{ removed: HTMLButtonElement; next: string | undefined } | null>(null);
  const [catalog, setCatalog] = useState(initialCatalog);
  const [assigned, setAssigned] = useState(long ? ['public', 'internal'] : ['archive', 'audio']);
  const [announcement, setAnnouncement] = useState('');

  useLayoutEffect(() => {
    const transfer = pending.current;
    pending.current = null;
    if (!transfer || transfer.removed.isConnected) {
      return;
    }
    if (transfer.removed.ownerDocument.activeElement !== transfer.removed.ownerDocument.body) {
      return;
    }
    const target = transfer.next ? removals.current.get(transfer.next) : undefined;
    (target ?? add.current)?.focus();
  }, [assigned]);

  function remove(option: TagOption) {
    if (rejectRemoval) {
      return;
    }
    const index = assigned.indexOf(option.value);
    const button = removals.current.get(option.value);
    if (button && button.ownerDocument.activeElement === button) {
      pending.current = { removed: button, next: assigned[index + 1] ?? assigned[index - 1] };
    }
    setAssigned((items) => items.filter((value) => value !== option.value));
    setAnnouncement(`Removed ${option.label}.`);
  }

  function assign(option: TagOption) {
    if (rejectAssignment) {
      return false;
    }
    if (!catalog.some((item) => item.value === option.value)) {
      setCatalog((items) => [...items, option]);
    }
    setAssigned((items) => [...items, option.value]);
    setAnnouncement(`Assigned ${option.label}.`);
    return true;
  }

  return (
    <Stack gap={4}>
      <div className="assigned-tags-preview-heading">
        <Text as="p" color="muted" size="caption-l" id={`${id}-heading`}>
          Tags
        </Text>
        <TagPickerPreview
          addRef={add}
          catalog={catalog}
          assigned={assigned}
          onAssign={assign}
          canCreate={canCreate}
        />
      </div>
      {assigned.length > 0 && (
        <ul className="assigned-tags-preview" role="list" aria-labelledby={`${id}-heading`}>
          {assigned.map((value) => {
            const option = catalog.find((item) => item.value === value);
            if (!option) {
              return null;
            }
            const href = `#${id}-${value}`;
            return (
              <li key={value}>
                <LinkedTagPreview
                  label={option.label}
                  href={href}
                  anchor={
                    value === 'internal' ? (
                      <a href={href}>
                        <bdi>{option.label}</bdi>
                      </a>
                    ) : undefined
                  }
                  removeRef={(button) => {
                    if (button) {
                      removals.current.set(value, button);
                    } else {
                      removals.current.delete(value);
                    }
                  }}
                  onRemove={() => remove(option)}
                />
              </li>
            );
          })}
        </ul>
      )}
      <span className="unica-visually-hidden" role="status">
        {announcement}
      </span>
      {catalog.map((option) => (
        <section
          className="tag-preview-destination"
          tabIndex={-1}
          key={option.value}
          id={`${id}-${option.value}`}
          aria-label={option.label}
        >
          <Text as="p" size="body-s" weight="semibold">
            {option.label}
          </Text>
          <Text as="p" size="body-xs" color="secondary">
            Tag details
          </Text>
        </section>
      ))}
    </Stack>
  );
}

export function TagActions() {
  const id = useId();
  const [assigned, setAssigned] = useState(true);
  return (
    <Stack gap={8}>
      <div>
        <LinkedTagPreview label="Linked references" href={`#${id}`} />
      </div>
      <div>
        <LinkedTagPreview
          label="Read-only assignment"
          href={`#${id}`}
          onRemove={() => {}}
          removalDisabled
        />
      </div>
      {assigned && (
        <div>
          <Tag size="s" removeLabel="Remove Draft" onRemove={() => setAssigned(false)}>
            Draft
          </Tag>
        </div>
      )}
      <Text
        as="p"
        size="body-xs"
        color="secondary"
        className="tag-preview-destination"
        id={id}
        tabIndex={-1}
      >
        Linked reference details
      </Text>
    </Stack>
  );
}
