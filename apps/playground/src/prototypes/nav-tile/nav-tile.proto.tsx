import { Text } from '@docouno/unica';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import './nav-tile.css';

interface NavTileGroupProps extends ComponentPropsWithRef<'nav'> {
  readonly label: string;
}

export function NavTileGroup({ label, children, className = '', ...props }: NavTileGroupProps) {
  return (
    <nav aria-label={label} {...props} className={`nav-tile-proto-nav ${className}`.trim()}>
      <ul role="list" className="nav-tile-proto-list">
        {children}
      </ul>
    </nav>
  );
}

interface NavTileProps extends Omit<ComponentPropsWithRef<'a'>, 'title' | 'children' | 'href'> {
  readonly title: string;
  readonly href: string;
  readonly renderLink?: ((props: ComponentPropsWithRef<'a'>) => ReactElement) | undefined;
  readonly leading: ReactNode;
  readonly detail?: ReactNode;
}

export function NavTile({
  title,
  leading,
  detail,
  renderLink,
  className = '',
  ...props
}: NavTileProps) {
  const labelId = useId();
  const detailId = useId();
  const hasDetail = detail !== null && detail !== undefined && typeof detail !== 'boolean';
  const anchor = {
    ...props,
    'aria-labelledby': labelId,
    'aria-describedby': hasDetail ? detailId : undefined,
    className: `nav-tile-proto ${className}`.trim(),
    children: (
      <>
        <span className="nav-tile-proto-leading" aria-hidden="true">
          {leading}
        </span>
        <span className="nav-tile-proto-copy">
          <Text id={labelId} as="span" size="body-s" weight="semibold">
            {title}
          </Text>
          {hasDetail && (
            <Text id={detailId} as="span" size="caption-l" color="secondary">
              {detail}
            </Text>
          )}
        </span>
      </>
    ),
  };
  return <li>{renderLink ? renderLink(anchor) : <a {...anchor} />}</li>;
}
