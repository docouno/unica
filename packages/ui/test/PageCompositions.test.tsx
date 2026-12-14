import { act, cleanup, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import {
  AuthCardShell,
  FormField,
  Input,
  PageHeader,
  SectionLayout,
  SectionNavTrigger,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
} from '../src/index.js';

afterEach(cleanup);

it('keeps the mark decorative and the page status separate from the heading', () => {
  const ref = createRef<HTMLElement>();
  const { container } = render(
    <PageHeader
      ref={ref}
      dir="rtl"
      eyebrow="Workspace"
      mark={<span role="img" aria-label="Logo" />}
      title={<em>Reports</em>}
      level="h3"
      status={<span role="status">Published</span>}
      description="Weekly totals"
      meta={0}
      actions={<button>Export</button>}
    />,
  );
  expect(ref.current).toBe(container.querySelector('header'));
  expect(ref.current?.dir).toBe('rtl');
  expect(ref.current?.hasAttribute('tabindex')).toBe(false);
  expect(ref.current?.textContent).toMatch(
    /Workspace.*Reports.*Published.*Weekly totals.*0.*Export/,
  );
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByRole('button', { name: 'Export' }).closest('header')).toBe(ref.current);
  expect(screen.getByRole('status').textContent).toBe('Published');
  const heading = screen.getByRole('heading', { level: 3, name: 'Reports' });
  expect(heading.getAttribute('data-unica-title-size')).toBe('heading-l');
});

it('omits empty optional slots without leaving empty wrappers', () => {
  const empty = <>{[null, false, '  ']}</>;
  const { container } = render(
    <>
      <PageHeader title="Access" eyebrow={empty} mark={empty} meta={empty} actions={empty} />
      <SectionLayout navigation={empty}>
        <SettingsSection title="Accounts" description={empty} action={empty} />
      </SectionLayout>
      <AuthCardShell title="Welcome" brand={empty} description={empty} footer={empty} />
    </>,
  );
  expect(screen.getByRole('heading', { level: 1, name: 'Access' }).tagName).toBe('H1');
  const wrappers = [...container.querySelectorAll('*')];
  expect(wrappers.filter((node) => !node.textContent?.trim())).toEqual([]);
});

it('preserves direct rows, hidden state and authored control labels in the default group', () => {
  const group = createRef<HTMLDivElement>();
  const row = createRef<HTMLDivElement>();
  render(
    <SettingsGroup ref={group}>
      <SettingsRow label="Owner" hidden>
        Team
      </SettingsRow>
      {null}
      <SettingsRow ref={row} label="Alias" controlId="alias">
        <Input id="alias" name="alias" />
      </SettingsRow>
    </SettingsGroup>,
  );
  expect(group.current?.tagName).toBe('DIV');
  expect(group.current?.getAttribute('data-unica-settings-group-layout')).toBe('rows');
  expect(group.current?.children).toHaveLength(2);
  expect(group.current?.firstElementChild?.hasAttribute('hidden')).toBe(true);
  expect(group.current?.lastElementChild).toBe(row.current);
  expect(screen.getByRole('textbox', { name: 'Alias' }).id).toBe('alias');
});

it('hydrates independent section names and field descriptions without losing a draft', async () => {
  const layout = createRef<HTMLDivElement>();
  const section = createRef<HTMLElement>();
  const tree = (
    <SectionLayout ref={layout} navigation={<nav aria-label="Sections">Account</nav>}>
      <SettingsSection
        ref={section}
        title="Profile"
        description="Public"
        action={<button>Edit</button>}
      >
        <SettingsGroup layout="fields">
          <FormField label="Name" description="Shown on reports">
            <Input defaultValue="Team" />
          </FormField>
        </SettingsGroup>
      </SettingsSection>
      <SettingsSection title="Notifications" level="h3" />
    </SectionLayout>
  );
  const host = document.body.appendChild(document.createElement('div'));
  const scope = within(host);
  const onRecoverableError = vi.fn();
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    host.innerHTML = renderToString(tree);
    expect(host.querySelector('main, form')).toBeNull();
    expect(scope.getByRole('navigation').textContent).toBe('Account');
    expect(host.textContent).toMatch(/^Account.*Profile.*Public.*Edit/);
    const profile = scope.getByRole('region', { name: 'Profile' });
    const alerts = scope.getByRole('region', { name: 'Notifications' });
    const title = within(profile).getByRole('heading', { level: 2 });
    const other = within(alerts).getByRole('heading', { level: 3 });
    expect(other.getAttribute('data-unica-title-size')).toBe('heading-s');
    expect(profile.getAttribute('aria-labelledby')).toBe(title.id);
    expect(alerts.getAttribute('aria-labelledby')).toBe(other.id);
    expect(title.id).not.toBe(other.id);
    const titleId = title.id;
    const field = { name: 'Name', description: 'Shown on reports' };
    const input = scope.getByRole<HTMLInputElement>('textbox', field);
    expect(input.closest('[data-unica-settings-group-layout="fields"]')).not.toBeNull();
    input.value = 'Draft';
    await act(() => {
      root = hydrateRoot(host, tree, { onRecoverableError });
      return Promise.resolve();
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(layout.current).toBe(host.firstElementChild);
    expect(layout.current?.tagName).toBe('DIV');
    expect(section.current).toBe(profile);
    expect(scope.getByRole('region', { name: 'Profile' })).toBe(profile);
    expect(profile.getAttribute('aria-labelledby')).toBe(titleId);
    expect(scope.getByRole('textbox', field)).toBe(input);
    expect(input.value).toBe('Draft');
  } finally {
    act(() => root?.unmount());
    host.remove();
  }
});

it('keeps the branded message and footer in order without taking over the page or focus', () => {
  const ref = createRef<HTMLDivElement>();
  const { container } = render(
    <AuthCardShell
      ref={ref}
      className="stage"
      brand={<span role="img" aria-label="Studio" />}
      title="Welcome"
      description="Access granted"
      footer={<a href="/home">Continue</a>}
    >
      <p>Your workspace is ready.</p>
    </AuthCardShell>,
  );
  expect(ref.current).toBe(container.firstElementChild);
  expect(ref.current?.tagName).toBe('DIV');
  expect(ref.current?.classList.contains('stage')).toBe(true);
  expect(container.querySelector('main, form, [autofocus]')).toBeNull();
  expect(document.activeElement).toBe(document.body);
  expect(screen.getByRole('img', { name: 'Studio' }).closest('header')).not.toBeNull();
  const heading = screen.getByRole('heading', { level: 1, name: 'Welcome' });
  expect(heading.getAttribute('data-unica-title-size')).toBe('heading-m');
  expect(ref.current?.textContent).toMatch(
    /Welcome.*Access granted.*Your workspace is ready.*Continue/,
  );
});

it('renders navigation and a plain title before measuring and omits unavailable triggers', () => {
  const title = <PageHeader title={<SectionNavTrigger label="Pages">Profile</SectionNavTrigger>} />;
  const { rerender } = render(
    <SectionLayout navigation={() => <nav aria-label="Pages">All pages</nav>}>
      {title}
    </SectionLayout>,
  );
  expect(screen.getByRole('navigation').textContent).toBe('All pages');
  expect(screen.getByRole('heading').textContent).toBe('Profile');
  expect(screen.queryByRole('button')).toBeNull();
  rerender(
    <SectionLayout navigation={() => null}>
      {title}
      <SectionNavTrigger compactOnly label="Scope">
        Personal
      </SectionNavTrigger>
    </SectionLayout>,
  );
  expect(screen.queryByRole('navigation')).toBeNull();
  expect(screen.queryByText('Personal')).toBeNull();
  expect(screen.getByRole('heading').textContent).toBe('Profile');
});
