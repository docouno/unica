export const groupLabel = 'Workspace destinations';
export const libraryHref = '?item=03-document-collection';
export const libraryTitle = 'Library';

export interface Destinations {
  readonly label?: string;
  readonly compact?: 'none' | 'leading' | 'detail';
  readonly title?: string;
  readonly leading?: 'BooksIcon' | 'FileTextIcon';
  readonly href?: string;
  readonly asChild?: boolean;
  readonly detail?: 'none' | 'descriptions';
  readonly current?: unknown;
}

export function destinations({
  title,
  leading = 'BooksIcon',
  href = libraryHref,
  asChild = false,
  detail = 'descriptions',
}: Destinations) {
  return [
    {
      id: 'library',
      title: title?.trim() || libraryTitle,
      leading,
      href,
      asChild,
      detail: detail === 'descriptions' ? 'Published documents and runbooks' : undefined,
    },
    {
      id: 'notifications',
      title: 'Notifications',
      leading: 'BellIcon',
      href: '?item=09-user-preferences',
      asChild: true,
      detail: detail === 'descriptions' ? '0 unread notifications' : undefined,
    },
    {
      id: 'access',
      title: 'Access',
      leading: 'ShieldCheckIcon',
      href: '?item=07-invite-access-modal',
      asChild: false,
      detail: undefined,
    },
  ] as const;
}

export function destinationCode(values: Destinations) {
  const tiles = destinations(values).map(({ id, title, leading, detail, href, asChild }) => {
    const props = `title={${JSON.stringify(title)}} leading={<Icon icon={${leading}} usage="slot" size="l" />}
      ${detail ? `detail={${JSON.stringify(detail)}}` : ''}
      ${values.current === id ? 'aria-current="page"' : ''}`;
    return asChild
      ? `<NavTile asChild ${props}><a href="${href}" /></NavTile>`
      : `<NavTile href="${href}" ${props} />`;
  });
  const compact = values.compact && values.compact !== 'none' ? ` compact="${values.compact}"` : '';
  return `<NavTileGroup${compact} label={${JSON.stringify(values.label?.trim() || groupLabel)}}>
    ${tiles.join('\n')}
  </NavTileGroup>`;
}
