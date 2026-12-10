// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
} from '../src/index.js';

it('renders one copy of each editor in document flow before the shell is measured', () => {
  const change = vi.fn();
  const html = renderToString(
    <form>
      <AppShell
        topRail={<AppShellTopRail actions={<button>Publish</button>}>Work</AppShellTopRail>}
        leftRail={
          <AppShellLeftRail aria-label="Destinations">
            <a href="/home">Home</a>
          </AppShellLeftRail>
        }
      >
        <AppShellStage
          header={<AppShellHeader>Notebook</AppShellHeader>}
          subbar={<AppShellSubbar>Filters</AppShellSubbar>}
          inspector={
            <AppShellAside title="Properties" onPresentationChange={change}>
              <input aria-label="Draft" name="draft" defaultValue="Unsent" />
            </AppShellAside>
          }
        >
          <h1>Notes</h1>
        </AppShellStage>
      </AppShell>
    </form>,
  );

  expect(change).not.toHaveBeenCalled();
  expect(html.match(/<header\b/g)).toHaveLength(1);
  expect(html.match(/<main\b/g)).toHaveLength(1);
  expect(html.match(/name="draft"/g)).toHaveLength(1);
  expect(html.match(/href="\/home"/g)).toHaveLength(1);
  expect(html).toMatch(/<aside\b[^>]*>[\s\S]*name="draft"[\s\S]*<\/aside>/);
  expect(html).not.toMatch(/<dialog\b[^>]*\bopen(?:=""|[\s>])/);
  expect(html).not.toMatch(/<dialog\b[^>]*>(?:(?!<\/dialog>)[\s\S])*name="draft"/);
});

it('links each skip target to its own canvas, including shells nested in a page main', () => {
  const html = renderToString(
    <main>
      {['Editor', 'Preview'].map((name) => (
        <AppShell key={name}>
          <AppShellStage canvasAs="section" canvasLabel={name}>
            {name}
          </AppShellStage>
        </AppShell>
      ))}
    </main>,
  );

  expect(html.match(/<main\b/g)).toHaveLength(1);
  const links = [...html.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id);
  expect(links).toHaveLength(2);
  expect(new Set(links).size).toBe(2);
  const sections = html.match(/<section\b[^>]+>/g) ?? [];
  for (const [index, label] of ['Editor', 'Preview'].entries()) {
    expect(sections[index]).toContain(`id="${links[index]}"`);
    expect(sections[index]).toContain(`aria-label="${label}"`);
    expect(sections[index]).toMatch(/tabindex="-1"/i);
  }
  expect(html).not.toContain('aria-haspopup="dialog"');
});

it('keeps the dock control when conditional JSX omits the header', () => {
  const html = renderToString(
    <AppShell>
      <AppShellStage
        header={false}
        navigation={<AppShellAside title="Contents">Sections</AppShellAside>}
      >
        Article
      </AppShellStage>
    </AppShell>,
  );
  expect(html).toContain('aria-label="Hide navigation"');
});

it('renders floating header markers and resizable separator attributes cleanly during SSR', () => {
  const html = renderToString(
    <AppShell scrollMode="contained">
      <AppShellStage
        floatingHeader
        navigationResizable
        defaultNavigationWidth={280}
        header={<AppShellHeader>Document</AppShellHeader>}
        navigation={
          <AppShellAside floatingHeader title="Explorer">
            Items
          </AppShellAside>
        }
      >
        Content
      </AppShellStage>
    </AppShell>,
  );

  expect(html).toContain('data-unica-app-shell-floating-header=""');
  expect(html).toContain('role="separator"');
  expect(html).toContain('aria-label="Resize navigation"');
  expect(html).toContain('aria-valuenow="280"');
});
