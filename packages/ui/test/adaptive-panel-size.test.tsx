import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  estimateSnapPoint,
  readAdaptivePanelState,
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

  function renderNavigationDock(
    options: AdaptivePanelSizeOptions & { defaultSize: number },
    displayedWidth: (size: number) => number = (size) => size,
  ): {
    handle: HTMLElement;
    commits: number[];
  } {
    const commits: number[] = [];
    function Dock(): JSX.Element {
      const nav = useAdaptivePanelSize(options);
      return (
        <AppShell>
          <AppShellStage
            navigationResizable
            navigation={<AppShellAside title="Nav">Items</AppShellAside>}
            defaultNavigationWidth={options.defaultSize}
            navigationWidth={displayedWidth(nav.size)}
            navigationMinWidth={options.min}
            navigationMaxWidth={options.max}
            onNavigationWidthChange={nav.onResize}
            onNavigationResizeEnd={(width, detail) => {
              commits.push(width);
              nav.onResizeEnd(width, detail);
            }}
          >
            <div data-testid="nav-size-readout">{nav.size}</div>
          </AppShellStage>
        </AppShell>
      );
    }
    render(<Dock />);
    return { handle: screen.getByRole('separator', { name: 'Resize navigation' }), commits };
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

  it.each(['memory', 'unavailable'] as const)(
    'preserves preferences when the constraints or snap mode change with %s storage',
    (mode) => {
      vi.useFakeTimers();
      const unavailable = (): never => {
        throw new Error('Storage unavailable');
      };
      const options: AdaptivePanelSizeOptions = {
        id: 'nav',
        defaultSize: 248,
        storage: mode === 'memory' ? null : { getItem: unavailable, setItem: unavailable },
      };
      const { result, rerender } = renderHook(useAdaptivePanelSize, { initialProps: options });

      for (let i = 0; i < 3; i += 1) {
        vi.advanceTimersByTime(5000);
        act(() => result.current.onResizeEnd(320, { source: 'keyboard' }));
      }
      expect(result.current.snapPoint).toBe(320);
      rerender({ ...options, snap: false });
      expect(result.current.size).toBe(320);
      expect(result.current.snapPoint).toBeNull();
      rerender({ ...options, max: 300 });
      expect(result.current.size).toBe(300);
      expect(result.current.snapPoint).toBe(300);
      rerender({ ...options, min: 350 });
      expect(result.current.size).toBe(350);
      expect(result.current.snapPoint).toBe(350);
      rerender({ ...options, defaultSize: () => 270 });
      expect(result.current.size).toBe(320);
      expect(result.current.snapPoint).toBe(320);
      act(() => result.current.reset());
      expect(result.current.size).toBe(270);
      expect(result.current.snapPoint).toBe(320);
    },
  );

  it('retains independently saved viewport buckets across mounted instances of one panel', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    const options = { id: 'shared', defaultSize: 248, storage };
    const open = (viewport: number) => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: viewport });
      return mountHook(options);
    };
    const narrow = open(960);
    const wide = open(1440);
    const read = vi.spyOn(storage, 'getItem');
    const write = vi.spyOn(storage, 'setItem');

    act(() => {
      narrow.current().onResize(300);
      narrow.current().onResize(310);
      wide.current().onResize(400);
      wide.current().onResize(410);
    });
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    act(() => narrow.current().onResizeEnd());
    act(() => wide.current().onResizeEnd());
    expect(open(960).current().size).toBe(310);
    expect(open(1440).current().size).toBe(410);

    // Another window fills the bounded history and evicts both original buckets.
    for (let i = 0; i < 12; i += 1) {
      vi.advanceTimersByTime(100);
      const peer = open(1920 + i * 160);
      act(() => peer.current().onResizeEnd(300 + i));
      peer.unmount();
    }
    vi.advanceTimersByTime(100);
    act(() => wide.current().onResizeEnd(425));
    const saved = readAdaptivePanelState(storage, 'unica:panel:shared')!;
    expect(Object.keys(saved.buckets)).toHaveLength(12);
    expect(saved.buckets['vp-960']).toBeUndefined();
    expect(saved.buckets['vp-1920']).toBeUndefined();
    expect(saved.buckets['vp-1440']?.size).toBe(425);
  });

  it('recovers unsaved buckets after a storage failure without replacing intervening saves', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    const options = { id: 'shared', defaultSize: 248, storage };
    const setViewport = (width: number) =>
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    setViewport(960);
    const local = mountHook(options);
    setViewport(1440);
    const peer = mountHook(options);
    vi.spyOn(storage, 'setItem').mockImplementationOnce(() => {
      throw new Error('Storage quota');
    });
    act(() => local.current().onResizeEnd(310));
    act(() => peer.current().onResizeEnd(410));

    // The local instance also commits with read access unavailable, followed by recovery.
    setViewport(1920);
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(32);
    });
    vi.spyOn(storage, 'getItem').mockImplementationOnce(() => {
      throw new Error('Read unavailable');
    });
    act(() => local.current().onResizeEnd(450));
    act(() => local.current().onResizeEnd(460));
    for (const [width, size] of [
      [960, 310],
      [1440, 410],
      [1920, 460],
    ] as const) {
      setViewport(width);
      expect(mountHook(options).current().size).toBe(size);
    }
  });

  it('selects buckets by axis and loads a new record when the key or storage changes', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    const options: AdaptivePanelSizeOptions = {
      id: 'panel',
      storage: createMemoryStorage(),
      defaultSize: 248,
    };
    const { result, rerender } = renderHook(useAdaptivePanelSize, { initialProps: options });
    act(() => result.current.onResizeEnd(330));
    rerender({ ...options, axis: 'vertical' });
    expect(result.current.size).toBe(330);
    act(() => result.current.onResizeEnd(280));
    rerender(options);
    expect(result.current.size).toBe(330);
    rerender({ ...options, id: 'other' });
    expect(result.current.size).toBe(248);
    act(() => result.current.onResizeEnd(350));
    rerender({ ...options, storage: createMemoryStorage() });
    expect(result.current.size).toBe(248);
    rerender(options);
    expect(result.current.size).toBe(330);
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

  it.each([-1, 1])(
    'tracks a dwell release continuously in direction %i and re-arms on return',
    (direction) => {
      vi.useFakeTimers();
      const probe = mountHook({ id: 'dwell', defaultSize: 296, min: 280, max: 400, storage: null });
      for (let i = 0; i < 3; i += 1) {
        vi.advanceTimersByTime(5000);
        act(() => probe.current().onResizeEnd(340, { source: 'keyboard' }));
      }
      const move = (raw: number): number => {
        let applied = 0;
        act(() => {
          applied = probe.current().onResize(raw);
        });
        return applied;
      };
      const anchor = 340 - direction * 6;
      expect(move(anchor)).toBe(340);
      act(() => {
        vi.advanceTimersByTime(310);
      });
      for (let distance = 1; distance <= 32; distance += 1) {
        expect(move(anchor + direction * distance)).toBe(340 + direction * distance);
        expect(probe.current().snapped).toBe(false);
      }
      const edge = direction > 0 ? 400 : 280;
      expect(move(edge)).toBe(edge);
      expect(move(edge + direction * 20)).toBe(edge);
      const oppositeEdge = direction > 0 ? 280 : 400;
      expect(move(oppositeEdge)).toBe(oppositeEdge);
      expect(move(oppositeEdge - direction * 20)).toBe(oppositeEdge);
      expect(move(anchor + direction * 8)).toBe(340);
      expect(probe.current().snapped).toBe(true);
      act(() => probe.current().onResizeEnd());
      // A new gesture starts in raw coordinates, including a fast pass without dwelling.
      expect(move(340 - direction * 15)).toBe(340 - direction * 15);
      expect(move(340)).toBe(340);
      expect(move(340 + direction * 15)).toBe(340 + direction * 15);
    },
  );

  it.each([
    [240, 248],
    [480, 472],
    [240, 240],
    [480, 480],
  ])('reaches and commits the dock limit %i with a learned snap of %i', (edge, learned) => {
    vi.useFakeTimers();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    const options = {
      id: 'dock',
      defaultSize: 320,
      min: 240,
      max: 480,
      storage: createMemoryStorage(),
    };
    const seed = mountHook(options);
    for (let i = 0; i < 4; i += 1) {
      vi.advanceTimersByTime(5000);
      act(() => seed.current().onResizeEnd(learned, { source: 'keyboard' }));
    }
    act(() => seed.current().reset());
    seed.unmount();

    const { handle, commits } = renderNavigationDock(options);
    const width = (): number => Number(handle.getAttribute('aria-valuenow'));
    const down = (): void => {
      fireEvent.pointerDown(handle, { button: 0, clientX: width(), pointerId: 1 });
    };
    const move = (clientX: number): void => {
      fireEvent.pointerMove(handle, { clientX, pointerId: 1 });
    };
    const inward = edge === options.min ? 1 : -1;

    down();
    move(edge + inward);
    expect(width()).toBe(learned);
    move(edge);
    expect(width()).toBe(edge);
    act(() => {
      vi.advanceTimersByTime(315);
    });
    move(edge - 20 * inward);
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(width()).toBe(edge);
    expect(commits).toEqual([edge]);
    expect(
      readAdaptivePanelState(options.storage, 'unica:panel:dock')?.buckets['vp-1440']?.size,
    ).toBe(edge);

    // The next drag can snap again, then leave the physical limit a pixel at a time.
    down();
    move(edge + inward);
    expect(width()).toBe(learned);
    move(edge);
    for (let step = 1; step <= 20; step += 1) {
      move(edge + step * inward);
      expect(width()).toBe(edge + step * inward);
    }
    move(edge + inward);
    expect(width()).toBe(learned);
    fireEvent.pointerUp(handle, { pointerId: 1 });
  });

  it.each([
    ['accept', (size: number) => size, 363],
    ['round', (size: number) => Math.floor(size / 10) * 10, 360],
    ['keep', () => 320, 320],
  ] as const)(
    'stores the dock width accepted by a controlled owner (%s)',
    (_, display, expected) => {
      const storage = createMemoryStorage();
      const { handle, commits } = renderNavigationDock(
        { id: 'accepted', defaultSize: 320, storage },
        display,
      );
      fireEvent.pointerDown(handle, { button: 0, clientX: 320, pointerId: 1 });
      fireEvent.pointerMove(handle, { clientX: 363, pointerId: 1 });
      fireEvent.pointerUp(handle, { pointerId: 1 });
      expect(commits).toEqual([expected]);
      expect(
        readAdaptivePanelState(storage, 'unica:panel:accepted')?.buckets[
          viewportBucketKey(window.innerWidth)
        ]?.size,
      ).toBe(expected);
    },
  );

  it.each([
    ['accept', (size: number) => size, 363],
    ['round', (size: number) => Math.floor(size / 10) * 10, 360],
    ['keep', () => 320, 320],
  ] as const)('commits accepted width before the next paint (%s)', (_, display, expected) => {
    const storage = createMemoryStorage();
    const { handle, commits } = renderNavigationDock(
      { id: 'immediate', defaultSize: 320, storage },
      display,
    );
    fireEvent.pointerDown(handle, { button: 0, clientX: 320, pointerId: 1 });
    act(() => {
      fireEvent.pointerMove(handle, { clientX: 363, pointerId: 1 });
      fireEvent.pointerUp(handle, { pointerId: 1 });
    });
    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(expected);
    expect(
      readAdaptivePanelState(storage, 'unica:panel:immediate')?.buckets[
        viewportBucketKey(window.innerWidth)
      ]?.size,
    ).toBe(expected);
    expect(commits).toEqual([expected]);
  });

  it('delivers each completed pointer drag once across a new gesture, cancellation and unmount', () => {
    const { handle, commits } = renderNavigationDock({
      id: 'sequence',
      defaultSize: 320,
      storage: null,
    });
    const down = (clientX: number, pointerId: number) =>
      fireEvent.pointerDown(handle, { button: 0, clientX, pointerId });
    const move = (clientX: number, pointerId: number) =>
      fireEvent.pointerMove(handle, { clientX, pointerId });
    down(320, 1);
    move(340, 1);
    act(() => {
      fireEvent.pointerUp(handle, { pointerId: 1 });
      down(340, 2);
    });
    move(350, 2);
    act(() => {
      fireEvent.pointerCancel(handle, { pointerId: 2 });
      fireEvent.lostPointerCapture(handle, { pointerId: 2 });
      cleanup();
    });
    expect(commits).toEqual([340, 350]);
  });

  it('accepts custom splitter limits and defaults to the last applied size on commit', () => {
    const panel = mountHook({ id: 'custom', defaultSize: 320, min: 280, max: 480, storage: null });
    act(() => {
      expect(panel.current().onResize(510, { max: 440 })).toBe(440);
      panel.current().onResizeEnd();
    });
    expect(panel.current().size).toBe(440);
    act(() => {
      expect(panel.current().onResize(220, { min: 200 })).toBe(280);
      panel.current().onResizeEnd(450, { max: 390 });
    });
    expect(panel.current().size).toBe(390);
  });

  it('plugs directly into AppShellStage onNavigationWidthChange and onNavigationResizeEnd', () => {
    const storage = createMemoryStorage();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });

    const { handle } = renderNavigationDock({
      id: 'shell-nav',
      defaultSize: 248,
      min: 180,
      max: 420,
      storage,
    });
    const readout = screen.getByTestId('nav-size-readout');
    expect(readout.textContent).toBe('248');

    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(readout.textContent).toBe('264');

    fireEvent.pointerDown(handle, { button: 0, clientX: 264, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 304, pointerId: 1 });
    expect(handle.getAttribute('aria-valuenow')).toBe('304');
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(readout.textContent).toBe('304');
    const saved = readAdaptivePanelState(storage, 'unica:panel:shell-nav');
    expect(saved?.buckets['vp-1440']?.size).toBe(304);

    fireEvent.doubleClick(handle);
    expect(readout.textContent).toBe('248');
  });
});
