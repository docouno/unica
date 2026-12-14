import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { getDefaultView } from '../src/core/dom.js';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellRailItem,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
  Avatar,
  Icon,
  defineGlyph,
} from '../src/index.js';

const testGlyph = defineGlyph((props) => <svg {...props} viewBox="0 0 16 16" />);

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

it('syncs navigation slot presence without a 1-frame jump on route transitions', async () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  const frame = (hasNav: boolean) => (
    <AppShell
      leftRail={
        <AppShellLeftRail aria-label="Workspaces">
          <AppShellRailItem
            leading={<Icon icon={testGlyph} usage="slot" size="m" />}
            label="Home"
            active
          />
        </AppShellLeftRail>
      }
    >
      <AppShellStage
        header={<AppShellHeader>Overview</AppShellHeader>}
        navigation={hasNav ? <AppShellAside title="Explorer">Files</AppShellAside> : undefined}
      >
        Canvas
      </AppShellStage>
    </AppShell>
  );

  const { container, rerender } = render(frame(true));
  const dock = (): HTMLDivElement =>
    container.querySelector<HTMLDivElement>(
      '[data-unica-app-shell-side="navigation"] > .unica-app-shell-dock',
    )!;

  expect(dock().hidden).toBe(false);
  expect(dock().hasAttribute('data-unica-app-shell-dock-animated')).toBe(false);

  // Route away from aside (Panel stays mounted because leftRail is present).
  rerender(frame(false));
  expect(dock().hidden).toBe(true);
  expect(dock().hasAttribute('data-unica-app-shell-dock-animated')).toBe(false);

  // Allow any queued MutationObserver callbacks on the emptied host to run.
  await act(async () => {
    await Promise.resolve();
  });

  // Route back to a page with navigation: dock must appear synchronously on render 1 without animating.
  rerender(frame(true));
  expect(dock().hidden).toBe(false);
  expect(dock().hasAttribute('data-unica-app-shell-dock-animated')).toBe(false);
});

it('uses inert and transition attributes only on manual desktop collapse toggles', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  const { container } = render(
    <AppShell>
      <AppShellStage
        defaultNavigationCollapsed
        header={<AppShellHeader>Document</AppShellHeader>}
        navigation={
          <AppShellAside title="Explorer">
            <button type="button">Outline item</button>
          </AppShellAside>
        }
      >
        Body
      </AppShellStage>
    </AppShell>,
  );

  const dock = container.querySelector<HTMLDivElement>(
    '[data-unica-app-shell-side="navigation"] > .unica-app-shell-dock',
  )!;

  // Initial collapsed mount: not display:none hidden, inert, aria-hidden, and zero transition.
  expect(dock.hidden).toBe(false);
  expect(dock.hasAttribute('inert')).toBe(true);
  expect(dock.getAttribute('aria-hidden')).toBe('true');
  expect(dock.hasAttribute('data-unica-app-shell-dock-collapsed')).toBe(true);
  expect(dock.hasAttribute('data-unica-app-shell-dock-animated')).toBe(false);

  // Manual expand enables smooth transition and restores interactivity.
  fireEvent.click(screen.getByRole('button', { name: 'Show navigation' }));
  expect(dock.hidden).toBe(false);
  expect(dock.hasAttribute('inert')).toBe(false);
  expect(dock.getAttribute('aria-hidden')).toBeNull();
  expect(dock.hasAttribute('data-unica-app-shell-dock-collapsed')).toBe(false);
  expect(dock.hasAttribute('data-unica-app-shell-dock-animated')).toBe(true);

  // Manual collapse re-enables inert + aria-hidden while keeping transition active.
  fireEvent.click(screen.getByRole('button', { name: 'Hide navigation' }));
  expect(dock.hidden).toBe(false);
  expect(dock.hasAttribute('inert')).toBe(true);
  expect(dock.getAttribute('aria-hidden')).toBe('true');
  expect(dock.hasAttribute('data-unica-app-shell-dock-collapsed')).toBe(true);
  expect(dock.hasAttribute('data-unica-app-shell-dock-animated')).toBe(true);
});

it('tracks scroll progress into --_shell-scroll-lift for floating stage and aside headers', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  const view = getDefaultView(document)!;
  const rafCallbacks: FrameRequestCallback[] = [];
  vi.spyOn(view, 'requestAnimationFrame').mockImplementation((cb) => {
    rafCallbacks.push(cb);
    return rafCallbacks.length;
  });
  vi.spyOn(view, 'cancelAnimationFrame').mockImplementation(() => {});

  const flushRaf = (): void => {
    while (rafCallbacks.length > 0) {
      rafCallbacks.shift()!(16);
    }
  };

  const { container, rerender } = render(
    <AppShell scrollMode="contained">
      <AppShellStage
        floatingHeader
        header={<AppShellHeader>Document</AppShellHeader>}
        navigation={
          <AppShellAside floatingHeader title="Explorer">
            Tree
          </AppShellAside>
        }
      >
        Article
      </AppShellStage>
    </AppShell>,
  );

  const stageHeader = container.querySelector<HTMLDivElement>('.unica-app-shell-header')!;
  const asideHeader = container.querySelector<HTMLDivElement>('.unica-app-shell-aside-header')!;
  const canvas = container.querySelector<HTMLElement>('.unica-app-shell-main')!;
  const asideBody = container.querySelector<HTMLDivElement>('.unica-app-shell-aside-body')!;

  expect(stageHeader.hasAttribute('data-unica-app-shell-floating-header')).toBe(true);
  expect(asideHeader.hasAttribute('data-unica-app-shell-floating-header')).toBe(true);
  expect(stageHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('0');
  expect(asideHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('0');

  Object.defineProperty(canvas, 'scrollTop', { configurable: true, writable: true, value: 14 });
  fireEvent.scroll(canvas);
  flushRaf();
  expect(stageHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('0.500');

  canvas.scrollTop = 60;
  fireEvent.scroll(canvas);
  flushRaf();
  expect(stageHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('1');

  canvas.scrollTop = 0;
  fireEvent.scroll(canvas);
  flushRaf();
  expect(stageHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('0');

  Object.defineProperty(asideBody, 'scrollTop', { configurable: true, writable: true, value: 7 });
  fireEvent.scroll(asideBody);
  flushRaf();
  expect(asideHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('0.250');

  asideBody.scrollTop = 28;
  fireEvent.scroll(asideBody);
  flushRaf();
  expect(asideHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('1');

  // Both document-mode headers follow the stage relative to the viewport.
  rerender(
    <AppShell scrollMode="document">
      <AppShellStage
        floatingHeader
        header={<AppShellHeader>Document</AppShellHeader>}
        navigation={
          <AppShellAside floatingHeader title="Explorer">
            Tree
          </AppShellAside>
        }
      >
        Article
      </AppShellStage>
    </AppShell>,
  );
  const docAsideHeader = container.querySelector<HTMLDivElement>('.unica-app-shell-aside-header')!;
  const stage = container.querySelector<HTMLElement>('.unica-app-shell-stage')!;
  vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -14, 1200, 900));
  fireEvent.scroll(view);
  flushRaf();
  expect(stageHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('0.500');
  expect(docAsideHeader.style.getPropertyValue('--_shell-scroll-lift')).toBe('0.500');
});

it('supports pointer drag, RTL-aware keyboard stepping, clamping, and double-click reset on resizable asides', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  const onNavWidth = vi.fn();
  const onInspWidth = vi.fn();

  const { container, unmount } = render(
    <AppShell>
      <AppShellStage
        header={<AppShellHeader>Workspace</AppShellHeader>}
        navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
        navigationResizable
        defaultNavigationWidth={260}
        navigationMinWidth={200}
        navigationMaxWidth={360}
        onNavigationWidthChange={onNavWidth}
        inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
        inspectorResizable
        inspectorWidth={300}
        inspectorMinWidth={240}
        inspectorMaxWidth={400}
        onInspectorWidthChange={onInspWidth}
      >
        Canvas
      </AppShellStage>
    </AppShell>,
  );

  const navHandle = screen.getByRole('separator', { name: 'Resize navigation' });
  const inspHandle = screen.getByRole('separator', { name: 'Resize inspector' });
  const navDock = container.querySelector<HTMLDivElement>(
    '[data-unica-app-shell-side="navigation"] > .unica-app-shell-dock',
  )!;

  expect(navHandle.getAttribute('aria-orientation')).toBe('vertical');
  expect(navHandle.getAttribute('aria-valuemin')).toBe('200');
  expect(navHandle.getAttribute('aria-valuemax')).toBe('360');
  expect(navHandle.getAttribute('aria-valuenow')).toBe('260');
  expect(navHandle.tabIndex).toBe(0);
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('260px');

  // Pointer drag updates uncontrolled navigation width in real time and clamps at max.
  fireEvent.pointerDown(navHandle, { button: 0, clientX: 260, pointerId: 1 });
  expect(navHandle.hasAttribute('data-unica-app-shell-resizing')).toBe(true);
  fireEvent.pointerMove(navHandle, { clientX: 310, pointerId: 1 });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('310px');
  expect(navHandle.getAttribute('aria-valuenow')).toBe('310');
  fireEvent.pointerMove(navHandle, { clientX: 600, pointerId: 1 });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('360px');
  fireEvent.pointerUp(navHandle, { pointerId: 1 });
  expect(navHandle.hasAttribute('data-unica-app-shell-resizing')).toBe(false);

  // Keyboard stepping (16px, Shift 48px, Home/End) and double-click reset.
  fireEvent.keyDown(navHandle, { key: 'ArrowLeft' });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('344px');
  fireEvent.keyDown(navHandle, { key: 'ArrowLeft', shiftKey: true });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('296px');
  fireEvent.keyDown(navHandle, { key: 'Home' });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('200px');
  fireEvent.keyDown(navHandle, { key: 'End' });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('360px');
  fireEvent.doubleClick(navHandle);
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('260px');
  expect(onNavWidth).toHaveBeenCalledWith(260, { source: 'reset', min: 200, max: 360 });

  // Controlled inspector reports proposals (ArrowLeft grows inspector in LTR) without mutating width directly.
  fireEvent.keyDown(inspHandle, { key: 'ArrowLeft' });
  expect(onInspWidth).toHaveBeenLastCalledWith(316, { source: 'keyboard', min: 240, max: 400 });
  expect(inspHandle.getAttribute('aria-valuenow')).toBe('300');
  fireEvent.keyDown(inspHandle, { key: 'ArrowRight' });
  expect(onInspWidth).toHaveBeenLastCalledWith(284, { source: 'keyboard', min: 240, max: 400 });
  fireEvent.doubleClick(inspHandle);
  expect(onInspWidth).toHaveBeenLastCalledWith(296, { source: 'reset', min: 240, max: 400 });

  // RTL reverses ArrowLeft/ArrowRight growth direction for both panels.
  const rtlSpy = vi.spyOn(getDefaultView(document)!, 'getComputedStyle').mockReturnValue({
    direction: 'rtl',
  } as CSSStyleDeclaration);

  fireEvent.keyDown(navHandle, { key: 'ArrowLeft' });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('276px');
  fireEvent.keyDown(inspHandle, { key: 'ArrowRight' });
  expect(onInspWidth).toHaveBeenLastCalledWith(316, { source: 'keyboard', min: 240, max: 400 });
  rtlSpy.mockRestore();

  unmount();

  // Collapsing the dock hides its resize handle (separate mount keeps authority clean).
  render(
    <AppShell>
      <AppShellStage
        header={<AppShellHeader>Workspace</AppShellHeader>}
        navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
        navigationCollapsed
        navigationResizable
      >
        Canvas
      </AppShellStage>
    </AppShell>,
  );
  expect(screen.queryByRole('separator', { name: 'Resize navigation' })).toBeNull();
});

it('clamps resizable dock widths and aria-valuemax dynamically on viewport shrink and opposite-dock growth without mutating preferred width', () => {
  const view = getDefaultView(document)!;
  let shellWidth = 1200;
  let stageWidth = 1200;
  const observers: { callback: ResizeObserverCallback; targets: Set<Element> }[] = [];

  const OriginalResizeObserver = view.ResizeObserver;
  class MockResizeObserver {
    private readonly entry: { callback: ResizeObserverCallback; targets: Set<Element> };
    constructor(callback: ResizeObserverCallback) {
      this.entry = { callback, targets: new Set() };
      observers.push(this.entry);
    }
    observe(target: Element): void {
      this.entry.targets.add(target);
    }
    unobserve(target: Element): void {
      this.entry.targets.delete(target);
    }
    disconnect(): void {
      this.entry.targets.clear();
    }
  }
  Object.defineProperty(view, 'ResizeObserver', {
    configurable: true,
    writable: true,
    value: MockResizeObserver,
  });

  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
    if (this.classList.contains('unica-app-shell-stage')) {
      return stageWidth;
    }
    return shellWidth;
  });

  const fireResize = (): void => {
    act(() => {
      for (const observer of observers) {
        if (observer.targets.size > 0) {
          observer.callback([], {} as ResizeObserver);
        }
      }
    });
  };

  try {
    const { container, rerender } = render(
      <AppShell>
        <AppShellStage
          header={<AppShellHeader>Workspace</AppShellHeader>}
          navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
          navigationResizable
          defaultNavigationWidth={360}
          navigationMinWidth={200}
          navigationMaxWidth={420}
          inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
          inspectorResizable
          inspectorWidth={400}
          inspectorMinWidth={240}
          inspectorMaxWidth={480}
        >
          Canvas
        </AppShellStage>
      </AppShell>,
    );

    const navHandle = screen.getByRole('separator', { name: 'Resize navigation' });
    const inspHandle = screen.getByRole('separator', { name: 'Resize inspector' });
    const navDock = container.querySelector<HTMLDivElement>(
      '[data-unica-app-shell-side="navigation"] > .unica-app-shell-dock',
    )!;
    const inspDock = container.querySelector<HTMLDivElement>(
      '[data-unica-app-shell-side="inspector"] > .unica-app-shell-dock',
    )!;

    expect(navDock.style.getPropertyValue('--_panel-width')).toBe('360px');
    expect(inspDock.style.getPropertyValue('--_panel-width')).toBe('400px');
    expect(navHandle.getAttribute('aria-valuemax')).toBe('420');
    expect(inspHandle.getAttribute('aria-valuemax')).toBe('480');

    // Shrink stage to 900px (while shell stays wide so both docks stay open): available budget = 900 - 240 = 660.
    stageWidth = 900;
    fireResize();

    const clampedNav = Number(navHandle.getAttribute('aria-valuenow'));
    const clampedInsp = Number(inspHandle.getAttribute('aria-valuenow'));
    expect(clampedNav + clampedInsp).toBeLessThanOrEqual(660);
    expect(clampedNav).toBeLessThan(360);
    expect(clampedInsp).toBeLessThan(400);
    expect(navDock.style.getPropertyValue('--_panel-width')).toBe(`${clampedNav}px`);
    expect(inspDock.style.getPropertyValue('--_panel-width')).toBe(`${clampedInsp}px`);
    // aria-valuemax tracks the live effective bound so End matches announced max.
    expect(navHandle.getAttribute('aria-valuemax')).toBe(String(clampedNav));
    expect(inspHandle.getAttribute('aria-valuemax')).toBe(String(clampedInsp));

    // Widen stage back to 1200px: user's preferred widths return intact without mutation.
    stageWidth = 1200;
    fireResize();
    expect(navDock.style.getPropertyValue('--_panel-width')).toBe('360px');
    expect(inspDock.style.getPropertyValue('--_panel-width')).toBe('400px');

    // At stageWidth = 1000px, expanding inspector reduces navigation's effective aria-valuemax.
    stageWidth = 1000;
    fireResize();
    rerender(
      <AppShell>
        <AppShellStage
          header={<AppShellHeader>Workspace</AppShellHeader>}
          navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
          navigationResizable
          defaultNavigationWidth={360}
          navigationMinWidth={200}
          navigationMaxWidth={420}
          inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
          inspectorResizable
          inspectorWidth={460}
          inspectorMinWidth={240}
          inspectorMaxWidth={480}
        >
          Canvas
        </AppShellStage>
      </AppShell>,
    );
    const navVal = Number(navHandle.getAttribute('aria-valuenow'));
    const inspVal = Number(inspHandle.getAttribute('aria-valuenow'));
    expect(navVal + inspVal).toBeLessThanOrEqual(760);
    expect(Number(navHandle.getAttribute('aria-valuemax'))).toBe(1000 - inspVal - 240);
    fireEvent.keyDown(navHandle, { key: 'End' });
    expect(navHandle.getAttribute('aria-valuenow')).toBe(navHandle.getAttribute('aria-valuemax'));
  } finally {
    shellWidth = 1200;
    Object.defineProperty(view, 'ResizeObserver', {
      configurable: true,
      writable: true,
      value: OriginalResizeObserver,
    });
  }
});

it('guards ResizeHandle against multi-pointer clobbering and clears resizing state on mid-drag unmount', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);

  const renderShell = (resizable: boolean) => (
    <AppShell>
      <AppShellStage
        header={<AppShellHeader>Workspace</AppShellHeader>}
        navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
        navigationResizable={resizable}
        defaultNavigationWidth={260}
        navigationMinWidth={200}
        navigationMaxWidth={380}
      >
        Canvas
      </AppShellStage>
    </AppShell>
  );

  const { container, rerender } = render(renderShell(true));
  const navHandle = screen.getByRole('separator', { name: 'Resize navigation' });
  const navDock = container.querySelector<HTMLDivElement>(
    '[data-unica-app-shell-side="navigation"] > .unica-app-shell-dock',
  )!;

  // Start drag with pointer 1.
  fireEvent.pointerDown(navHandle, { button: 0, clientX: 260, pointerId: 1 });
  expect(navDock.hasAttribute('data-unica-app-shell-resizing')).toBe(true);

  // Second pointer must not clobber active drag capture.
  fireEvent.pointerDown(navHandle, { button: 0, clientX: 500, pointerId: 2 });
  fireEvent.pointerMove(navHandle, { clientX: 600, pointerId: 2 });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('260px');

  // Pointer 1 still owns the drag cleanly.
  fireEvent.pointerMove(navHandle, { clientX: 300, pointerId: 1 });
  expect(navDock.style.getPropertyValue('--_panel-width')).toBe('300px');

  // Unmounting the handle mid-drag clears resizing state immediately.
  rerender(renderShell(false));
  expect(screen.queryByRole('separator', { name: 'Resize navigation' })).toBeNull();
  expect(navDock.hasAttribute('data-unica-app-shell-resizing')).toBe(false);

  // Re-enabling resize starts cleanly in non-resizing state.
  rerender(renderShell(true));
  expect(navDock.hasAttribute('data-unica-app-shell-resizing')).toBe(false);
  expect(
    screen
      .getByRole('separator', { name: 'Resize navigation' })
      .hasAttribute('data-unica-app-shell-resizing'),
  ).toBe(false);
});

it('keeps mobile triggers reachable, avoids phantom floating-header offset, and recovers focus to canvas when a custom header is supplied', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640);
  const { container, unmount } = render(
    <AppShell scrollMode="contained">
      <AppShellStage
        floatingHeader
        header={<div className="custom-workspace-header">Custom bar</div>}
        navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
      >
        Body
      </AppShellStage>
    </AppShell>,
  );

  // Compact mode with non-AppShellHeader custom header still renders mobile bar triggers.
  const mobileBar = container.querySelector<HTMLDivElement>('.unica-app-shell-mobile-bar');
  expect(mobileBar).not.toBeNull();
  expect(within(mobileBar!).getByRole('button', { name: 'Navigation' })).toBeTruthy();
  expect(
    container
      .querySelector('.unica-app-shell-canvas')
      ?.hasAttribute('data-unica-app-shell-floating-header'),
  ).toBe(false);
  unmount();

  // Desktop mode with custom header: no phantom floating header marker, and collapsing a focused dock recovers focus to canvas.
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);

  const renderDesktop = (collapsed: boolean) => (
    <AppShell scrollMode="contained">
      <AppShellStage
        floatingHeader
        navigationCollapsed={collapsed}
        header={<div className="custom-workspace-header">Custom desktop bar</div>}
        navigation={
          <AppShellAside title="Explorer">
            <button type="button">Outline node</button>
          </AppShellAside>
        }
      >
        Body
      </AppShellStage>
    </AppShell>
  );

  const desktop = render(renderDesktop(false));
  const canvas = desktop.container.querySelector<HTMLElement>('.unica-app-shell-main')!;
  expect(
    desktop.container
      .querySelector('.unica-app-shell-canvas')
      ?.hasAttribute('data-unica-app-shell-floating-header'),
  ).toBe(false);

  const outlineButton = screen.getByRole('button', { name: 'Outline node' });
  outlineButton.focus();
  expect(document.activeElement).toBe(outlineButton);

  desktop.rerender(renderDesktop(true));
  expect(document.activeElement).toBe(canvas);
});

it('adapts AppShellRailItem across rail and navigation modes for native buttons and asChild links', () => {
  const buttonRef = createRef<HTMLButtonElement>();
  const linkRef = createRef<HTMLAnchorElement>();
  const onButtonClick = vi.fn();
  const onDisabledClick = vi.fn();

  const { container } = render(
    <div>
      <AppShellLeftRail aria-label="Rail destinations">
        <AppShellRailItem
          ref={buttonRef}
          leading={<Icon icon={testGlyph} usage="slot" size="m" />}
          label="Library"
          shortcut="⌘1"
          active
          badge={3}
          onClick={onButtonClick}
        />
        <AppShellRailItem
          ref={linkRef}
          leading={<Icon icon={testGlyph} usage="slot" size="m" />}
          label="Settings"
          shortcut="⌘,"
          asChild
          active
        >
          <a href="/settings" />
        </AppShellRailItem>
        <AppShellRailItem
          leading={<Icon icon={testGlyph} usage="slot" size="m" />}
          label="Archived"
          asChild
          disabled
          onClick={onDisabledClick}
        >
          <a href="/archived" />
        </AppShellRailItem>
      </AppShellLeftRail>

      <nav aria-label="Sheet destinations">
        <AppShellRailItem
          mode="navigation"
          leading={<Icon icon={testGlyph} usage="slot" size="m" />}
          label="Library"
          shortcut="⌘1"
          active
          badge={3}
        />
        <AppShellRailItem
          mode="navigation"
          leading={<Icon icon={testGlyph} usage="slot" size="m" />}
          label="Settings"
          shortcut="⌘,"
          asChild
        >
          <a href="/settings" />
        </AppShellRailItem>
      </nav>
    </div>,
  );

  const railNav = screen.getByRole('navigation', { name: 'Rail destinations' });
  const railButton = within(railNav).getByRole('button', { name: 'Library, 3' });
  expect(buttonRef.current).toBe(railButton);
  expect(railButton.getAttribute('aria-current')).toBe('page');
  expect(railButton.getAttribute('data-unica-app-shell-rail-item-mode')).toBe('rail');
  expect(railButton.hasAttribute('data-unica-app-shell-rail-item-active')).toBe(true);
  fireEvent.click(railButton);
  expect(onButtonClick).toHaveBeenCalledTimes(1);

  const railLink = within(railNav).getByRole('link', { name: 'Settings' });
  expect(linkRef.current).toBe(railLink);
  expect(railLink.getAttribute('href')).toBe('/settings');
  expect(railLink.getAttribute('aria-current')).toBe('page');
  expect(railLink.getAttribute('data-unica-app-shell-rail-item-mode')).toBe('rail');

  // Tooltips are attached in rail mode with label + Kbd shortcut.
  const tooltips = [...container.querySelectorAll('[role="tooltip"]')];
  expect(tooltips.some((el) => el.textContent?.includes('Library'))).toBe(true);
  expect(tooltips.some((el) => el.textContent?.includes('Settings'))).toBe(true);

  // Disabled asChild link strips href and blocks clicks.
  const disabledLink = within(railNav).getByRole('link', { name: 'Archived' });
  expect(disabledLink.hasAttribute('href')).toBe(false);
  expect(disabledLink.getAttribute('aria-disabled')).toBe('true');
  expect(disabledLink.tabIndex).toBe(-1);
  fireEvent.click(disabledLink);
  expect(onDisabledClick).not.toHaveBeenCalled();

  // Navigation mode renders full-width rows with visible label, shortcut keycap, and badge.
  const sheetNav = screen.getByRole('navigation', { name: 'Sheet destinations' });
  const sheetButton = within(sheetNav).getByRole('button', { name: /Library/ });
  expect(sheetButton.getAttribute('data-unica-app-shell-rail-item-mode')).toBe('navigation');
  expect(sheetButton.getAttribute('aria-current')).toBe('page');
  expect(sheetButton.querySelector('kbd')).not.toBeNull();
  expect(sheetButton.textContent).toContain('3');

  const sheetLink = within(sheetNav).getByRole('link', { name: 'Settings' });
  expect(sheetLink.getAttribute('href')).toBe('/settings');
  expect(sheetLink.getAttribute('data-unica-app-shell-rail-item-mode')).toBe('navigation');
  expect(sheetLink.getAttribute('aria-current')).toBeNull();
  expect(sheetLink.querySelector('kbd')).not.toBeNull();
});

it.each(['rail', 'navigation'] as const)(
  'restores the effective slotted href when re-enabled in %s mode',
  (mode) => {
    const ref = createRef<HTMLAnchorElement>();
    const item = (disabled: boolean, href?: string) => (
      <AppShellRailItem
        ref={ref}
        mode={mode}
        asChild
        disabled={disabled}
        leading={<Icon icon={testGlyph} usage="slot" size="m" />}
        label="Reports"
        href="/reports"
      >
        <a href={href} />
      </AppShellRailItem>
    );
    const { rerender } = render(item(true));
    expect(ref.current?.hasAttribute('href')).toBe(false);
    rerender(item(false));
    expect(ref.current).toBe(screen.getByRole('link', { name: 'Reports' }));
    expect(ref.current?.getAttribute('href')).toBe('/reports');
    rerender(item(false, '/reports/weekly'));
    expect(ref.current?.getAttribute('href')).toBe('/reports/weekly');
  },
);

it.each(['rail', 'navigation'] as const)(
  'removes router destinations when disabled in %s mode',
  (mode) => {
    function RouterLink({ to, ...props }: ComponentPropsWithRef<'a'> & { to: string }) {
      return <a {...props} href={to} />;
    }
    const ref = createRef<HTMLAnchorElement>();
    const routerClick = vi.fn();
    const item = (disabled: boolean) => (
      <AppShellRailItem
        mode={mode}
        asChild
        disabled={disabled}
        leading={<Icon icon={testGlyph} usage="slot" size="m" />}
        label="Archive"
      >
        <RouterLink ref={ref} to="/archive" data-route="archive" onClick={routerClick} />
      </AppShellRailItem>
    );
    const { rerender } = render(item(false));
    expect(ref.current?.getAttribute('href')).toBe('/archive');
    rerender(item(true));
    const link = screen.getByRole('link', { name: 'Archive' });
    expect(ref.current).toBe(link);
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.hasAttribute('to')).toBe(false);
    expect(link.getAttribute('data-route')).toBe('archive');
    expect(link.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(link);
    expect(routerClick).not.toHaveBeenCalled();
    rerender(item(false));
    expect(ref.current?.getAttribute('href')).toBe('/archive');
  },
);

it('embeds compact drawer triggers inside AppShellHeader and falls back to mobile bar when header is omitted', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640);
  const onCompact = vi.fn();

  const { container, rerender } = render(
    <AppShell>
      <AppShellStage
        header={<AppShellHeader>Document</AppShellHeader>}
        navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
        inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
        onCompactPanelChange={onCompact}
      >
        Body
      </AppShellStage>
    </AppShell>,
  );

  // With header provided: no separate mobile bar; triggers sit inside AppShellHeader.
  expect(container.querySelector('.unica-app-shell-mobile-bar')).toBeNull();
  const header = container.querySelector<HTMLDivElement>('.unica-app-shell-header')!;
  const navTrigger = within(header).getByRole('button', { name: 'Navigation' });
  const inspTrigger = within(header).getByRole('button', { name: 'Inspector' });
  expect(navTrigger.getAttribute('aria-haspopup')).toBe('dialog');
  expect(inspTrigger.getAttribute('aria-haspopup')).toBe('dialog');
  fireEvent.click(navTrigger);
  expect(onCompact).toHaveBeenCalledWith('navigation');

  // Without header: fallback .unica-app-shell-mobile-bar preserves compact drawer triggers.
  rerender(
    <AppShell>
      <AppShellStage
        navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
        inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
        onCompactPanelChange={onCompact}
      >
        Body
      </AppShellStage>
    </AppShell>,
  );

  const mobileBar = container.querySelector<HTMLDivElement>('.unica-app-shell-mobile-bar');
  expect(mobileBar).not.toBeNull();
  expect(within(mobileBar!).getByRole('button', { name: 'Navigation' })).toBeTruthy();
  expect(within(mobileBar!).getByRole('button', { name: 'Inspector' })).toBeTruthy();

  // Intermediate width (900px) with header: nav docked toggle + inspector compact toggle in header, no mobile bar.
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(900);
  rerender(
    <AppShell key="intermediate">
      <AppShellStage
        header={<AppShellHeader>Document</AppShellHeader>}
        navigation={<AppShellAside title="Explorer">Files</AppShellAside>}
        inspector={<AppShellAside title="Inspector">Details</AppShellAside>}
      >
        Body
      </AppShellStage>
    </AppShell>,
  );
  expect(container.querySelector('.unica-app-shell-mobile-bar')).toBeNull();
  const intermediateHeader = container.querySelector<HTMLDivElement>('.unica-app-shell-header')!;
  expect(within(intermediateHeader).getByRole('button', { name: 'Hide navigation' })).toBeTruthy();
  expect(within(intermediateHeader).getByRole('button', { name: 'Inspector' })).toBeTruthy();
});

it('keeps headerless inspector aside header mounted, keeps contained pane headers in flow, and deduplicates clamped pointer drags', () => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1280);
  const onNavWidth = vi.fn();
  const { container } = render(
    <AppShell scrollMode="contained">
      <AppShellStage
        header={<AppShellHeader>Workspace</AppShellHeader>}
        navigation={
          <AppShellAside title="Panes" floatingHeader bodyLayout="panes">
            <div>Pane A</div>
          </AppShellAside>
        }
        navigationResizable
        defaultNavigationWidth={260}
        navigationMinWidth={200}
        navigationMaxWidth={280}
        onNavigationWidthChange={onNavWidth}
        inspector={<AppShellAside>Headerless inspector body</AppShellAside>}
      >
        Canvas
      </AppShellStage>
    </AppShell>,
  );

  // Headerless inspector aside still renders its header bar after hydration to host the pinned dock control.
  const inspectorAside = container.querySelector<HTMLElement>(
    '[data-unica-app-shell-side="inspector"] .unica-app-shell-aside',
  )!;
  const inspectorHeader = inspectorAside.querySelector('.unica-app-shell-aside-header');
  expect(inspectorHeader).not.toBeNull();
  expect(inspectorHeader?.hasAttribute('data-unica-app-shell-has-dock-control')).toBe(true);

  // Contained panes scroll independently beneath a stationary header.
  const panesAside = container.querySelector<HTMLElement>(
    '[data-unica-app-shell-side="navigation"] .unica-app-shell-aside',
  )!;
  expect(panesAside.getAttribute('data-unica-app-shell-aside-layout')).toBe('panes');
  expect(panesAside.hasAttribute('data-unica-app-shell-floating-header')).toBe(false);

  // Dragging past max bound only notifies once when hitting the clamped width.
  const navHandle = screen.getByRole('separator', { name: 'Resize navigation' });
  fireEvent.pointerDown(navHandle, { button: 0, clientX: 260, pointerId: 1 });
  fireEvent.pointerMove(navHandle, { clientX: 400, pointerId: 1 });
  fireEvent.pointerMove(navHandle, { clientX: 450, pointerId: 1 });
  fireEvent.pointerMove(navHandle, { clientX: 500, pointerId: 1 });
  fireEvent.pointerUp(navHandle, { pointerId: 1 });
  expect(onNavWidth).toHaveBeenCalledTimes(1);
  expect(onNavWidth).toHaveBeenCalledWith(280, { source: 'pointer', min: 200, max: 280 });
});

it.each(['rail', 'navigation'] as const)('keeps the avatar decorative in %s mode', (mode) => {
  const ref = createRef<HTMLButtonElement>();
  render(
    <AppShellRailItem
      mode={mode}
      label="Account"
      ref={ref}
      leading={<Avatar alt="Workspace owner" name="Platform engineer" size="xs" />}
    />,
  );
  const target = screen.getByRole('button', { name: 'Account' });
  expect(target).toBe(ref.current);
  expect(within(target).getByText('PE').closest('[inert][aria-hidden="true"]')).not.toBeNull();
  expect(within(target).queryByRole('img')).toBeNull();
  expect(within(target).queryByText('Account') !== null).toBe(mode === 'navigation');
});
