import { AppShellRailItem, Icon } from '@docouno/unica';
import { HouseIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import type { ReactElement } from 'react';

export default function AppShellRailItemsFixture(): ReactElement {
  const [hidden, setHidden] = useState(true);
  const leading = <Icon icon={HouseIcon} usage="slot" size="m" />;
  return (
    <>
      <button onClick={() => setHidden(!hidden)}>Toggle destinations</button>
      {(['rail', 'navigation'] as const).map((mode) => (
        <nav key={mode} aria-label={mode}>
          <AppShellRailItem mode={mode} leading={leading} label="Home" hidden={hidden} />
          <AppShellRailItem asChild mode={mode} leading={leading} label="Files" hidden={hidden}>
            <a href="#files" />
          </AppShellRailItem>
          <AppShellRailItem
            mode={mode}
            leading={leading}
            label="Archive"
            disabled
            hidden={hidden}
          />
          <AppShellRailItem
            asChild
            mode={mode}
            leading={leading}
            label="Trash"
            disabled
            hidden={hidden}
          >
            <a href="#trash" />
          </AppShellRailItem>
        </nav>
      ))}
      <button>After destinations</button>
    </>
  );
}
