// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import postcss from 'postcss';
import { createRef } from 'react';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { Input, PropertyRow, SettingsRow, StickyActionBar, UnicaProvider } from '../src/index.js';

afterEach(cleanup);

it('connects the editor to the authored label and help in the server document', () => {
  const host = document.createElement('div');
  host.innerHTML = renderToString(
    <SettingsRow
      controlId="project"
      label="Workspace"
      descriptionId="project-scope"
      description="Applies to this workspace."
      status={<span>Managed</span>}
    >
      <Input id="project" aria-describedby="project-scope" readOnly defaultValue="Design" />
    </SettingsRow>,
  );
  expect(host.querySelector('label')?.control).toBe(host.querySelector('input'));
  expect(host.querySelector('input')?.getAttribute('aria-describedby')).toBe('project-scope');
  expect(host.querySelector('#project-scope')?.textContent).toBe('Applies to this workspace.');
  expect(host.querySelector('label')?.textContent).toBe('Workspace');
});

it('keeps form ownership, reset, disabled and read-only state on the real controls', () => {
  const ref = createRef<HTMLDivElement>();
  const { container } = render(
    <form>
      <PropertyRow ref={ref} id="editable" label="Alias" controlId="alias">
        <Input id="alias" name="alias" defaultValue="Original" />
      </PropertyRow>
      <fieldset disabled>
        <SettingsRow label="Restricted" controlId="restricted">
          <Input id="restricted" name="restricted" defaultValue="Hidden" />
        </SettingsRow>
      </fieldset>
      <PropertyRow
        label={<span id="access-label">Access</span>}
        description={0}
        descriptionId="zero"
      >
        <div role="group" aria-labelledby="access-label">
          <input readOnly name="policy" value="Team" />
        </div>
      </PropertyRow>
      <PropertyRow label="Owner">Editorial</PropertyRow>
    </form>,
  );
  expect(ref.current).toBe(container.querySelector('#editable'));
  const form = container.querySelector('form')!;
  const alias = screen.getByLabelText<HTMLInputElement>('Alias');
  alias.value = 'Changed';
  expect([...new FormData(form)]).toEqual([
    ['alias', 'Changed'],
    ['policy', 'Team'],
  ]);
  form.reset();
  expect(alias.value).toBe('Original');
  expect(screen.getByRole('group', { name: 'Access' }).firstChild).toBe(
    form.elements.namedItem('policy'),
  );
  expect(container.querySelector('#zero')?.textContent).toBe('0');
  expect(container.querySelectorAll('label')).toHaveLength(2);
});

it('exposes an independently named action region and delegates notifications and actions', () => {
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(
    <>
      <h2 id="review">Review changes</h2>
      <StickyActionBar
        ref={ref}
        aria-labelledby="review"
        actions={
          <button type="submit" form="external">
            Send
          </button>
        }
      >
        Pending
      </StickyActionBar>
    </>,
  );
  expect(screen.getByRole('region', { name: 'Review changes' })).toBe(ref.current);
  expect(ref.current?.getAttribute('data-unica-sticky-action-bar-state')).toBe('clean');
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByRole('button', { name: 'Send' }).getAttribute('form')).toBe('external');
  rerender(
    <StickyActionBar ref={ref} state="error">
      <span role="status">Could not save</span>
    </StickyActionBar>,
  );
  expect(ref.current?.getAttribute('data-unica-sticky-action-bar-state')).toBe('error');
  expect(screen.getByRole('status').textContent).toBe('Could not save');
});

it('aligns StickyActionBar flush with its containing column', () => {
  const css = readFileSync(
    resolve(import.meta.dirname, '../src/components/StickyActionBar/sticky-action-bar.css'),
    'utf8',
  );
  const root = postcss.parse(css);
  const decls = new Map<string, string>();
  root.walkRules('.unica-sticky-action-bar', (rule) => {
    rule.walkDecls((decl) => {
      decls.set(decl.prop, decl.value.trim());
    });
  });
  expect(decls.get('margin-inline')).toBe('0');
});

it('localizes a sticky action region while retaining authored names in server and hydrated markup', () => {
  const save = vi.fn();
  function workspace(label: string): ReactElement {
    return (
      <>
        <StickyActionBar>Default summary</StickyActionBar>
        <UnicaProvider messages={{ stickyActionBar: { label } }}>
          <UnicaProvider messages={{ stickyActionBar: { label: undefined } }}>
            <StickyActionBar
              aria-label=" "
              aria-labelledby=" "
              actions={<button onClick={save}>Save</button>}
            >
              Document summary
            </StickyActionBar>
          </UnicaProvider>
          <UnicaProvider messages={{ stickyActionBar: { label: 'Настройки не сохранены' } }}>
            <StickyActionBar>Settings summary</StickyActionBar>
            <StickyActionBar aria-label="Preferences">Preference summary</StickyActionBar>
            <h2 id="review">Review changes</h2>
            <StickyActionBar aria-labelledby="review" aria-label="Other name">
              Review summary
            </StickyActionBar>
          </UnicaProvider>
        </UnicaProvider>
      </>
    );
  }
  const container = document.createElement('div');
  document.body.append(container);
  const initial = workspace('Несохранённые изменения');
  container.innerHTML = renderToString(initial);
  const region = within(container).getByRole('region', { name: 'Несохранённые изменения' });
  const { rerender } = render(initial, { container, hydrate: true });
  expect(screen.getByRole('region', { name: 'Несохранённые изменения' })).toBe(region);
  expect(screen.getByRole('region', { name: 'Unsaved changes' }).textContent).toBe(
    'Default summary',
  );
  expect(screen.getByRole('region', { name: 'Настройки не сохранены' }).textContent).toBe(
    'Settings summary',
  );
  expect(screen.getByRole('region', { name: 'Preferences' }).textContent).toBe(
    'Preference summary',
  );
  expect(screen.getByRole('region', { name: 'Review changes' }).textContent).toBe('Review summary');
  fireEvent.click(within(region).getByRole('button', { name: 'Save' }));

  rerender(workspace('Unpublished edits'));
  expect(screen.getByRole('region', { name: 'Unpublished edits' })).toBe(region);
  expect(region.textContent).toContain('Document summary');
  fireEvent.click(within(region).getByRole('button', { name: 'Save' }));
  expect(save).toHaveBeenCalledTimes(2);
});
