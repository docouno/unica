import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { memo, Profiler, useEffect } from 'react';
import type { JSX } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import {
  AppShell,
  AppShellAside,
  AppShellStage,
  Button,
  Calendar,
  Combobox,
  DatePicker,
  DocumentTabs,
  Dropzone,
  FileInput,
  FileList,
  FileListItem,
  getUnicaRootProps,
  Icon,
  IconButton,
  Link,
  Listbox,
  Pagination,
  Select,
  Stepper,
  StepperStep,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  TagGroup,
  TagsInput,
  Toast,
  ToastProvider,
  TreeView,
  UnicaProvider,
  usePortalContainer,
  defineGlyph,
  type ButtonSize,
  type IconButtonSize,
  type IconSize,
  type LinkSize,
  type ThemeConfig,
  type ThemePreset,
  type UnicaComponentDefaults,
  type UnicaMessages,
  type UnicaRootAttributes,
} from '../src/index.js';
import { getUnicaRootProps as serverGetUnicaRootProps } from '../src/server.js';
import type {
  LinkSize as ServerLinkSize,
  TagsInputMessages as ServerTagsInputMessages,
  UnicaMessages as ServerUnicaMessages,
  UnicaRootAttributes as ServerRootAttributes,
} from '../src/server.js';
import { IconSizeProbe } from './fixtures/icon-size-probe.js';

afterEach(cleanup);

it.each([
  ['instance', 'inherit', 'l', 's', 'm', 'inherit'],
  ['group', undefined, 'l', 's', 'm', 'l'],
  ['provider override', undefined, undefined, 's', 'm', 's'],
  ['active theme default', undefined, undefined, undefined, 'm', 'm'],
  ['built-in default', undefined, undefined, undefined, undefined, 'inherit'],
] as const)(
  'resolves size from the %s',
  (_source, size, groupSize, override, themeSize, result) => {
    render(
      <UnicaProvider
        theme={{ preset: 'frost-dark', defaults: { Icon: { size: themeSize } } }}
        overrides={{ Icon: { size: override } }}
      >
        <IconSizeProbe label="Control" size={size} groupSize={groupSize} />
      </UnicaProvider>,
    );

    expect(screen.getByRole('button').getAttribute('data-size')).toBe(result);
  },
);

it('inherits overrides by axis while replacing the theme config as a whole', () => {
  const outerTheme: ThemeConfig = {
    preset: 'soft-light',
    defaults: { Icon: { size: 'm' } },
  };

  function Scopes({
    innerTheme,
    outerOverride,
  }: {
    readonly innerTheme?: ThemeConfig;
    readonly outerOverride?: UnicaComponentDefaults;
  }): JSX.Element {
    return (
      <>
        <UnicaProvider theme={outerTheme} overrides={outerOverride}>
          <UnicaProvider theme={innerTheme}>
            <IconSizeProbe label="Inner without override" />
            <UnicaProvider overrides={{ Icon: { size: undefined } }}>
              <IconSizeProbe label="Inner with missing axis" />
            </UnicaProvider>
            <UnicaProvider overrides={{ Icon: { size: 'l' } }}>
              <IconSizeProbe label="Inner with override" />
            </UnicaProvider>
          </UnicaProvider>
          <IconSizeProbe label="Outer" />
        </UnicaProvider>
        <section data-theme="frost-dark">
          <IconSizeProbe label="Outside providers" />
        </section>
      </>
    );
  }

  const sizeOf = (name: string): string | null =>
    screen.getByRole('button', { name }).getAttribute('data-size');
  const override = Object.freeze({ Icon: Object.freeze({ size: 's' as const }) });
  const { rerender } = render(<Scopes outerOverride={override} />);

  expect(sizeOf('Inner without override')).toBe('s');
  expect(sizeOf('Inner with missing axis')).toBe('s');
  expect(sizeOf('Inner with override')).toBe('l');
  expect(sizeOf('Outer')).toBe('s');
  expect(sizeOf('Outside providers')).toBe('inherit');

  const innerTheme: ThemeConfig = {
    preset: 'pixel-dark',
    defaults: { Icon: { size: 'l' } },
  };
  rerender(<Scopes innerTheme={innerTheme} outerOverride={override} />);
  expect(sizeOf('Inner without override')).toBe('s');

  rerender(<Scopes innerTheme={innerTheme} />);
  expect(sizeOf('Inner without override')).toBe('l');
  expect(sizeOf('Outer')).toBe('m');

  rerender(<Scopes />);
  expect(sizeOf('Inner without override')).toBe('m');

  rerender(<Scopes innerTheme={{ preset: 'pixel-dark' }} />);
  expect(sizeOf('Inner without override')).toBe('inherit');
  expect(sizeOf('Inner with override')).toBe('l');
  expect(sizeOf('Outer')).toBe('m');
});

it('keeps explicit slot sizes and ignores extra properties on structural config objects', () => {
  const onClick = vi.fn();
  const ref = vi.fn();
  const iconConfig = { size: 's', onClick, ref, 'aria-label': 'Hidden override' } as const;
  const overrides = { Icon: iconConfig } satisfies UnicaComponentDefaults;

  render(
    <UnicaProvider overrides={overrides}>
      <IconSizeProbe label="Standalone" />
      <IconSizeProbe label="Host typography" size="inherit" />
      <IconSizeProbe label="Host control" size="m" />
    </UnicaProvider>,
  );

  const standalone = screen.getByRole('button', { name: 'Standalone' });
  expect(standalone.getAttribute('data-size')).toBe('s');
  expect(screen.getByRole('button', { name: 'Host typography' }).style.width).toBe('1em');
  expect(screen.getByRole('button', { name: 'Host control' }).style.width).toBe(
    'var(--size-m-icon)',
  );
  fireEvent.click(standalone);
  expect(onClick).not.toHaveBeenCalled();
  expect(ref).not.toHaveBeenCalled();
});

it('resolves independent action sizes across themes, overrides, and library-owned controls', () => {
  const Mark = defineGlyph((props) => <svg {...props} viewBox="0 0 16 16" />);
  const onClick = vi.fn();
  const ref = vi.fn();
  const dirtyActionDefaults = { size: 'm', onClick, ref } as const;
  const sizeAttribute = 'data-unica-button-size';

  function Actions({
    theme,
    explicit,
  }: {
    theme: ThemeConfig;
    explicit?: ButtonSize;
  }): JSX.Element {
    return (
      <UnicaProvider theme={theme}>
        <Button iconLeft={Mark} loading>
          Edit record
        </Button>
        <IconButton aria-label="Edit title" icon={Mark} />
        <Button size={explicit}>Explicit action</Button>
        <UnicaProvider overrides={{ Button: dirtyActionDefaults, IconButton: { size: undefined } }}>
          <Button>Local action</Button>
          <IconButton aria-label="Local editor" icon={Mark} />
        </UnicaProvider>
        <UnicaProvider theme="pixel-light">
          <Button>Replacement action</Button>
          <IconButton aria-label="Replacement editor" icon={Mark} />
        </UnicaProvider>
        <AppShell>
          <AppShellStage inspector={<AppShellAside title="Record details">Details</AppShellAside>}>
            Canvas
          </AppShellStage>
        </AppShell>
      </UnicaProvider>
    );
  }

  const theme: ThemeConfig = {
    preset: 'frost-dark',
    defaults: { Button: { size: 's' }, IconButton: { size: 'l' }, Icon: { size: 'l' } },
  };
  const { rerender } = render(<Actions theme={theme} explicit="m" />);
  const button = (name: string) => screen.getByRole('button', { name });
  const explicitAction = button('Explicit action');
  const iconButton = button('Edit title');
  const loading = button('Edit record');
  expect(loading.getAttribute(sizeAttribute)).toBe('s');
  expect(
    loading.querySelector('[data-unica-icon-size]')?.getAttribute('data-unica-icon-size'),
  ).toBe('s');
  expect(
    loading.querySelector('[data-unica-activity-size]')?.getAttribute('data-unica-activity-size'),
  ).toBe('s');
  expect(iconButton.getAttribute(sizeAttribute)).toBe('l');
  expect(explicitAction.getAttribute(sizeAttribute)).toBe('m');
  expect(button('Local action').getAttribute(sizeAttribute)).toBe('m');
  expect(button('Local editor').getAttribute(sizeAttribute)).toBe('l');
  expect(button('Replacement action').getAttribute(sizeAttribute)).toBe('m');
  expect(button('Replacement editor').getAttribute(sizeAttribute)).toBe('m');
  expect(button('Inspector').getAttribute(sizeAttribute)).toBe('s');
  fireEvent.click(button('Local action'));
  expect(onClick).not.toHaveBeenCalled();
  expect(ref).not.toHaveBeenCalled();

  rerender(
    <Actions
      theme={{
        preset: 'soft-light',
        defaults: { Button: { size: 'l' }, IconButton: { size: 's' } },
      }}
    />,
  );
  expect(button('Explicit action')).toBe(explicitAction);
  expect(explicitAction.getAttribute(sizeAttribute)).toBe('l');
  expect(button('Local action').getAttribute(sizeAttribute)).toBe('m');
  expect(button('Local editor').getAttribute(sizeAttribute)).toBe('s');
});

it('hydrates the existing host and resolved defaults with the same config', () => {
  const theme: ThemeConfig = { preset: 'pixel-light', defaults: { Icon: { size: 'm' } } };
  const app = (
    <UnicaProvider theme={theme}>
      <section data-theme={theme.preset}>
        <IconSizeProbe label="Themed" />
      </section>
    </UnicaProvider>
  );
  const container = document.createElement('div');
  container.innerHTML = renderToString(app);
  const serverButton = container.querySelector('button');
  expect(serverButton?.getAttribute('data-size')).toBe('m');

  const onRecoverableError = vi.fn();
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  const page = render(app, { container, hydrate: true, onRecoverableError });

  const button = page.getByRole('button');
  expect(button).toBe(serverButton);
  expect(button.getAttribute('data-size')).toBe('m');
  expect(container.firstElementChild?.getAttribute('data-theme')).toBe('pixel-light');
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalled();
});

it('normalizes preset shorthand theme="pixel-dark" as a full ThemeConfig replacement', () => {
  render(
    <UnicaProvider theme={{ preset: 'soft-light', defaults: { Icon: { size: 'm' } } }}>
      <UnicaProvider theme="pixel-dark">
        <IconSizeProbe label="Shorthand inner" />
      </UnicaProvider>
      <IconSizeProbe label="Outer" />
    </UnicaProvider>,
  );

  expect(screen.getByRole('button', { name: 'Shorthand inner' }).getAttribute('data-size')).toBe(
    'inherit',
  );
  expect(screen.getByRole('button', { name: 'Outer' }).getAttribute('data-size')).toBe('m');
});

it('isolates split contexts with zero fan-out rerenders under React Profiler', () => {
  const Mark = defineGlyph((props) => <svg {...props} viewBox="0 0 16 16" />);
  const commits = {
    iconDefault: 0,
    iconExplicit: 0,
    linkDefault: 0,
    buttonDefault: 0,
    squareDefault: 0,
    squareExplicit: 0,
    portalRead: 0,
  };
  const onRender = (id: string) => {
    if (id in commits) {
      commits[id as keyof typeof commits] += 1;
    }
  };

  const IconDefaultLeaf = memo(function IconDefaultLeaf() {
    return (
      <Profiler id="iconDefault" onRender={onRender}>
        <Icon icon={Mark} data-testid="prof-icon-default" />
      </Profiler>
    );
  });
  const IconExplicitLeaf = memo(function IconExplicitLeaf() {
    return (
      <Profiler id="iconExplicit" onRender={onRender}>
        <Icon icon={Mark} size="m" data-testid="prof-icon-explicit" />
      </Profiler>
    );
  });
  const LinkDefaultLeaf = memo(function LinkDefaultLeaf() {
    return (
      <Profiler id="linkDefault" onRender={onRender}>
        <Link href="#target" data-testid="prof-link-default">
          Docs
        </Link>
      </Profiler>
    );
  });
  const PortalReadLeaf = memo(function PortalReadLeaf() {
    const container = usePortalContainer();
    return (
      <Profiler id="portalRead" onRender={onRender}>
        <span data-testid="prof-portal">{container ? container.tagName : 'none'}</span>
      </Profiler>
    );
  });

  const ActionLeaves = memo(function ActionLeaves() {
    return (
      <>
        <Profiler id="buttonDefault" onRender={onRender}>
          <Button>Action</Button>
        </Profiler>
        <Profiler id="squareDefault" onRender={onRender}>
          <IconButton icon={Mark} aria-label="Square action" />
        </Profiler>
        <Profiler id="squareExplicit" onRender={onRender}>
          <IconButton icon={Mark} size="m" aria-label="Fixed square action" />
        </Profiler>
      </>
    );
  });

  function Harness({
    tick,
    iconOverride,
    linkOverride,
    buttonOverride,
    squareOverride,
  }: {
    readonly tick: number;
    readonly iconOverride: IconSize;
    readonly linkOverride?: LinkSize | undefined;
    readonly buttonOverride?: ButtonSize | undefined;
    readonly squareOverride?: IconButtonSize | undefined;
  }) {
    return (
      <UnicaProvider
        theme={{
          preset: 'frost-dark',
          defaults: {
            Icon: { size: 'm' },
            Link: { size: 'body-s' },
            IconButton: { size: 'l' },
          },
        }}
        overrides={{
          Icon: { size: iconOverride },
          Button: { size: buttonOverride },
          IconButton: { size: squareOverride },
          ...(linkOverride ? { Link: { size: linkOverride } } : {}),
        }}
      >
        <span data-tick={tick} />
        <IconDefaultLeaf />
        <IconExplicitLeaf />
        <LinkDefaultLeaf />
        <ActionLeaves />
        <PortalReadLeaf />
      </UnicaProvider>
    );
  }

  const { rerender } = render(<Harness tick={1} iconOverride="s" />);
  const baseline = { ...commits };
  expect(baseline.iconDefault).toBe(1);
  expect(baseline.iconExplicit).toBe(1);
  expect(baseline.linkDefault).toBe(1);
  expect(baseline.buttonDefault).toBe(1);
  expect(baseline.squareDefault).toBe(1);
  expect(baseline.squareExplicit).toBe(1);

  // Equivalent inline theme + overrides literals must cause 0 extra rerenders anywhere.
  rerender(<Harness tick={2} iconOverride="s" />);
  expect(commits).toEqual(baseline);

  rerender(<Harness tick={2} iconOverride="s" buttonOverride="m" />);
  expect(commits).toEqual(baseline);

  // Changing Icon.size rerenders ONLY IconDefaultLeaf, never explicit Icon, Link, or Portal consumers.
  rerender(<Harness tick={3} iconOverride="l" />);
  const afterIcon = { ...baseline, iconDefault: baseline.iconDefault + 1 };
  expect(commits).toEqual(afterIcon);
  expect(screen.getByTestId('prof-icon-default').getAttribute('data-unica-icon-size')).toBe('l');

  // Changing Link.size rerenders ONLY LinkDefaultLeaf.
  rerender(<Harness tick={4} iconOverride="l" linkOverride="body-l" />);
  const afterLink = { ...afterIcon, linkDefault: baseline.linkDefault + 1 };
  expect(commits).toEqual(afterLink);

  rerender(<Harness tick={5} iconOverride="l" linkOverride="body-l" buttonOverride="l" />);
  const afterButton = { ...afterLink, buttonDefault: baseline.buttonDefault + 1 };
  expect(commits).toEqual(afterButton);

  rerender(
    <Harness
      tick={6}
      iconOverride="l"
      linkOverride="body-l"
      buttonOverride="l"
      squareOverride="s"
    />,
  );
  expect(commits).toEqual({ ...afterButton, squareDefault: baseline.squareDefault + 1 });
});

it('preserves child Fiber identity when toggling portalContainer or iconAdapter', () => {
  const host = document.body.appendChild(document.createElement('div'));
  let mounts = 0;
  let unmounts = 0;

  function Child() {
    useEffect(() => {
      mounts++;
      return () => {
        unmounts++;
      };
    }, []);
    return <span>stable</span>;
  }

  const { rerender, unmount } = render(
    <UnicaProvider theme="soft-dark">
      <Child />
    </UnicaProvider>,
  );
  expect([mounts, unmounts]).toEqual([1, 0]);

  rerender(
    <UnicaProvider theme="frost-dark" portalContainer={host} iconAdapter="native">
      <Child />
    </UnicaProvider>,
  );
  rerender(
    <UnicaProvider theme="pixel-light" portalContainer={null} iconAdapter="phosphor">
      <Child />
    </UnicaProvider>,
  );
  rerender(
    <UnicaProvider theme="soft-dark">
      <Child />
    </UnicaProvider>,
  );
  expect([mounts, unmounts]).toEqual([1, 0]);
  unmount();
  expect([mounts, unmounts]).toEqual([1, 1]);
  host.remove();
});

it('builds root data-theme attributes cleanly via client-free getUnicaRootProps', () => {
  expect(serverGetUnicaRootProps).toBe(getUnicaRootProps);

  const empty = getUnicaRootProps();
  expect(empty).toEqual({});
  expect(Object.keys(empty)).toEqual([]);
  expect('data-theme' in empty).toBe(false);

  const undef = getUnicaRootProps({ theme: undefined });
  expect(Object.keys(undef)).toEqual([]);

  // Spreading an omitted theme must never clobber an existing data-theme attribute.
  const preserved: Record<string, unknown> = { 'data-theme': 'soft-light', ...undef };
  expect(preserved['data-theme']).toBe('soft-light');

  const preset: ThemePreset = 'frost-dark';
  const fromString: UnicaRootAttributes = getUnicaRootProps({ theme: preset });
  const fromConfig: ServerRootAttributes = getUnicaRootProps({
    theme: { preset: 'pixel-light', defaults: { Link: { size: 'body-s' as ServerLinkSize } } },
  });
  expect(fromString).toEqual({ 'data-theme': 'frost-dark' });
  expect(fromConfig).toEqual({ 'data-theme': 'pixel-light' });
});

it('localizes message-consuming families via UnicaProvider with nested merging and instance override precedence', () => {
  const outerMessages: ServerUnicaMessages = {
    appShell: { canvas: 'Arbeitsbereich' },
    calendar: {
      today: 'Heute',
      chooseDate: 'Datum wählen',
      previous: () => 'Vorheriger Monat',
    },
    commandPalette: { clearSearch: 'Suche leeren', resultsLabel: 'Suchergebnisse' },
    documentTabs: { label: 'Geöffnete Dokumente', add: 'Neues Dokument' },
    editablePicker: { clear: 'Auswahl leeren' },
    fileIntake: { chooseFile: 'Datei wählen', browse: 'durchsuchen' },
    fileList: {
      removing: 'Wird entfernt…',
      retryAction: 'Erneut versuchen',
      retry: (name) => `${name} erneut versuchen`,
    },
    pagination: {
      previousPage: 'Vorherige Seite',
      nextPage: 'Nächste Seite',
      pageLabel: 'Seite {page}',
    },
    picker: { placeholder: 'Option wählen', empty: 'Keine Einträge' },
    stepper: { allSteps: 'Alle Schritte', allComplete: 'Abgeschlossen' },
    tabsList: { scrollBack: 'Zurück scrollen', scrollForward: 'Weiter scrollen' },
    tagGroup: { empty: 'Keine Schlagwörter', less: 'Weniger' },
    tagsInput: { add: 'Hinzufügen', placeholder: 'Schlagwort eingeben' },
    toast: { dismiss: (title) => `${title} schließen`, stateLabel: () => 'Hinweis' },
    treeView: { emptyTree: 'Noch keine Einträge', emptyBranch: 'Leerer Ordner' },
  };
  const tagsInputCheck: Partial<ServerTagsInputMessages> = { add: 'Hinzufügen' };
  expect(tagsInputCheck.add).toBe('Hinzufügen');

  render(
    <UnicaProvider locale="de-DE" messages={outerMessages}>
      <AppShell>
        <AppShellStage>
          <p>Body</p>
        </AppShellStage>
      </AppShell>
      <TreeView label="Files" />
      <FileInput aria-label="Upload" />
      <Dropzone aria-label="Drop" />
      <FileList aria-label="Files list">
        <FileListItem
          name="doc.pdf"
          state={{ phase: 'failed', reason: 'Offline' }}
          onRetry={() => {}}
        />
      </FileList>
      <FileListItem name="standalone.pdf" removing />
      <Listbox aria-label="Empty list" options={[]} />
      <Select aria-label="Role select" options={[]} />
      <Pagination aria-label="Outer pager" pageCount={5} defaultPage={2} />
      <Calendar aria-label="Schedule" defaultValue="2026-03-10" today="2026-03-15" />
      <DatePicker aria-label="Start date" />
      <DocumentTabs items={[{ value: 'a', label: 'Doc A' }]} onAdd={() => null} />
      <Combobox
        aria-label="Fruit"
        defaultValue="apple"
        options={[{ value: 'apple', label: 'Apple' }]}
      />
      <Stepper aria-label="Setup" defaultValue={null}>
        <StepperStep value="one" label="One" completed />
      </Stepper>
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">First</TabsTrigger>
          <TabsTrigger value="b">Second</TabsTrigger>
        </TabsList>
        <TabsPanel value="a">A</TabsPanel>
        <TabsPanel value="b">B</TabsPanel>
      </Tabs>
      <TagGroup aria-label="Tags" items={[]} onRemove={() => {}} />
      <TagsInput aria-label="New tags" />
      <ToastProvider>
        <Toast title="Saved" onDismiss={() => {}} />
      </ToastProvider>
      <Toast title="Standalone toast" onDismiss={() => {}} />

      <UnicaProvider
        locale="fr-FR"
        messages={{
          pagination: { nextPage: 'Page suivante', previousPage: undefined },
          treeView: { emptyTree: 'Aucun document' },
        }}
      >
        <Pagination aria-label="Nested pager" pageCount={5} defaultPage={2} />
        <Pagination
          aria-label="Instance pager"
          pageCount={5}
          defaultPage={2}
          messages={{ nextPage: 'Custom next' }}
        />
        <TreeView label="Nested files" />
        <TreeView label="Instance files" messages={{ emptyTree: 'Instance empty' }} />
        <DatePicker aria-label="French date" />
        <DatePicker aria-label="English override date" locale="en-US" />
      </UnicaProvider>
    </UnicaProvider>,
  );

  // Outer provider messages across families
  expect(screen.getByRole('main', { name: 'Arbeitsbereich' })).toBeTruthy();
  expect(screen.getByText('Noch keine Einträge')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Datei wählen · Upload' })).toBeTruthy();
  expect(screen.getByText('durchsuchen')).toBeTruthy();
  expect(screen.getByText('Erneut versuchen')).toBeTruthy();
  expect(screen.getByRole('button', { name: /doc\.pdf erneut versuchen/ })).toBeTruthy();
  expect(screen.getByText('Wird entfernt…')).toBeTruthy();
  expect(screen.getByRole('listbox', { name: 'Empty list' }).parentElement?.textContent).toContain(
    'Keine Einträge',
  );
  expect(screen.getByRole('button', { name: 'Role select' }).textContent).toContain(
    'Option wählen',
  );
  expect(screen.getByRole('button', { name: 'Vorheriger Monat' })).toBeTruthy();
  expect(screen.getAllByRole('button', { name: 'Datum wählen' })).toHaveLength(3);
  expect(screen.getByRole('navigation', { name: 'Geöffnete Dokumente' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Neues Dokument' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Auswahl leeren' })).toBeTruthy();
  expect(screen.getByText('Abgeschlossen')).toBeTruthy();
  const tablist = screen.getByRole('tablist', { name: 'Sections' });
  Object.defineProperty(tablist, 'scrollWidth', { configurable: true, value: 400 });
  Object.defineProperty(tablist, 'clientWidth', { configurable: true, value: 200 });
  Object.defineProperty(tablist, 'scrollLeft', { configurable: true, value: 50 });
  fireEvent.scroll(tablist);
  expect(screen.getByRole('button', { name: 'Zurück scrollen' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Weiter scrollen' })).toBeTruthy();
  expect(screen.getByText('Keine Schlagwörter')).toBeTruthy();
  expect(screen.getByPlaceholderText('Schlagwort eingeben')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Hinzufügen' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Saved schließen' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Standalone toast schließen' })).toBeTruthy();

  // Outer pagination
  const outerPager = screen.getByRole('navigation', { name: 'Outer pager' });
  expect(within(outerPager).getByRole('button', { name: 'Vorherige Seite' })).toBeTruthy();
  expect(within(outerPager).getByRole('button', { name: 'Nächste Seite' })).toBeTruthy();
  expect(within(outerPager).getByRole('button', { name: 'Seite 1' })).toBeTruthy();

  // Nested provider merges by key (undefined does not erase outer)
  const nestedPager = screen.getByRole('navigation', { name: 'Nested pager' });
  expect(within(nestedPager).getByRole('button', { name: 'Vorherige Seite' })).toBeTruthy();
  expect(within(nestedPager).getByRole('button', { name: 'Page suivante' })).toBeTruthy();
  expect(within(nestedPager).getByRole('button', { name: 'Seite 1' })).toBeTruthy();

  // Instance prop overrides nested provider while keeping merged siblings
  const instancePager = screen.getByRole('navigation', { name: 'Instance pager' });
  expect(within(instancePager).getByRole('button', { name: 'Vorherige Seite' })).toBeTruthy();
  expect(within(instancePager).getByRole('button', { name: 'Custom next' })).toBeTruthy();
  expect(within(instancePager).getByRole('button', { name: 'Seite 1' })).toBeTruthy();

  // Nested and instance TreeView overrides
  expect(screen.getByText('Aucun document')).toBeTruthy();
  expect(screen.getByText('Instance empty')).toBeTruthy();

  // Locale inheritance from UnicaProvider into DatePicker/Calendar and instance override
  expect(screen.getByRole('textbox', { name: 'Start date' }).getAttribute('placeholder')).toBe(
    'DD.MM.YYYY',
  );
  expect(screen.getByRole('textbox', { name: 'French date' }).getAttribute('placeholder')).toBe(
    'DD/MM/YYYY',
  );
  expect(
    screen.getByRole('textbox', { name: 'English override date' }).getAttribute('placeholder'),
  ).toBe('MM/DD/YYYY');
});

it('isolates message/locale updates from unrelated leaves and preserves Fiber identity when toggling', () => {
  const Mark = defineGlyph((props) => <svg {...props} viewBox="0 0 16 16" />);
  let iconCommits = 0;
  let mounts = 0;
  let unmounts = 0;

  const IconLeaf = memo(function IconLeaf() {
    useEffect(() => {
      mounts++;
      return () => {
        unmounts++;
      };
    }, []);
    return (
      <Profiler
        id="icon"
        onRender={() => {
          iconCommits++;
        }}
      >
        <Icon icon={Mark} />
      </Profiler>
    );
  });

  function Harness({
    locale,
    messages,
  }: {
    readonly locale?: string | undefined;
    readonly messages?: UnicaMessages | undefined;
  }) {
    return (
      <UnicaProvider locale={locale} messages={messages}>
        <IconLeaf />
        <TreeView label="Tree" />
      </UnicaProvider>
    );
  }

  const { rerender, unmount } = render(<Harness />);
  expect(iconCommits).toBe(1);
  expect(screen.getByText('No documents yet')).toBeTruthy();

  rerender(<Harness locale="fr-FR" messages={{ treeView: { emptyTree: 'Vide' } }} />);
  expect(iconCommits).toBe(1);
  expect([mounts, unmounts]).toEqual([1, 0]);
  expect(screen.getByText('Vide')).toBeTruthy();

  rerender(<Harness />);
  expect(iconCommits).toBe(1);
  expect([mounts, unmounts]).toEqual([1, 0]);
  expect(screen.getByText('No documents yet')).toBeTruthy();

  unmount();
  expect([mounts, unmounts]).toEqual([1, 1]);
});

it('prevents message fan-out across unrelated families and stabilizes inline root messages literals', () => {
  const commits = {
    treeView: 0,
    pagination: 0,
    appShell: 0,
  };
  const onRender = (id: string) => {
    if (id in commits) {
      commits[id as keyof typeof commits] += 1;
    }
  };

  const TreeLeaf = memo(function TreeLeaf() {
    return (
      <Profiler id="treeView" onRender={onRender}>
        <TreeView label="Tree" />
      </Profiler>
    );
  });

  const PaginationLeaf = memo(function PaginationLeaf() {
    return (
      <Profiler id="pagination" onRender={onRender}>
        <Pagination aria-label="Pages" pageCount={3} defaultPage={2} />
      </Profiler>
    );
  });

  const ShellLeaf = memo(function ShellLeaf() {
    return (
      <Profiler id="appShell" onRender={onRender}>
        <AppShell>
          <AppShellStage>Body</AppShellStage>
        </AppShell>
      </Profiler>
    );
  });

  function Harness({
    tick,
    treeEmpty,
    nextPage,
    canvasLabel,
  }: {
    readonly tick: number;
    readonly treeEmpty: string;
    readonly nextPage: string;
    readonly canvasLabel: string;
  }) {
    return (
      <UnicaProvider
        messages={{
          treeView: { emptyTree: treeEmpty },
          pagination: { nextPage },
          appShell: { canvas: canvasLabel },
        }}
      >
        <span data-tick={tick} />
        <TreeLeaf />
        <PaginationLeaf />
        <ShellLeaf />
      </UnicaProvider>
    );
  }

  const { rerender } = render(
    <Harness tick={1} treeEmpty="Empty tree" nextPage="Next page" canvasLabel="Main canvas" />,
  );
  const baseline = { ...commits };
  expect(baseline.treeView).toBe(1);
  expect(baseline.pagination).toBe(1);
  expect(baseline.appShell).toBeGreaterThanOrEqual(1);

  // Equivalent inline root `messages` literal must cause 0 re-renders across all message families.
  rerender(
    <Harness tick={2} treeEmpty="Empty tree" nextPage="Next page" canvasLabel="Main canvas" />,
  );
  expect(commits).toEqual(baseline);

  // Changing ONLY `pagination` must re-render PaginationLeaf and ZERO other family consumers.
  rerender(
    <Harness tick={3} treeEmpty="Empty tree" nextPage="Forward" canvasLabel="Main canvas" />,
  );
  expect(commits.pagination).toBe(baseline.pagination + 1);
  expect(commits.treeView).toBe(baseline.treeView);
  expect(commits.appShell).toBe(baseline.appShell);
  expect(screen.getByRole('button', { name: 'Forward' })).toBeTruthy();

  // Changing ONLY `treeView` must re-render TreeLeaf and ZERO other family consumers.
  rerender(<Harness tick={4} treeEmpty="No files" nextPage="Forward" canvasLabel="Main canvas" />);
  expect(commits.treeView).toBe(baseline.treeView + 1);
  expect(commits.pagination).toBe(baseline.pagination + 1);
  expect(commits.appShell).toBe(baseline.appShell);
  expect(screen.getByText('No files')).toBeTruthy();
});

it('synchronizes auto-hide scrollbars via UnicaProvider and getUnicaRootProps with ref-counted cleanup and zero idle rAF', () => {
  vi.useFakeTimers();
  const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

  expect(getUnicaRootProps({ theme: 'frost-dark' })).toEqual({ 'data-theme': 'frost-dark' });
  expect(getUnicaRootProps({ theme: 'frost-dark', scrollbars: 'auto-hide' })).toEqual({
    'data-theme': 'frost-dark',
    'data-unica-scrollbars': 'auto-hide',
  });
  expect(getUnicaRootProps({ theme: 'frost-dark', scrollbars: 'always' })).toEqual({
    'data-theme': 'frost-dark',
    'data-unica-scrollbars': 'always',
  });

  const { unmount } = render(
    <UnicaProvider scrollbars="auto-hide">
      <div className="unica-scrollbar" data-testid="managed-scroller" />
      <div
        className="unica-scrollbar"
        data-unica-scrollbar="always"
        data-testid="pinned-scroller"
      />
      <div data-unica-scrollbars="always">
        <div className="unica-scrollbar" data-testid="subtree-pinned-scroller" />
      </div>
    </UnicaProvider>,
  );

  expect(document.documentElement.getAttribute('data-unica-scrollbars')).toBe('auto-hide');

  const managed = screen.getByTestId('managed-scroller');
  const pinned = screen.getByTestId('pinned-scroller');
  const subtreePinned = screen.getByTestId('subtree-pinned-scroller');

  fireEvent.scroll(managed);
  fireEvent.scroll(pinned);
  fireEvent.scroll(subtreePinned);
  expect(managed.style.getPropertyValue('--_scrollbar-activity')).toBe('1');
  expect(pinned.style.getPropertyValue('--_scrollbar-activity')).toBe('');
  expect(subtreePinned.style.getPropertyValue('--_scrollbar-activity')).toBe('');

  // During the 1.4s idle hold, zero rAF frames should be scheduled.
  vi.advanceTimersByTime(1000);
  expect(rafSpy).not.toHaveBeenCalled();

  // After the idle hold (1.4s) + fade duration (220ms) complete, fade settles cleanly.
  vi.advanceTimersByTime(1000);
  const settledCalls = rafSpy.mock.calls.length;
  expect(settledCalls).toBeGreaterThan(0);
  expect(managed.style.getPropertyValue('--_scrollbar-activity')).toBe('');

  // Zero further rAF frames once idle and hidden.
  vi.advanceTimersByTime(2000);
  expect(rafSpy.mock.calls.length).toBe(settledCalls);

  unmount();
  expect(document.documentElement.hasAttribute('data-unica-scrollbars')).toBe(false);
  expect(managed.style.getPropertyValue('--_scrollbar-activity')).toBe('');
  rafSpy.mockRestore();
  vi.useRealTimers();
});

it('samples a burst of pointer moves once per interval and cancels pending work', () => {
  vi.useFakeTimers();
  const { unmount } = render(
    <UnicaProvider scrollbars="auto-hide">
      <div className="unica-scrollbar" data-testid="owner" style={{ overflowY: 'auto' }} />
    </UnicaProvider>,
  );
  try {
    const owner = screen.getByTestId('owner');
    Object.defineProperties(owner, {
      scrollHeight: { value: 200 },
      clientHeight: { value: 80 },
      offsetHeight: { value: 80 },
      clientWidth: { value: 100 },
      offsetWidth: { value: 100 },
    });
    const bounds = vi
      .spyOn(owner, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, 0, 100, 80));
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    const move = (target: HTMLElement, x: number, pointerType = 'mouse') =>
      fireEvent.pointerMove(target, { pointerType, clientX: x, clientY: 20 });

    move(owner, 50);
    for (let x = 51; x <= 95; x += 1) {
      move(owner, x);
    }
    expect(bounds).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60);
    expect(bounds).toHaveBeenCalledTimes(2);
    expect(owner.style.getPropertyValue('--_scrollbar-activity')).toBe('1');
    expect(raf).not.toHaveBeenCalled();

    // Discard the pending target if it moved to another document or was detached.
    for (const adopted of [false, true]) {
      const child = owner.appendChild(document.createElement('span'));
      move(child, 50);
      move(child, 95);
      if (adopted) {
        const other = document.implementation.createHTMLDocument();
        other.body.appendChild(child);
      } else {
        child.remove();
      }
      bounds.mockClear();
      vi.advanceTimersByTime(60);
      expect(bounds).not.toHaveBeenCalled();
    }

    fireEvent.pointerDown(owner, { pointerType: 'mouse', clientX: 95, clientY: 20 });
    bounds.mockClear();
    move(owner, 95);
    vi.advanceTimersByTime(60);
    expect(bounds).not.toHaveBeenCalled();
    fireEvent.pointerUp(owner);
    move(owner, 95, 'touch');
    expect(bounds).not.toHaveBeenCalled();

    move(owner, 50);
    move(owner, 95);
    owner.setAttribute('data-unica-scrollbar', 'always');
    bounds.mockClear();
    vi.advanceTimersByTime(60);
    expect(bounds).not.toHaveBeenCalled();

    owner.removeAttribute('data-unica-scrollbar');
    move(owner, 50);
    move(owner, 95);
    unmount();
    bounds.mockClear();
    vi.advanceTimersByTime(2000);
    expect(bounds).not.toHaveBeenCalled();
    expect(raf).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
    vi.useRealTimers();
  }
});

it.each(['ltr', 'rtl'] as const)(
  'uses the computed %s edge for an overlay scrollbar with no reserved gutter',
  (direction) => {
    vi.useFakeTimers();
    try {
      render(
        <UnicaProvider scrollbars="auto-hide">
          <section
            className="unica-scrollbar"
            data-testid="owner"
            style={{ direction, overflowY: 'auto' }}
          />
        </UnicaProvider>,
      );
      const owner = screen.getByTestId('owner');
      Object.defineProperties(owner, {
        scrollHeight: { value: 220 },
        clientHeight: { value: 100 },
        offsetHeight: { value: 100 },
        clientWidth: { value: 200 },
        offsetWidth: { value: 200 },
      });
      vi.spyOn(owner, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, 40, 200, 100));
      const at = (x: number) =>
        fireEvent.pointerMove(owner, { pointerType: 'mouse', clientX: x, clientY: 90 });
      const styles = vi.spyOn(window, 'getComputedStyle');
      at(130);
      expect(styles).not.toHaveBeenCalled();
      at(direction === 'ltr' ? 35 : 225);
      vi.advanceTimersByTime(60);
      expect(owner.style.getPropertyValue('--_scrollbar-activity')).toBe('');
      at(direction === 'ltr' ? 225 : 35);
      vi.advanceTimersByTime(60);
      expect(owner.style.getPropertyValue('--_scrollbar-activity')).toBe('1');
    } finally {
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  },
);

it('restores the document mode after the last root and isolates nested opt-ins', () => {
  const root = document.documentElement;
  root.setAttribute('data-unica-scrollbars', 'always');
  const nested = render(
    <UnicaProvider>
      <UnicaProvider scrollbars="auto-hide">
        <main {...getUnicaRootProps({ scrollbars: 'auto-hide' })}>Local logs</main>
      </UnicaProvider>
    </UnicaProvider>,
  );
  expect(root.getAttribute('data-unica-scrollbars')).toBe('always');
  const first = render(<UnicaProvider scrollbars="auto-hide">Page logs</UnicaProvider>);
  const second = render(<UnicaProvider scrollbars="auto-hide">Another root</UnicaProvider>);
  expect(root.getAttribute('data-unica-scrollbars')).toBe('auto-hide');
  first.unmount();
  expect(root.getAttribute('data-unica-scrollbars')).toBe('auto-hide');
  second.rerender(<UnicaProvider scrollbars="always">Another root</UnicaProvider>);
  expect(root.getAttribute('data-unica-scrollbars')).toBe('always');
  second.unmount();
  nested.unmount();
  expect(root.getAttribute('data-unica-scrollbars')).toBe('always');
  root.removeAttribute('data-unica-scrollbars');
});
