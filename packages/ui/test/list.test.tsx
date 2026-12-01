import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, Fragment } from 'react';
import type { ComponentPropsWithRef, ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import {
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemTitle,
} from '../src/index.js';

afterEach(cleanup);

it('keeps native list hosts, ordinal attributes, text flow, and refs', () => {
  const ul = createRef<HTMLUListElement>();
  const ol = createRef<HTMLOListElement>();
  const item = createRef<HTMLLIElement>();
  const strayType = { type: 'I' as never };
  render(
    <List {...strayType} as="ol" start={12} reversed ref={ol}>
      <ListItem ref={item} value={18}>
        <p>Runbook checks</p>
        <List markers={false} ref={ul}>
          <ListItem>
            <code>EXPORT_TOKEN</code>
          </ListItem>
        </List>
      </ListItem>
      <ListItem hidden>Hidden secret</ListItem>
    </List>,
  );
  expect(ol.current?.outerHTML).toContain('start="12" reversed=""');
  expect(ol.current?.hasAttribute('type')).toBe(false);
  expect(item.current?.value).toBe(18);
  expect(item.current?.contains(ul.current)).toBe(true);
  expect(ul.current?.getAttribute('role')).toBe('list');
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(screen.getByText('EXPORT_TOKEN').tagName).toBe('CODE');
});

it('precomputes hydrated names and descriptions and keeps focus when a part is removed', async () => {
  const anchor = createRef<HTMLAnchorElement>();
  const trailing = createRef<HTMLDivElement>();
  const view = (show: boolean) => (
    <List markers={false}>
      <ListItem>
        <ListItemContent
          as="a"
          href="#article"
          aria-describedby={show ? 'hint detail' : 'hint'}
          ref={anchor}
        >
          {[
            <Fragment key="copy">
              <ListItemMedia aria-hidden="true">Icon</ListItemMedia>
              <ListItemTitle>
                <strong>Runbook</strong>
              </ListItemTitle>
              {show && (
                <ListItemDescription id="detail">Last revised yesterday</ListItemDescription>
              )}
            </Fragment>,
          ]}
        </ListItemContent>
        <ListItemActions ref={trailing}>
          <button>Pin</button>
        </ListItemActions>
      </ListItem>
      <ListItem>
        <ListItemContent as="button" onClick={() => undefined} aria-label="Custom command">
          <ListItemTitle>Visible title</ListItemTitle>
          <ListItemDescription>Explanation</ListItemDescription>
        </ListItemContent>
      </ListItem>
      <ListItem id="hint">Published</ListItem>
    </List>
  );
  const host = document.createElement('div');
  host.innerHTML = renderToString(view(true));
  document.body.append(host);
  const scope = within(host);
  const original = scope.getByRole('link', {
    name: 'Runbook',
    description: 'Published Last revised yesterday',
  });
  expect(original.getAttribute('aria-describedby')).toBe('hint detail');
  expect(
    scope.getByRole('button', { name: 'Custom command', description: 'Explanation' }),
  ).toBeDefined();

  const onRecoverableError = vi.fn();
  const root = hydrateRoot(host, view(true), { onRecoverableError });
  try {
    await act(async () => {});
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(anchor.current).toBe(original);
    expect(trailing.current?.previousElementSibling).toBe(original);
    original.focus();
    act(() => {
      root.render(view(false));
    });
    expect(document.activeElement).toBe(original);
    expect(scope.queryByText('Last revised yesterday')).toBeNull();
    expect(original.getAttribute('aria-describedby')).toBe('hint');
    act(() => {
      root.render(view(true));
    });
    expect(document.activeElement).toBe(original);
    expect(
      scope.getByRole('link', { name: 'Runbook', description: 'Published Last revised yesterday' }),
    ).toBe(original);
  } finally {
    act(() => root.unmount());
    host.remove();
  }
  expect(anchor.current).toBeNull();
  expect(trailing.current).toBeNull();
});

it('merges anchor attributes, label references, and refs and uses a passive disabled fallback', () => {
  const outer = createRef<HTMLAnchorElement>();
  const inner = createRef<HTMLAnchorElement>();
  const rendered = vi.fn();
  const handled = vi.fn((event: React.MouseEvent) => event.preventDefault());
  const outside = vi.fn();
  function Route({ to, ...props }: ComponentPropsWithRef<'a'> & { to: string }): ReactElement {
    rendered();
    return <a {...props} href={to} />;
  }
  const view = (disabled: boolean) => (
    <List markers={false}>
      <ListItem id="route-name">Ledger</ListItem>
      <ListItem id="one">Outer</ListItem>
      <ListItem id="two">Inner</ListItem>
      <ListItem>
        <ListItemContent
          asChild
          disabled={disabled}
          ref={outer}
          aria-label="Outer label"
          aria-describedby="one"
          onClick={outside}
        >
          <Route
            to="#ledger"
            className="router-extra"
            ref={inner}
            tabIndex={0}
            target="_BLANK"
            rel="Opener next"
            aria-current="page"
            aria-labelledby="route-name"
            aria-describedby="two one"
            onClick={handled}
          >
            <ListItemTitle>Alternate label</ListItemTitle>
            <ListItemDescription>Revision A</ListItemDescription>
          </Route>
        </ListItemContent>
      </ListItem>
    </List>
  );
  const { rerender, unmount } = render(view(true));
  let link = screen.getByRole('link', { name: 'Ledger', description: 'Inner Outer Revision A' });
  expect(rendered).not.toHaveBeenCalled();
  expect([outer.current, inner.current]).toEqual([link, link]);
  for (const prop of ['href', 'tabindex', 'target', 'rel', 'aria-current', 'to']) {
    expect(link.getAttribute(prop)).toBeNull();
  }
  expect(link.getAttribute('aria-disabled')).toBe('true');
  fireEvent.click(link);
  fireEvent(link, new MouseEvent('auxclick', { bubbles: true }));
  expect(handled).not.toHaveBeenCalled();
  expect(outside).not.toHaveBeenCalled();

  rerender(view(false));
  link = screen.getByRole('link', { name: 'Ledger', current: 'page' });
  expect(rendered).toHaveBeenCalledTimes(1);
  expect(link.getAttribute('rel')).toBe('next noopener noreferrer');
  expect(link.classList.contains('router-extra')).toBe(true);
  expect([outer.current, inner.current]).toEqual([link, link]);
  fireEvent.click(link);
  expect(handled).toHaveBeenCalledTimes(1);
  expect(outside).not.toHaveBeenCalled();

  rerender(view(true));
  expect(outer.current).toBe(inner.current);
  expect(outer.current?.hasAttribute('href')).toBe(false);
  unmount();
  expect([outer.current, inner.current]).toEqual([null, null]);
});
