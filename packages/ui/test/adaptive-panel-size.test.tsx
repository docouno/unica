import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  estimateSnapPoint,
  recordAdaptiveSample,
  resolveBucketEntry,
  viewportBucketKey,
} from '../src/core/adaptivePanelSize.js';
import {
  AppShell,
  AppShellAside,
  AppShellStage,
  useAdaptivePanelSize,
  type AdaptivePanelSizeOptions,
  type AdaptivePanelSizeResult,
  type AdaptivePanelStorage,
} from '../src/index.js';

function createMemoryStorage(): AdaptivePanelStorage & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('adaptivePanelSize internal estimator & nearest-viewport fallback', () => {
  it('quantizes viewport sizes into stable context buckets and supports global mode', () => {
    expect(viewportBucketKey(1920, 160)).toBe('vp-1920');
    expect(viewportBucketKey(1900, 160)).toBe('vp-1920');
    expect(viewportBucketKey(1280, 160)).toBe('vp-1280');
    expect(viewportBucketKey(1280, 0)).toBe('global');
  });

  it('activates a learned snap point once clustered observations reach threshold weight 2.5', () => {
    expect(estimateSnapPoint([], null)).toBeNull();
    expect(estimateSnapPoint([300], null)).toBeNull();
    expect(estimateSnapPoint([300, 302], null)).toBeNull();

    const snap = estimateSnapPoint([298, 304, 301], null);
    expect(snap).not.toBeNull();
    expect(Math.abs((snap ?? 0) - 301)).toBeLessThanOrEqual(3);
  });

  it('stabilizes existing snap point within hysteresis and adapts when preferences shift', () => {
    const initial = estimateSnapPoint([300, 300, 300], null);
    expect(initial).toBe(300);

    // Slight drift within ±10px keeps existing snap point locked.
    const held = estimateSnapPoint([300, 300, 300, 307], initial);
    expect(held).toBe(300);

    // Half-life decay shifts peak cleanly once new preference accumulates.
    const shifted = estimateSnapPoint([300, 300, 300, 380, 382, 379, 381, 380], initial);
    expect(shifted).not.toBeNull();
    expect(Math.abs((shifted ?? 0) - 380)).toBeLessThanOrEqual(2);
  });

  it('collapses consecutive resizes within 2 seconds into a single observation', () => {
    const first = recordAdaptiveSample(undefined, 280, 1000);
    expect(first.samples).toEqual([280]);

    // 900ms later -> overwrites last observation instead of duplicating.
    const merged = recordAdaptiveSample(first, 300, 1900);
    expect(merged.samples).toEqual([300]);

    // 2500ms later -> appends a distinct observation.
    const next = recordAdaptiveSample(merged, 302, 4400);
    expect(next.samples).toEqual([300, 302]);
  });

  it('inherits from the nearest saved viewport bucket instead of resetting to default', () => {
    const buckets = {
      'vp-1920': {
        size: 340,
        samples: [340],
        lastSampleAt: 1000,
        updatedAt: 1000,
        snapPoint: null,
      },
      'vp-1120': {
        size: 220,
        samples: [220],
        lastSampleAt: 2000,
        updatedAt: 2000,
        snapPoint: null,
      },
    };
    expect(resolveBucketEntry(buckets, 'vp-1920', 1920)).toEqual({
      entry: buckets['vp-1920'],
      exact: true,
    });
    expect(resolveBucketEntry(buckets, 'vp-1760', 1760)).toEqual({
      entry: buckets['vp-1920'],
      exact: false,
    });
    expect(resolveBucketEntry(buckets, 'vp-1280', 1280)).toEqual({
      entry: buckets['vp-1120'],
      exact: false,
    });
  });
});

describe('useAdaptivePanelSize hook', () => {
  function mountHook(options: AdaptivePanelSizeOptions): {
    readonly current: () => AdaptivePanelSizeResult;
    readonly unmount: () => void;
  } {
    let latest!: AdaptivePanelSizeResult;
    function Probe(): JSX.Element {
      latest = useAdaptivePanelSize(options);
      return <div data-size={latest.size} data-snap={latest.snapPoint ?? ''} />;
    }
    const { unmount } = render(<Probe />);
    return {
      current: () => latest,
      unmount,
    };
  }

  it('inherits comparable width on unvisited viewports and remembers distinct sizes once customized across viewports', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1920 });

    const first = mountHook({
      id: 'nav',
      defaultSize: 248,
      min: 180,
      max: 420,
      storage,
    });

    expect(first.current().size).toBe(248);

    // Set preferred fullscreen width (320px).
    act(() => {
      first.current().onResize(320, { source: 'pointer' });
      first.current().onResizeEnd(320, { source: 'pointer' });
    });
    expect(first.current().size).toBe(320);

    // Move window into an unvisited narrower viewport (1280px): inherits 320px instead of jumping back to 248px.
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(32);
    });
    expect(first.current().size).toBe(320);

    // Explicitly customize narrow viewport to 210px.
    vi.advanceTimersByTime(5000);
    act(() => {
      first.current().onResize(210, { source: 'pointer' });
      first.current().onResizeEnd(210, { source: 'pointer' });
    });
    expect(first.current().size).toBe(210);

    // Return to fullscreen -> restores 320px automatically!
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1920 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(32);
    });
    expect(first.current().size).toBe(320);
    first.unmount();

    // Remounting in a fresh session restores persisted 320px immediately.
    const second = mountHook({
      id: 'nav',
      defaultSize: 248,
      min: 180,
      max: 420,
      storage,
    });
    expect(second.current().size).toBe(320);
    second.unmount();
  });

  it('snaps magnetically within ±10px, unlocks smoothly after 300ms dwell without jump, and keeps keyboard free', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });

    const probe = mountHook({
      id: 'inspector',
      defaultSize: 296,
      min: 220,
      max: 480,
      storage,
    });

    // Train 3 distinct observations around 340px (spaced > 2s apart).
    for (const sample of [339, 341, 340]) {
      vi.advanceTimersByTime(5000);
      act(() => {
        probe.current().onResize(sample, { source: 'pointer' });
        probe.current().onResizeEnd(sample, { source: 'pointer' });
      });
    }
    expect(probe.current().snapPoint).toBe(340);

    // Dragging into ±10px snap zone pulls magnetically to 340.
    let applied = 0;
    act(() => {
      applied = probe.current().onResize(334, { source: 'pointer' });
    });
    expect(applied).toBe(340);
    expect(probe.current().snapped).toBe(true);

    // Pausing 300ms unlocks snap without jumping.
    act(() => {
      vi.advanceTimersByTime(310);
    });
    expect(probe.current().snapped).toBe(false);

    // Moving +2px from last raw (334 -> 336) moves smoothly from 340 -> 342 (zero jump!).
    act(() => {
      applied = probe.current().onResize(336, { source: 'pointer' });
    });
    expect(applied).toBe(342);
    expect(probe.current().snapped).toBe(false);

    // Keyboard nudges bypass snap completely.
    act(() => {
      probe.current().onResizeEnd(342, { source: 'pointer' });
      applied = probe.current().onResize(336, { source: 'keyboard' });
    });
    expect(applied).toBe(336);
    expect(probe.current().snapped).toBe(false);

    // Reset restores default size without erasing the learned snap point.
    act(() => {
      probe.current().reset();
    });
    expect(probe.current().size).toBe(296);
    expect(probe.current().snapPoint).toBe(340);
  });

  it('plugs directly into AppShellStage onNavigationWidthChange and onNavigationResizeEnd', () => {
    const storage = createMemoryStorage();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });

    function ShellHarness(): JSX.Element {
      const nav = useAdaptivePanelSize({
        id: 'shell-nav',
        defaultSize: 248,
        min: 180,
        max: 420,
        storage,
      });
      return (
        <AppShell>
          <AppShellStage
            navigationResizable
            navigationWidth={nav.size}
            defaultNavigationWidth={248}
            onNavigationWidthChange={nav.onResize}
            onNavigationResizeEnd={nav.onResizeEnd}
            navigation={<AppShellAside title="Nav">Items</AppShellAside>}
          >
            <div data-testid="nav-size-readout">{nav.size}</div>
          </AppShellStage>
        </AppShell>
      );
    }

    render(<ShellHarness />);
    const readout = screen.getByTestId('nav-size-readout');
    expect(readout.textContent).toBe('248');

    const handle = screen.getByRole('separator', { name: 'Resize navigation' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(readout.textContent).toBe('264');

    fireEvent.doubleClick(handle);
    expect(readout.textContent).toBe('248');
  });
});
