import { createRef } from 'react';
import { NavTile, NavTileGroup } from '../src/index.js';
import type { NavTileGroupProps, NavTileProps } from '../src/server.js';

const tile = { title: 'Reports', leading: <svg /> };
const link: NavTileProps = { ...tile, ref: createRef<HTMLAnchorElement>(), href: '/reports' };
const group: NavTileGroupProps = { label: 'Directory', children: <NavTile {...link} /> };
<NavTileGroup {...group} ref={createRef<HTMLElement>()} />;
<NavTileGroup aria-labelledby="heading">
  <NavTile {...tile} asChild aria-current="page" detail={0}>
    <a href="/reports" />
  </NavTile>
</NavTileGroup>;

// @ts-expect-error Navigation requires a landmark name.
<NavTileGroup>
  <NavTile {...link} />
</NavTileGroup>;
// @ts-expect-error A native destination must have an address.
<NavTile {...tile} />;
// @ts-expect-error The adapter owns the address.
<NavTile {...tile} href="/reports" asChild>
  <a href="/other" />
</NavTile>;
// @ts-expect-error The slotted branch needs an element.
<NavTile {...tile} asChild />;
// @ts-expect-error The ref points to the link, never its list item.
<NavTile {...link} ref={createRef<HTMLLIElement>()} />;
// @ts-expect-error An icon is required.
<NavTile title="Reports" href="/reports" />;
// @ts-expect-error The visible title supplies the link name.
<NavTile {...link} aria-label="Dashboard" />;
// @ts-expect-error Only the current page marker is supported.
<NavTile {...link} aria-current="step" />;

<NavTileGroup label="Reports" compact="leading">
  <NavTile {...link} />
</NavTileGroup>;
// @ts-expect-error Compact rows select the supporting slot.
<NavTileGroup label="Reports" compact="small">
  <NavTile {...link} />
</NavTileGroup>;
