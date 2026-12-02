import { AppShellLeftRail, Avatar, Button, IconButton, Indicator, Tooltip } from '@docouno/unica';
import {
  BellIcon,
  BookOpenIcon,
  GearIcon,
  NotebookIcon,
  UserCircleIcon,
} from '@phosphor-icons/react/ssr';
import { useState } from 'react';

const destinations = [
  { label: 'Library', icon: BookOpenIcon, group: 'main' },
  { label: 'Inbox', icon: BellIcon, count: 3, group: 'main' },
  { label: 'Notebooks', icon: NotebookIcon, group: 'main' },
  { label: 'Preferences', icon: GearIcon, group: 'utility' },
  { label: 'Profile', icon: UserCircleIcon, group: 'utility' },
];

export function useResearchNavigation({ brand = false, railProps = {} } = {}) {
  const [section, setSection] = useState('Library');
  const [title, setTitle] = useState('Interview synthesis');
  const [revision, setRevision] = useState(0);

  function openDocument(name = 'Interview synthesis', destination = 'Library') {
    setSection(destination);
    setTitle(name);
    setRevision((n) => n + 1);
  }

  function links(presentation = 'rail', group = 'main') {
    return destinations
      .filter((item) => item.group === group)
      .map(({ label, icon, count }) => {
        const current = section === label;
        const name = count ? `${label}, ${count} unread` : label;
        const variant = current ? 'secondary' : 'ghost';
        const choose = () => openDocument(label, label);
        if (presentation === 'navigation') {
          return (
            <Button
              key={label}
              iconLeft={icon}
              variant={variant}
              tone="neutral"
              aria-current={current ? 'page' : undefined}
              onClick={choose}
            >
              {name}
            </Button>
          );
        }
        const action = (
          <Tooltip key={label} label={label} side="end">
            <IconButton
              icon={icon}
              size="m"
              variant={variant}
              tone="neutral"
              aria-label={name}
              aria-current={current ? 'page' : undefined}
              onClick={choose}
            />
          </Tooltip>
        );
        return count ? (
          <Indicator key={label} count={count} size="s">
            {action}
          </Indicator>
        ) : (
          action
        );
      });
  }

  const badge = <Avatar alt="Studio workspace" fallback="ST" size="s" />;
  const rail = (
    <AppShellLeftRail
      {...railProps}
      brand={brand && badge}
      aria-label="Workspace sections"
      footer={(presentation) => links(presentation, 'utility')}
    >
      {(presentation) => links(presentation)}
    </AppShellLeftRail>
  );
  return { badge, rail, section, title, revision, openDocument };
}
