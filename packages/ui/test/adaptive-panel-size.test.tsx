import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AppShell,
  AppShellAside,
  AppShellStage,
  estimateSnapPoint,
  recordAdaptiveSample,
  useAdaptivePanelSize,
  viewportBucketKey,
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

describe('adaptivePanelSize pure KDE estimator & bucketing', () => {
  it('quantizes viewport sizes into stable context buckets and supports global mode', () => {
    expect(viewportBucketKey(1920, 160)).toBe('vp-1920');
    expect(viewportBucketKey(1900, 160)).toBe('vp-1920');
    expect(viewportBucketKey(1280, 160)).toBe('vp-1280');
    expect(viewportBucketKey(1280, 0)).toBe('global');
  });

  it('activates a KDE snap point once clustered observations reach threshold weight 2.5', () => {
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

  it('persists separate panel sizes per viewport context bucket and restores on window resize', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    let clock = 10_000;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1920 });

    const first = mountHook({
      id: 'nav',
      defaultSize: 248,
      min: 180,
      max: 420,
      storage,
      now: () => clock,
    });

    expect(first.current().bucket).toBe('vp-1920');
    expect(first.current().size).toBe(248);

    // Set preferred fullscreen width (320px).
    act(() => {
      first.current().onResize(320, 'pointer');
      first.current().onResizeEnd(320, 'pointer');
    });
    expect(first.current().size).toBe(320);

    // Move window into a narrower FancyZones tile (1280px).
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(32);
    });
    expect(first.current().bucket).toBe('vp-1280');
    expect(first.current().size).toBe(248);

    clock += 5000;
    act(() => {
      first.current().onResize(210, 'pointer');
      first.current().onResizeEnd(210, 'pointer');
    });
    expect(first.current().size).toBe(210);

    // Return to fullscreen -> restores 320px automatically!
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1920 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(32);
    });
    expect(first.current().bucket).toBe('vp-1920');
    expect(first.current().size).toBe(320);
    first.unmount();

    // Remounting in a fresh session restores persisted 320px immediately.
    const second = mountHook({
      id: 'nav',
      defaultSize: 248,
      min: 180,
      max: 420,
      storage,
      now: () => clock + 5000,
    });
    expect(second.current().size).toBe(320);
    second.unmount();
  });

  it('snaps magnetically within ±10px, unlocks smoothly after 300ms dwell without jump, and keeps keyboard free', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    let clock = 50_000;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });

    const probe = mountHook({
      id: 'inspector',
      defaultSize: 296,
      min: 220,
      max: 480,
      storage,
      now: () => clock,
    });

    // Train 3 distinct observations around 340px (spaced > 2s apart).
    for (const sample of [339, 341, 340]) {
      clock += 5000;
      act(() => {
        probe.current().onResize(sample, 'pointer');
        probe.current().onResizeEnd(sample, 'pointer');
      });
    }
    expect(probe.current().snapPoint).toBe(340);

    // Dragging into ±10px snap zone pulls magnetically to 340.
    let applied = 0;
    act(() => {
      applied = probe.current().onResize(334, 'pointer');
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
      applied = probe.current().onResize(336, 'pointer');
    });
    expect(applied).toBe(342);
    expect(probe.current().snapped).toBe(false);

    // Keyboard nudges bypass snap completely.
    act(() => {
      probe.current().onResizeEnd(342, 'pointer');
      applied = probe.current().onResize(336, 'keyboard');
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

  it('integrates cleanly with AppShellStage resize handle keyboard and double-click events', () => {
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
            onNavigationResize={nav.onResize}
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
