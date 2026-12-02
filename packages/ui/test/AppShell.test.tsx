import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
} from '../src/index.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('forwards refs and attributes to the public parts and resolves a localized skip in its own frame', () => {
  const shell = createRef<HTMLDivElement>();
  const top = createRef<HTMLElement>();
  const rail = createRef<HTMLElement>();
  const stage = createRef<HTMLDivElement>();
  const aside = createRef<HTMLElement>();
  const canvas = createRef<HTMLElement>();
  const header = createRef<HTMLDivElement>();
  const subbar = createRef<HTMLDivElement>();

  const { unmount } = render(
    <main>
      <AppShell
        ref={shell}
        aria-label="Workspace"
        topRail={
          <AppShellTopRail ref={top} data-published="today" actions={<button>Publish</button>}>
            Notebook
          </AppShellTopRail>
        }
        leftRail={
          <AppShellLeftRail ref={rail} aria-label="Destinations">
            {(mode) => <a href="/home">{mode}</a>}
          </AppShellLeftRail>
        }
        messages={{ skipToContent: 'Skip to notebook' }}
      >
        <AppShellStage
          ref={stage}
          canvasRef={canvas}
          canvasAs="section"
          canvasLabel="Notes canvas"
          inspector={
            <AppShellAside ref={aside} title="Properties" footer="Saved">
              Draft
            </AppShellAside>
          }
          header={
            <AppShellHeader ref={header} actions={<button>Share</button>}>
              Notes
            </AppShellHeader>
          }
          subbar={<AppShellSubbar ref={subbar}>Filter</AppShellSubbar>}
        >
          Reading
        </AppShellStage>
      </AppShell>
      <AppShell>
        <AppShellStage canvasAs="section" canvasLabel="Other workspace">
          Other
        </AppShellStage>
      </AppShell>
    </main>,
  );

  expect(shell.current?.getAttribute('aria-label')).toBe('Workspace');
  expect(top.current?.tagName).toBe('HEADER');
  expect(top.current?.dataset.published).toBe('today');
  expect(top.current?.contains(screen.getByRole('button', { name: 'Publish' }))).toBe(true);
  expect(rail.current).toBe(screen.getByRole('navigation', { name: 'Destinations' }));
  expect(within(rail.current!).getByRole('link').textContent).toBe('rail');
  expect(aside.current?.tagName).toBe('ASIDE');
  expect(aside.current?.textContent).toContain('Saved');
  expect(stage.current?.tagName).toBe('DIV');
  expect(stage.current?.contains(canvas.current)).toBe(true);
  expect(header.current?.contains(screen.getByRole('button', { name: 'Share' }))).toBe(true);
  expect(subbar.current?.textContent).toBe('Filter');

  const skip = screen.getByRole('link', { name: 'Skip to notebook' });
  expect(skip.getAttribute('href')).toBe(`#${canvas.current?.id}`);
  fireEvent.click(skip);
  expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Notes canvas' }));

  unmount();
  for (const ref of [shell, top, rail, stage, aside, canvas, header, subbar]) {
    expect(ref.current).toBeNull();
  }
});

it('proposes dock changes once and reports a new presentation only after the owner commits it', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  const request = vi.fn();
  const shown = vi.fn();
  const example = (collapsed: boolean) => (
    <AppShell>
      <AppShellStage
        inspectorCollapsed={collapsed}
        onInspectorCollapsedChange={request}
        inspector={
          <AppShellAside title="Properties" onPresentationChange={shown}>
            Release
          </AppShellAside>
        }
      >
        Notes
      </AppShellStage>
    </AppShell>
  );
  const { rerender } = render(example(false));
  const hide = screen.getByRole('button', { name: 'Hide inspector' });
  fireEvent.click(hide);
  expect(request.mock.calls).toEqual([[true]]);
  expect(hide.getAttribute('aria-expanded')).toBe('true');
  expect(shown.mock.calls).toEqual([['dock-open']]);

  rerender(example(true));
  expect(screen.getByRole('button', { name: 'Show inspector' }).getAttribute('aria-expanded')).toBe(
    'false',
  );
  expect(shown.mock.calls).toEqual([['dock-open'], ['dock-collapsed']]);
  rerender(example(true));
  expect(shown).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenCalledTimes(1);
});
