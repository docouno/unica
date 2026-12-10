import { AppShellRailItem } from '@docouno/unica';
import { HouseIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import type { ReactElement } from 'react';

export default function AppShellRailItemsFixture(): ReactElement {
  const [hidden, setHidden] = useState(true);
  return (
    <>
      <button onClick={() => setHidden(!hidden)}>Toggle destinations</button>
      {(['rail', 'navigation'] as const).map((mode) => (
        <nav key={mode} aria-label={mode}>
          <AppShellRailItem mode={mode} icon={HouseIcon} label="Home" hidden={hidden} />
          <AppShellRailItem asChild mode={mode} icon={HouseIcon} label="Files" hidden={hidden}>
            <a href="#files" />
          </AppShellRailItem>
          <AppShellRailItem mode={mode} icon={HouseIcon} label="Archive" disabled hidden={hidden} />
          <AppShellRailItem
            asChild
            mode={mode}
            icon={HouseIcon}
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
