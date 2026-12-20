import { useState } from 'react';
import {
  IconButton,
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@docouno/unica';
import { DotsThreeIcon } from '@phosphor-icons/react';
import type { ExampleGroup, ExampleItem, ExampleMove } from './use-example-moves.js';

export function MoveMenu({
  item,
  groups,
  move,
  ordered,
}: {
  item: ExampleItem;
  groups: readonly ExampleGroup[];
  move: ExampleMove;
  ordered?: readonly ExampleItem[] | undefined;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Menu size="s" open={open} onOpenChange={setOpen}>
      <MenuTrigger asChild>
        <IconButton
          data-move={item.id}
          style={{ color: 'var(--fg-muted)' }}
          aria-label={'Move ' + item.title}
          icon={DotsThreeIcon}
          variant="ghost"
          tone="neutral"
          size="s"
        />
      </MenuTrigger>
      <MenuContent align="end">
        {open && (
          <MenuGroup>
            <MenuLabel>Move to</MenuLabel>
            {groups.map((group) => {
              const intent = { cardId: item.id, columnId: group.id };
              if (group.dropDisabledReason) {
                return (
                  <MenuItem key={group.id} disabled description={group.dropDisabledReason}>
                    {group.title}
                  </MenuItem>
                );
              }
              const members = ordered?.filter((item) => item.group === group.id);
              const peers = members?.filter((peer) => peer.id !== item.id);
              if (peers?.length) {
                return (
                  <MenuSub key={group.id}>
                    <MenuSubTrigger>{group.title}</MenuSubTrigger>
                    <MenuSubContent>
                      {[...peers, null].map((next, index) => (
                        <MenuItem
                          key={next?.id ?? ''}
                          disabled={members?.[index]?.id === item.id}
                          onClick={() => move({ ...intent, beforeId: next?.id ?? null }, true)}
                        >
                          {!next
                            ? 'At the bottom'
                            : index === 0
                              ? 'At the top'
                              : 'Before ' + next.title}
                        </MenuItem>
                      ))}
                    </MenuSubContent>
                  </MenuSub>
                );
              }
              return (
                <MenuItem
                  key={group.id}
                  disabled={group.id === item.group}
                  onClick={() => move(ordered ? { ...intent, beforeId: null } : intent, true)}
                >
                  {group.title}
                </MenuItem>
              );
            })}
          </MenuGroup>
        )}
      </MenuContent>
    </Menu>
  );
}
