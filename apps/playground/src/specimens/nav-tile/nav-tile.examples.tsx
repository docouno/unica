import { Icon, Text, Title } from '@docouno/unica';
import { BellIcon, BooksIcon, ShieldCheckIcon } from '@phosphor-icons/react/ssr';
import type { ComponentPropsWithRef } from 'react';
import { NavTile, NavTileGroup } from '../../prototypes/nav-tile/nav-tile.proto.js';
import type { PreviewContext } from '../../workbench/types.js';

const links = [
  { id: 'library', title: 'Library', scene: '03-document-collection', icon: BooksIcon },
  { id: 'notifications', title: 'Notifications', scene: '09-user-preferences', icon: BellIcon },
  { id: 'access', title: 'Access', scene: '07-invite-access-modal', icon: ShieldCheckIcon },
] as const;

function WorkspaceDestination(props: ComponentPropsWithRef<'a'>) {
  return <a {...props} />;
}

function renderWorkspaceDestination(props: ComponentPropsWithRef<'a'>) {
  return <WorkspaceDestination {...props} />;
}

export function DestinationTiles({
  ctx,
  current,
  long = false,
  details = true,
}: {
  readonly ctx?: PreviewContext;
  readonly current?: unknown;
  readonly long?: boolean;
  readonly details?: boolean;
}) {
  return (
    <NavTileGroup {...ctx?.subject} label="Workspace destinations">
      {links.map(({ id, title, scene, icon }) => (
        <NavTile
          key={id}
          href={`?item=${scene}`}
          renderLink={id === 'notifications' ? renderWorkspaceDestination : undefined}
          aria-current={current === id ? 'page' : undefined}
          leading={<Icon icon={icon} usage="slot" size="l" />}
          title={long && id === 'library' ? 'Library and engineering documentation' : title}
          detail={
            details
              ? {
                  library: 'Published documents and runbooks',
                  notifications: '0 unread notifications',
                  access: undefined,
                }[id]
              : undefined
          }
        />
      ))}
    </NavTileGroup>
  );
}

export function TileLanding({ ctx }: { readonly ctx: PreviewContext }) {
  return (
    <div className="section-layout-study-stage">
      <div>
        <Title as="h2" size="heading-m">
          Workspace directory
        </Title>
        <Text size="body-s" color="secondary">
          Choose a destination to continue.
        </Text>
      </div>
      <DestinationTiles ctx={ctx} />
    </div>
  );
}
