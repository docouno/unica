import { useCallback, useEffect, useInsertionEffect, useRef, useState } from 'react';
import {
  DEFAULT_ADAPTIVE_DWELL_UNLOCK_MS,
  DEFAULT_ADAPTIVE_MAX_BUCKETS,
  DEFAULT_ADAPTIVE_SNAP_RADIUS,
  pruneAdaptiveBuckets,
  readAdaptivePanelState,
  recordAdaptiveSample,
  resolveBucketEntry,
  viewportBucketKey,
  writeAdaptivePanelState,
  type AdaptivePanelAxis,
  type AdaptivePanelPersistedState,
  type AdaptivePanelStorage,
  type PanelResizeDetail,
} from './adaptivePanelSize.js';
import { useIsoLayoutEffect } from './useIsoLayoutEffect.js';

export interface AdaptivePanelSizeOptions {
  /** Stable persistence identifier for this panel (e.g., `'app:navigation'`). */
  readonly id: string;
  /** Default panel size in pixels, or a function deriving it from viewport size. */
  readonly defaultSize: number | ((viewportSize: number) => number);
  /** Minimum allowed panel size in pixels. */
  readonly min?: number | undefined;
  /** Maximum allowed panel size in pixels. */
  readonly max?: number | undefined;
  /** Resize axis determining which viewport dimension defines context buckets (`innerWidth` vs `innerHeight`). */
  readonly axis?: AdaptivePanelAxis | undefined;
  /** Enables learned magnetic snap points during pointer dragging. Defaults to `true`. */
  readonly snap?: boolean | undefined;
  /** Storage key prefix. Defaults to `'unica:panel:'`. */
  readonly storageKeyPrefix?: string | undefined;
  /** Custom storage backend; defaults to `window.localStorage`. Pass `null` for memory-only state. */
  readonly storage?: AdaptivePanelStorage | null | undefined;
}

export interface AdaptivePanelSizeResult {
  /** Current panel size in pixels. */
  readonly size: number;
  /** Active learned snap point for the current viewport context, or `null` before enough history accumulates. */
  readonly snapPoint: number | null;
  /** Whether the active pointer drag is magnetically snapped to `snapPoint`. */
  readonly snapped: boolean;
  /** Live resize handler (plugs directly into `AppShellStage` `on*WidthChange`). Returns the effective (possibly snapped) size. */
  readonly onResize: (rawSize: number, detail?: PanelResizeDetail) => number;
  /** Resize commit handler (plugs directly into `AppShellStage` `on*ResizeEnd`). Records history and persists. */
  readonly onResizeEnd: (committedSize?: number, detail?: PanelResizeDetail) => void;
  /** Directly updates the panel size without recording a learned snap observation. */
  readonly setSize: (nextSize: number) => void;
  /** Resets the current viewport context's size to `defaultSize` without erasing learned snap history. */
  readonly reset: () => void;
}

const DEFAULT_FALLBACK_VIEWPORT_H = 1280;
const DEFAULT_FALLBACK_VIEWPORT_V = 900;
const DWELL_MOVEMENT_TOLERANCE = 2;

function clampSize(value: number, min?: number, max?: number): number {
  let result = Math.round(value);
  if (min !== undefined && result < min) {
    result = Math.round(min);
  }
  if (max !== undefined && result > max) {
    result = Math.round(max);
  }
  return result;
}

function resolveViewport(axis: AdaptivePanelAxis): number {
  if (typeof window === 'undefined') {
    return axis === 'vertical' ? DEFAULT_FALLBACK_VIEWPORT_V : DEFAULT_FALLBACK_VIEWPORT_H;
  }
  const value = axis === 'vertical' ? window.innerHeight : window.innerWidth;
  if (Number.isFinite(value) && value > 0) {
    return value;
  }
  return axis === 'vertical' ? DEFAULT_FALLBACK_VIEWPORT_V : DEFAULT_FALLBACK_VIEWPORT_H;
}

function resolveDefaultStorage(
  explicit: AdaptivePanelStorage | null | undefined,
): AdaptivePanelStorage | null {
  if (explicit !== undefined) {
    return explicit;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function resolveDefaultSizeValue(
  defaultSize: number | ((viewportSize: number) => number),
  viewportSize: number,
  min?: number,
  max?: number,
): number {
  const raw = typeof defaultSize === 'function' ? defaultSize(viewportSize) : defaultSize;
  return clampSize(raw, min, max);
}

interface DragSnapSession {
  activePointer: boolean;
  dwellTimer: ReturnType<typeof setTimeout> | null;
  snapReleased: boolean;
  unlockOffset: number;
  lastRaw: number;
  dwellAnchorRaw: number;
  lastCommitted: number;
}

/**
 * Opt-in adaptive panel sizing hook with per-viewport persistence (inheriting from
 * the nearest saved layout on unvisited window sizes) and learned magnetic snap points.
 *
 * Plugs directly into `AppShellStage` (`navigationWidth` / `onNavigationWidthChange` / `onNavigationResizeEnd`
 * or `inspectorWidth` / `onInspectorWidthChange` / `onInspectorResizeEnd`) and custom splitters.
 */
export function useAdaptivePanelSize({
  id,
  defaultSize,
  min,
  max,
  axis = 'horizontal',
  snap = true,
  storageKeyPrefix = 'unica:panel:',
  storage: explicitStorage,
}: AdaptivePanelSizeOptions): AdaptivePanelSizeResult {
  const storageKey = `${storageKeyPrefix}${id}`;
  const defaultSizeRef = useRef(defaultSize);
  const storageRef = useRef<{ key: string; backend: AdaptivePanelStorage | null } | null>(null);

  useInsertionEffect(() => {
    defaultSizeRef.current = defaultSize;
  }, [defaultSize]);

  const initialViewport =
    axis === 'vertical' ? DEFAULT_FALLBACK_VIEWPORT_V : DEFAULT_FALLBACK_VIEWPORT_H;
  const initialBucketKey = viewportBucketKey(initialViewport);
  const [preferredSize, setPreferredSize] = useState(() =>
    resolveDefaultSizeValue(defaultSize, initialViewport),
  );
  const [learnedSnapPoint, setLearnedSnapPoint] = useState<number | null>(null);
  const [snapped, setSnapped] = useState(false);
  const size = clampSize(preferredSize, min, max);
  const snapPoint =
    snap && learnedSnapPoint !== null ? clampSize(learnedSnapPoint, min, max) : null;

  const persistedRef = useRef<AdaptivePanelPersistedState>({ version: 1, buckets: {} });
  const unsavedBuckets = useRef(new Set<string>());
  const bucketKeyRef = useRef<string>(initialBucketKey);
  const snapPointRef = useRef<number | null>(null);
  const dragRef = useRef<DragSnapSession>({
    activePointer: false,
    dwellTimer: null,
    snapReleased: false,
    unlockOffset: 0,
    lastRaw: size,
    dwellAnchorRaw: size,
    lastCommitted: size,
  });

  const clearDwellTimer = useCallback((): void => {
    const timer = dragRef.current.dwellTimer;
    if (timer !== null) {
      clearTimeout(timer);
      dragRef.current.dwellTimer = null;
    }
  }, []);

  const clearSnapLock = useCallback((): void => {
    clearDwellTimer();
    dragRef.current.snapReleased = false;
    dragRef.current.unlockOffset = 0;
  }, [clearDwellTimer]);

  const applyBucket = useCallback(
    (targetKey: string, viewportSize: number): void => {
      const resolved = resolveBucketEntry(persistedRef.current.buckets, targetKey, viewportSize);
      const nextSize =
        resolved?.entry.size ?? resolveDefaultSizeValue(defaultSizeRef.current, viewportSize);
      const nextSnap = resolved?.entry.snapPoint ?? null;

      bucketKeyRef.current = targetKey;
      snapPointRef.current = nextSnap;
      dragRef.current.lastCommitted = nextSize;
      dragRef.current.lastRaw = nextSize;
      dragRef.current.activePointer = false;
      clearSnapLock();

      setPreferredSize(nextSize);
      setLearnedSnapPoint(nextSnap);
      setSnapped(false);
    },
    [clearSnapLock],
  );

  useIsoLayoutEffect(() => {
    const backend = resolveDefaultStorage(explicitStorage);
    if (storageRef.current?.key !== storageKey || storageRef.current.backend !== backend) {
      storageRef.current = { key: storageKey, backend };
      unsavedBuckets.current.clear();
      persistedRef.current = readAdaptivePanelState(backend, storageKey) ?? {
        version: 1,
        buckets: {},
      };
    }
    const viewport = resolveViewport(axis);
    applyBucket(viewportBucketKey(viewport), viewport);
  }, [axis, explicitStorage, storageKey, applyBucket]);

  useIsoLayoutEffect(() => {
    clearSnapLock();
    setSnapped(false);
  }, [clearSnapLock, min, max, snap]);

  // Switch context smoothly when the window moves between layouts/monitors.
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    let raf = 0;
    const handleViewportResize = (): void => {
      if (raf) {
        return;
      }
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const liveViewport = resolveViewport(axis);
        const nextKey = viewportBucketKey(liveViewport);
        if (nextKey !== bucketKeyRef.current) {
          applyBucket(nextKey, liveViewport);
        }
      });
    };
    window.addEventListener('resize', handleViewportResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleViewportResize);
      if (raf) {
        window.cancelAnimationFrame(raf);
      }
    };
  }, [axis, applyBucket]);

  useEffect(() => clearDwellTimer, [clearDwellTimer]);

  const setSize = useCallback(
    (nextSize: number): void => {
      const clamped = clampSize(nextSize, min, max);
      dragRef.current.activePointer = false;
      clearSnapLock();
      setSnapped(false);
      dragRef.current.lastCommitted = clamped;
      setPreferredSize(clamped);
    },
    [clearSnapLock, max, min],
  );

  const onResize = useCallback(
    (rawSize: number, detail?: PanelResizeDetail): number => {
      const source = detail?.source ?? 'pointer';
      const clampedRaw = clampSize(rawSize, min, max);
      const drag = dragRef.current;

      if (source !== 'pointer') {
        drag.activePointer = false;
        clearSnapLock();
        setSnapped(false);
        drag.lastCommitted = clampedRaw;
        setPreferredSize(clampedRaw);
        return clampedRaw;
      }

      drag.activePointer = true;
      const activeSnap = snap ? snapPointRef.current : null;
      drag.lastRaw = clampedRaw;

      if (activeSnap === null) {
        clearDwellTimer();
        setSnapped(false);
        drag.lastCommitted = clampedRaw;
        setPreferredSize(clampedRaw);
        return clampedRaw;
      }

      const clampedSnap = clampSize(activeSnap, min, max);

      // Reaching a physical stop releases the magnet. The splitter may coalesce
      // all further pointer moves beyond that stop into this one proposal.
      if (
        clampedRaw === Math.round(min ?? -Infinity) ||
        clampedRaw === Math.round(max ?? Infinity)
      ) {
        drag.unlockOffset = 0;
        drag.snapReleased = true;
      }

      // Keep using the released grip position until the gesture ends. Near a bound,
      // taper the offset so the physical endpoint remains reachable from either side.
      let proposed = clampedRaw;
      if (drag.unlockOffset !== 0) {
        const grip = clampedSnap - drag.unlockOffset;
        const edge = clampedRaw < grip ? min : max;
        const scale =
          edge === undefined || clampedRaw === grip
            ? 1
            : Math.min(
                1,
                Math.abs(edge - clampedRaw) /
                  Math.min(DEFAULT_ADAPTIVE_SNAP_RADIUS, Math.abs(edge - grip)),
              );
        proposed = clampSize(clampedRaw + drag.unlockOffset * scale, min, max);
      }
      const inSnapZone = Math.abs(proposed - clampedSnap) <= DEFAULT_ADAPTIVE_SNAP_RADIUS;
      if (!inSnapZone) {
        drag.snapReleased = false;
      }
      if (inSnapZone && !drag.snapReleased) {
        if (
          drag.dwellTimer === null ||
          Math.abs(clampedRaw - drag.dwellAnchorRaw) > DWELL_MOVEMENT_TOLERANCE
        ) {
          clearDwellTimer();
          drag.dwellAnchorRaw = clampedRaw;
          drag.dwellTimer = setTimeout(() => {
            drag.dwellTimer = null;
            drag.snapReleased = true;
            drag.unlockOffset = clampedSnap - drag.lastRaw;
            setSnapped(false);
          }, DEFAULT_ADAPTIVE_DWELL_UNLOCK_MS);
        }
        setSnapped(true);
        drag.lastCommitted = clampedSnap;
        setPreferredSize(clampedSnap);
        return clampedSnap;
      }

      clearDwellTimer();
      setSnapped(false);
      drag.lastCommitted = proposed;
      setPreferredSize(proposed);
      return proposed;
    },
    [clearDwellTimer, clearSnapLock, max, min, snap],
  );

  const onResizeEnd = useCallback(
    (committedSize?: number, detail?: PanelResizeDetail): void => {
      const source = detail?.source ?? 'pointer';
      const wasActivePointer = dragRef.current.activePointer;
      const lastCommitted = dragRef.current.lastCommitted;
      dragRef.current.activePointer = false;
      clearSnapLock();
      setSnapped(false);

      // During a pointer drag, `onResize` already applied magnetic snap / dwell offset
      // into `lastCommitted`, which stays accurate even if the parent hasn't flushed yet.
      const effectiveRaw =
        source === 'pointer' && wasActivePointer
          ? lastCommitted
          : committedSize !== undefined
            ? committedSize
            : lastCommitted;
      const finalSize = clampSize(effectiveRaw, min, max);
      dragRef.current.lastCommitted = finalSize;
      setPreferredSize(finalSize);

      const key = bucketKeyRef.current;
      const nowMs = Date.now();
      const destination = storageRef.current;
      const shared = destination && readAdaptivePanelState(destination.backend, destination.key);
      const local = persistedRef.current.buckets;
      const buckets = { ...(shared?.buckets ?? local) };
      // Only replay writes that the backend declined. Other buckets belong to the
      // latest stored snapshot, including entries pruned by another window.
      for (const pending of unsavedBuckets.current) {
        const entry = local[pending];
        if (!entry || (buckets[pending] && buckets[pending].updatedAt > entry.updatedAt)) {
          unsavedBuckets.current.delete(pending);
        } else {
          buckets[pending] = entry;
        }
      }
      const existing = buckets[key];
      const nextBucket =
        source === 'reset'
          ? {
              size: finalSize,
              samples: existing?.samples ?? [],
              snapPoint: existing ? existing.snapPoint : snapPointRef.current,
              lastSampleAt: existing?.lastSampleAt ?? 0,
              updatedAt: nowMs,
            }
          : recordAdaptiveSample(existing, finalSize, nowMs);
      buckets[key] = nextBucket;
      snapPointRef.current = nextBucket.snapPoint;
      setLearnedSnapPoint(nextBucket.snapPoint);

      const next: AdaptivePanelPersistedState = {
        version: 1,
        buckets: pruneAdaptiveBuckets(buckets, DEFAULT_ADAPTIVE_MAX_BUCKETS, key),
      };
      persistedRef.current = next;
      if (destination?.backend) {
        if (shared && writeAdaptivePanelState(destination.backend, destination.key, next)) {
          unsavedBuckets.current.clear();
        } else {
          unsavedBuckets.current.add(key);
        }
      }
    },
    [clearSnapLock, max, min],
  );

  const reset = useCallback((): void => {
    const liveViewport = resolveViewport(axis);
    const fallback = resolveDefaultSizeValue(defaultSizeRef.current, liveViewport, min, max);
    onResize(fallback, { source: 'reset' });
    onResizeEnd(fallback, { source: 'reset' });
  }, [axis, max, min, onResize, onResizeEnd]);

  return {
    size,
    snapPoint,
    snapped,
    onResize,
    onResizeEnd,
    setSize,
    reset,
  };
}
