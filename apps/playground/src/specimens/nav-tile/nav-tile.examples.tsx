import { Icon, NavTile, NavTileGroup, Text, Title } from '@docouno/unica';
import { BellIcon, BooksIcon, FileTextIcon, ShieldCheckIcon } from '@phosphor-icons/react/ssr';
import type { ComponentPropsWithRef } from 'react';
import type { PreviewContext } from '../../workbench/types.js';
import { ExampleSurface } from '../shared/example-surface.js';
import { destinations, groupLabel } from './destinations.js';
import type { Destinations } from './destinations.js';

const icons = { BooksIcon, FileTextIcon, BellIcon, ShieldCheckIcon };

function WorkspaceDestination(props: ComponentPropsWithRef<'a'>) {
  return <a {...props} />;
}

export function DestinationTiles({
  ctx,
  ...values
}: Destinations & { readonly ctx: PreviewContext }) {
  return (
    <ExampleSurface surface={ctx.surface} sizing="border-box">
      <NavTileGroup
        {...ctx.subject}
        compact={values.compact === 'none' ? undefined : values.compact}
        label={values.label?.trim() || groupLabel}
      >
        {destinations(values).map(({ id, title, leading, detail, href, asChild }) => {
          const content = {
            title,
            leading: <Icon icon={icons[leading]} usage="slot" size="l" />,
            detail,
            'aria-current': values.current === id ? ('page' as const) : undefined,
          };
          return asChild ? (
            <NavTile key={id} {...content} asChild>
              <WorkspaceDestination href={href} />
            </NavTile>
          ) : (
            <NavTile key={id} {...content} href={href} />
          );
        })}
      </NavTileGroup>
    </ExampleSurface>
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
