import { useCallback, useEffect, useInsertionEffect, useRef, useState } from 'react';
import {
  DEFAULT_ADAPTIVE_DWELL_UNLOCK_MS,
  DEFAULT_ADAPTIVE_MAX_BUCKETS,
  DEFAULT_ADAPTIVE_SNAP_RADIUS,
  DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE,
  pruneAdaptiveBuckets,
  readAdaptivePanelState,
  recordAdaptiveSample,
  resolveBucketEntry,
  viewportBucketKey,
  writeAdaptivePanelState,
  type AdaptivePanelAxis,
  type AdaptivePanelBucketState,
  type AdaptivePanelPersistedState,
  type AdaptivePanelResizeDetail,
  type AdaptivePanelResizeSource,
  type AdaptivePanelStorage,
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
  readonly onResize: (rawSize: number, detail?: AdaptivePanelResizeDetail) => number;
  /** Resize commit handler (plugs directly into `AppShellStage` `on*ResizeEnd`). Records history and persists. */
  readonly onResizeEnd: (committedSize?: number, detail?: AdaptivePanelResizeDetail) => void;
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
  dwellUnlocked: boolean;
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
  const storageRef = useRef<AdaptivePanelStorage | null>(null);

  useInsertionEffect(() => {
    defaultSizeRef.current = defaultSize;
    storageRef.current = resolveDefaultStorage(explicitStorage);
  });

  const initialViewport =
    axis === 'vertical' ? DEFAULT_FALLBACK_VIEWPORT_V : DEFAULT_FALLBACK_VIEWPORT_H;
  const initialBucketKey = viewportBucketKey(
    initialViewport,
    DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE,
  );
  const initialFallbackSize = resolveDefaultSizeValue(defaultSize, initialViewport, min, max);

  const persistedRef = useRef<AdaptivePanelPersistedState>({ version: 1, buckets: {} });
  const bucketKeyRef = useRef<string>(initialBucketKey);
  const sizeRef = useRef<number>(initialFallbackSize);
  const snapPointRef = useRef<number | null>(null);
  const dragRef = useRef<DragSnapSession>({
    activePointer: false,
    dwellTimer: null,
    dwellUnlocked: false,
    unlockOffset: 0,
    lastRaw: initialFallbackSize,
    dwellAnchorRaw: initialFallbackSize,
    lastCommitted: initialFallbackSize,
  });

  const [size, setSizeState] = useState<number>(initialFallbackSize);
  const [snapPoint, setSnapPoint] = useState<number | null>(null);
  const [snapped, setSnapped] = useState<boolean>(false);

  const clearDwellTimer = useCallback((): void => {
    const timer = dragRef.current.dwellTimer;
    if (timer !== null) {
      clearTimeout(timer);
      dragRef.current.dwellTimer = null;
    }
  }, []);

  const resetDragSession = useCallback((): void => {
    clearDwellTimer();
    dragRef.current.activePointer = false;
    dragRef.current.dwellUnlocked = false;
    dragRef.current.unlockOffset = 0;
  }, [clearDwellTimer]);

  const applyBucket = useCallback(
    (targetKey: string, viewportSize: number, persisted: AdaptivePanelPersistedState): void => {
      const resolved = resolveBucketEntry(persisted.buckets, targetKey, viewportSize);
      const resolvedSnap =
        snap && resolved && resolved.entry.snapPoint !== null
          ? clampSize(resolved.entry.snapPoint, min, max)
          : null;
      const resolvedSize = resolved
        ? clampSize(resolved.entry.size, min, max)
        : resolveDefaultSizeValue(defaultSizeRef.current, viewportSize, min, max);

      bucketKeyRef.current = targetKey;
      sizeRef.current = resolvedSize;
      snapPointRef.current = resolvedSnap;
      dragRef.current.lastCommitted = resolvedSize;
      dragRef.current.lastRaw = resolvedSize;
      resetDragSession();

      setSizeState(resolvedSize);
      setSnapPoint(resolvedSnap);
      setSnapped(false);
    },
    [max, min, resetDragSession, snap],
  );

  // Hydrate persisted state before first paint (SSR-safe: skips on server, zero flash on client).
  useIsoLayoutEffect(() => {
    const liveViewport = resolveViewport(axis);
    const liveKey = viewportBucketKey(liveViewport, DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE);
    const loaded = readAdaptivePanelState(resolveDefaultStorage(explicitStorage), storageKey);
    persistedRef.current = loaded;
    applyBucket(liveKey, liveViewport, loaded);
  }, [axis, explicitStorage, storageKey, applyBucket]);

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
        const nextKey = viewportBucketKey(liveViewport, DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE);
        if (nextKey !== bucketKeyRef.current) {
          applyBucket(nextKey, liveViewport, persistedRef.current);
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
      sizeRef.current = clamped;
      dragRef.current.lastCommitted = clamped;
      setSizeState(clamped);
    },
    [max, min],
  );

  const onResize = useCallback(
    (rawSize: number, detail?: AdaptivePanelResizeDetail): number => {
      const source: AdaptivePanelResizeSource = detail?.source ?? 'pointer';
      const clampedRaw = clampSize(rawSize, min, max);
      const drag = dragRef.current;

      if (source !== 'pointer') {
        resetDragSession();
        setSnapped(false);
        sizeRef.current = clampedRaw;
        drag.lastCommitted = clampedRaw;
        setSizeState(clampedRaw);
        return clampedRaw;
      }

      drag.activePointer = true;
      const activeSnap = snap ? snapPointRef.current : null;
      drag.lastRaw = clampedRaw;

      if (activeSnap === null) {
        clearDwellTimer();
        setSnapped(false);
        sizeRef.current = clampedRaw;
        drag.lastCommitted = clampedRaw;
        setSizeState(clampedRaw);
        return clampedRaw;
      }

      const clampedSnap = clampSize(activeSnap, min, max);

      if (drag.dwellUnlocked) {
        const adjusted = clampSize(clampedRaw + drag.unlockOffset, min, max);
        if (Math.abs(adjusted - clampedSnap) > DEFAULT_ADAPTIVE_SNAP_RADIUS) {
          drag.dwellUnlocked = false;
          drag.unlockOffset = 0;
        }
        setSnapped(false);
        sizeRef.current = adjusted;
        drag.lastCommitted = adjusted;
        setSizeState(adjusted);
        return adjusted;
      }

      if (Math.abs(clampedRaw - clampedSnap) <= DEFAULT_ADAPTIVE_SNAP_RADIUS) {
        if (
          drag.dwellTimer === null ||
          Math.abs(clampedRaw - drag.dwellAnchorRaw) > DWELL_MOVEMENT_TOLERANCE
        ) {
          clearDwellTimer();
          drag.dwellAnchorRaw = clampedRaw;
          drag.dwellTimer = setTimeout(() => {
            drag.dwellTimer = null;
            drag.dwellUnlocked = true;
            drag.unlockOffset = clampedSnap - drag.lastRaw;
            setSnapped(false);
          }, DEFAULT_ADAPTIVE_DWELL_UNLOCK_MS);
        }
        setSnapped(true);
        sizeRef.current = clampedSnap;
        drag.lastCommitted = clampedSnap;
        setSizeState(clampedSnap);
        return clampedSnap;
      }

      clearDwellTimer();
      setSnapped(false);
      sizeRef.current = clampedRaw;
      drag.lastCommitted = clampedRaw;
      setSizeState(clampedRaw);
      return clampedRaw;
    },
    [clearDwellTimer, max, min, resetDragSession, snap],
  );

  const persistBucketUpdate = useCallback(
    (key: string, nextBucket: AdaptivePanelBucketState): void => {
      const pruned = pruneAdaptiveBuckets(
        { ...persistedRef.current.buckets, [key]: nextBucket },
        DEFAULT_ADAPTIVE_MAX_BUCKETS,
        key,
      );
      const nextPersisted: AdaptivePanelPersistedState = { version: 1, buckets: pruned };
      persistedRef.current = nextPersisted;
      writeAdaptivePanelState(storageRef.current, storageKey, nextPersisted);
    },
    [storageKey],
  );

  const onResizeEnd = useCallback(
    (committedSize?: number, detail?: AdaptivePanelResizeDetail): void => {
      const source: AdaptivePanelResizeSource = detail?.source ?? 'pointer';
      const wasActivePointer = dragRef.current.activePointer;
      const lastCommitted = dragRef.current.lastCommitted;
      resetDragSession();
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
      sizeRef.current = finalSize;
      dragRef.current.lastCommitted = finalSize;
      setSizeState(finalSize);

      const key = bucketKeyRef.current;
      const nowMs = Date.now();
      const existing = persistedRef.current.buckets[key];

      if (source === 'reset') {
        const updatedBucket: AdaptivePanelBucketState = {
          size: finalSize,
          samples: existing?.samples ?? [],
          snapPoint: existing?.snapPoint ?? snapPointRef.current,
          lastSampleAt: existing?.lastSampleAt ?? 0,
          updatedAt: nowMs,
        };
        persistBucketUpdate(key, updatedBucket);
        return;
      }

      const nextBucket = recordAdaptiveSample(existing, finalSize, nowMs);
      const nextSnap =
        snap && nextBucket.snapPoint !== null ? clampSize(nextBucket.snapPoint, min, max) : null;

      snapPointRef.current = nextSnap;
      setSnapPoint(nextSnap);
      persistBucketUpdate(key, nextBucket);
    },
    [max, min, persistBucketUpdate, resetDragSession, snap],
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
