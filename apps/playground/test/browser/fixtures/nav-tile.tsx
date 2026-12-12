import { Icon, NavTile, NavTileGroup } from '@docouno/unica';
import { BellIcon, BooksIcon } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import type { ComponentPropsWithRef } from 'react';

function Destination({ to, ...props }: ComponentPropsWithRef<'a'> & { to: string }) {
  return <a {...props} href={to} />;
}

function EmptyDetail() {
  return null;
}

export default function Destinations() {
  const [messages, setMessages] = useState(false);
  const [visits, setVisits] = useState(0);
  return (
    <>
      <NavTileGroup label="Workspace" style={{ inlineSize: 424 }}>
        <NavTile
          href="#library"
          title="Library and documentation"
          detail={<EmptyDetail />}
          aria-current={messages ? undefined : 'page'}
          leading={<Icon usage="slot" size="l" icon={BooksIcon} />}
        />
        <NavTile
          asChild
          title="Notifications"
          detail="0 unread alerts"
          aria-current={messages ? 'page' : undefined}
          leading={<Icon usage="slot" size="l" icon={BellIcon} />}
          onClick={() => setVisits((count) => count + 1)}
        >
          <Destination to="#alerts" />
        </NavTile>
      </NavTileGroup>
      <button onClick={() => setMessages(true)}>Change route</button>
      <output>{visits}</output>
    </>
  );
}
