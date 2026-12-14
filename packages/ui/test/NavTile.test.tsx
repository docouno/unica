import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { NavTile, NavTileGroup } from '../src/index.js';

afterEach(cleanup);

const tile = { title: 'Alerts', leading: <svg role="img" aria-label="Bell" /> };

function Destination({ to, ...props }: ComponentPropsWithRef<'a'> & { to: string }) {
  return <a {...props} href={to} />;
}

it('renders a named list of native links with distinct names and descriptions on the server', () => {
  const root = document.createElement('div');
  root.innerHTML = renderToString(
    <NavTileGroup label="Workspace">
      <NavTile {...tile} href="/alerts" detail="0 unread alerts" aria-current="page" />
      <NavTile {...tile} href="/history" title="History" detail={false} />
    </NavTileGroup>,
  );
  document.body.append(root);
  try {
    const group = within(root).getByRole('navigation', { name: 'Workspace' });
    const list = within(group).getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).queryByRole('img')).toBeNull();
    const alerts = within(list).getByRole('link', {
      name: 'Alerts',
      description: '0 unread alerts',
    });
    expect(alerts.getAttribute('aria-current')).toBe('page');
    expect(alerts.getAttribute('href')).toBe('/alerts');
    const history = within(list).getByRole('link', { name: 'History' });
    expect(history.hasAttribute('aria-describedby')).toBe(false);
    expect(history.hasAttribute('aria-current')).toBe(false);
  } finally {
    root.remove();
  }
});

it('merges adapter refs and descriptions and lets the child cancel a single activation', () => {
  const groupRef = createRef<HTMLElement>();
  const ref = createRef<HTMLAnchorElement>();
  const inner = createRef<HTMLAnchorElement>();
  const activate = vi.fn();
  const cancel = vi.fn((event: React.MouseEvent) => event.preventDefault());
  const { unmount } = render(
    <>
      <span id="scope">Workspace</span>
      <span id="hint">Private</span>
      <NavTileGroup ref={groupRef} aria-labelledby="scope">
        <NavTile
          {...tile}
          asChild
          ref={ref}
          className="outer"
          onClick={activate}
          detail={0}
          aria-describedby="hint scope"
          aria-current="page"
        >
          <Destination
            to="/alerts"
            className="inner"
            ref={inner}
            target="_blank"
            rel="opener help"
            aria-labelledby="scope"
            aria-describedby="hint"
            onClick={cancel}
          />
        </NavTile>
      </NavTileGroup>
    </>,
  );
  expect(groupRef.current).toBe(screen.getByRole('navigation', { name: 'Workspace' }));
  const link = screen.getByRole('link', { name: 'Alerts', description: 'Private Workspace 0' });
  expect(ref.current).toBe(link);
  expect(inner.current).toBe(link);
  expect(link.classList.contains('outer')).toBe(true);
  expect(link.classList.contains('inner')).toBe(true);
  expect(link.getAttribute('href')).toBe('/alerts');
  expect(link.getAttribute('rel')).toBe('help noopener noreferrer');
  expect(fireEvent.click(link)).toBe(false);
  expect(cancel).toHaveBeenCalledOnce();
  expect(activate).not.toHaveBeenCalled();
  unmount();
  expect(ref.current).toBeNull();
  expect(inner.current).toBeNull();
});

it('rejects native slotted hosts without an anchor destination', () => {
  for (const child of [<button key="button" />, <a key="anchor" />]) {
    expect(() =>
      renderToString(
        <NavTile {...tile} asChild>
          {child}
        </NavTile>,
      ),
    ).toThrow(/NavTile asChild/);
  }
});
