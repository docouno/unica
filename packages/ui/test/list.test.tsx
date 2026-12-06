import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import postcss from 'postcss';
import { createRef, Fragment } from 'react';
import type { ComponentPropsWithRef, ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import {
  Badge,
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemMeta,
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

it('renders ListItemMeta before the trailing caret, wires aria-describedby, and honors disclosure', () => {
  const linkMetaRef = createRef<HTMLSpanElement>();
  const staticMetaRef = createRef<HTMLSpanElement>();

  render(
    <List markers={false} dividers>
      <ListItem>
        <ListItemContent as="a" href="#default-disclosure">
          <ListItemTitle>Architecture notes</ListItemTitle>
          <ListItemDescription>Updated by Maya</ListItemDescription>
          <ListItemMeta ref={linkMetaRef}>2h ago</ListItemMeta>
        </ListItemContent>
      </ListItem>
      <ListItem>
        <ListItemContent asChild disclosure={false}>
          <a href="#no-disclosure">
            <Fragment>
              <ListItemTitle>Release checklist</ListItemTitle>
              <ListItemMeta>
                <Badge size="s" status="success">
                  Ready
                </Badge>
              </ListItemMeta>
            </Fragment>
          </a>
        </ListItemContent>
        <ListItemActions>
          <button type="button">Pin</button>
        </ListItemActions>
      </ListItem>
      <ListItem>
        <ListItemContent as="button" disclosure onClick={() => undefined}>
          <ListItemTitle>Open drawer</ListItemTitle>
          <ListItemMeta aria-hidden="true">Hidden fact</ListItemMeta>
        </ListItemContent>
      </ListItem>
      <ListItem>
        <ListItemContent as="button" onClick={() => undefined}>
          <ListItemTitle>Verify connection</ListItemTitle>
          <ListItemMeta>3 checks</ListItemMeta>
        </ListItemContent>
      </ListItem>
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Retention policy</ListItemTitle>
          <ListItemMeta ref={staticMetaRef}>30 days</ListItemMeta>
        </ListItemContent>
      </ListItem>
    </List>,
  );

  const defaultLink = screen.getByRole('link', {
    name: 'Architecture notes',
    description: 'Updated by Maya 2h ago',
  });
  expect(defaultLink.hasAttribute('disclosure')).toBe(false);
  expect(linkMetaRef.current?.tagName).toBe('SPAN');
  expect(linkMetaRef.current?.classList.contains('unica-list-item-meta')).toBe(true);
  // Meta sits directly after copy and directly before the far-right disclosure caret.
  const linkChildren = Array.from(defaultLink.children);
  expect(linkChildren.map((el) => el.classList[0])).toEqual([
    'unica-list-item-copy',
    'unica-list-item-meta',
    'unica-list-item-caret',
  ]);

  const noDisclosureLink = screen.getByRole('link', {
    name: 'Release checklist',
    description: 'Ready',
  });
  expect(noDisclosureLink.hasAttribute('disclosure')).toBe(false);
  expect(noDisclosureLink.querySelector('.unica-list-item-caret')).toBeNull();
  expect(noDisclosureLink.querySelector('.unica-list-item-meta')).not.toBeNull();

  const disclosureCommand = screen.getByRole('button', { name: 'Open drawer' });
  expect(disclosureCommand.hasAttribute('disclosure')).toBe(false);
  expect(disclosureCommand.getAttribute('aria-describedby')).toBeNull();
  expect(disclosureCommand.querySelector('.unica-list-item-caret')).not.toBeNull();

  const defaultCommand = screen.getByRole('button', {
    name: 'Verify connection',
    description: '3 checks',
  });
  expect(defaultCommand.querySelector('.unica-list-item-caret')).toBeNull();

  expect(staticMetaRef.current?.tagName).toBe('SPAN');
  expect(staticMetaRef.current?.closest('.unica-list-item-content')?.children).toHaveLength(2);
});

it('uses symmetric full-row hover plates without negative bleed and mutes adjacent dividers', () => {
  const css = readFileSync(resolve(import.meta.dirname, '../src/components/List/list.css'), 'utf8');
  const root = postcss.parse(css);

  let hasNegativeInlineMargin = false;
  let hasFullRowHover = false;
  let hasFullRowActive = false;
  let hasFullRowCurrent = false;
  let currentWrappedInWhere = false;
  let currentIndex = -1;
  let hoverIndex = -1;
  let activeIndex = -1;
  let mutesOwnAndNextDivider = false;
  let preservesForcedColorsDivider = false;

  root.walkDecls((decl) => {
    if (decl.prop.startsWith('margin-inline') && decl.value.includes('-')) {
      hasNegativeInlineMargin = true;
    }
  });

  let ruleIndex = 0;
  root.walkRules((rule) => {
    const sel = rule.selector
      .replace(/\s+/g, ' ')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')')
      .trim();
    if (
      sel.includes(
        '.unica-list-item-layout:has(> .unica-list-item-action:is(a[href], button:enabled):hover)',
      )
    ) {
      hasFullRowHover = true;
      hoverIndex = ruleIndex;
    }
    if (
      sel.includes(
        '.unica-list-item-layout:has(> .unica-list-item-action:is(a[href], button:enabled):active)',
      )
    ) {
      hasFullRowActive = true;
      activeIndex = ruleIndex;
    }
    if (
      sel.includes('.unica-list-item-layout:has(> .unica-list-item-action[href]') &&
      sel.includes('[aria-current]')
    ) {
      hasFullRowCurrent = true;
      currentIndex = ruleIndex;
      currentWrappedInWhere = sel.includes(':where([aria-current]');
    }
    if (
      sel.includes('[data-unica-list-dividers]') &&
      sel.includes('+ .unica-list-item:not([hidden])')
    ) {
      rule.walkDecls('border-block-start-color', (decl) => {
        if (decl.value.trim() === 'transparent') {
          mutesOwnAndNextDivider = true;
        }
      });
    }
    if (
      rule.parent?.type === 'atrule' &&
      rule.parent.name === 'media' &&
      rule.parent.params.includes('forced-colors: active') &&
      sel.includes('[data-unica-list-dividers]')
    ) {
      rule.walkDecls('border-block-start-color', (decl) => {
        if (decl.value.trim() === 'GrayText') {
          preservesForcedColorsDivider = true;
        }
      });
    }
    ruleIndex++;
  });

  expect(hasNegativeInlineMargin).toBe(false);
  expect(hasFullRowHover).toBe(true);
  expect(hasFullRowActive).toBe(true);
  expect(hasFullRowCurrent).toBe(true);
  expect(currentWrappedInWhere).toBe(true);
  expect(currentIndex).toBeLessThan(hoverIndex);
  expect(hoverIndex).toBeLessThan(activeIndex);
  expect(mutesOwnAndNextDivider).toBe(true);
  expect(preservesForcedColorsDivider).toBe(true);
});
