import { useCallback, useEffect, useInsertionEffect, useRef, useState } from 'react';
import {
  DEFAULT_ADAPTIVE_BANDWIDTH,
  DEFAULT_ADAPTIVE_DWELL_UNLOCK_MS,
  DEFAULT_ADAPTIVE_HALF_LIFE,
  DEFAULT_ADAPTIVE_HYSTERESIS,
  DEFAULT_ADAPTIVE_MAX_BUCKETS,
  DEFAULT_ADAPTIVE_MAX_SAMPLES,
  DEFAULT_ADAPTIVE_MERGE_WINDOW_MS,
  DEFAULT_ADAPTIVE_MIN_WEIGHT,
  DEFAULT_ADAPTIVE_SNAP_RADIUS,
  DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE,
  estimateSnapPoint,
  pruneAdaptiveBuckets,
  readAdaptivePanelState,
  recordAdaptiveSample,
  viewportBucketKey,
  writeAdaptivePanelState,
  type AdaptivePanelAxis,
  type AdaptivePanelBucketState,
  type AdaptivePanelPersistedState,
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
  /** Width/height quantization step for viewport context buckets. Set to `0` to share one global bucket. */
  readonly viewportBucketSize?: number | undefined;
  /** Storage key prefix. Defaults to `'unica:panel:'`. */
  readonly storageKeyPrefix?: string | undefined;
  /** Custom storage backend; defaults to `window.localStorage`. Pass `null` for memory-only state. */
  readonly storage?: AdaptivePanelStorage | null | undefined;
  /** Seed observations when no persisted history exists for the initial bucket. */
  readonly initialSamples?: readonly number[] | undefined;
  /** Magnetic snap pull radius in pixels around the learned snap point. Defaults to `10`. */
  readonly snapRadius?: number | undefined;
  /** Dwell time (ms) inside the snap zone before magnetic lock releases without a jump. Defaults to `300`. */
  readonly dwellUnlockMs?: number | undefined;
  /** Window (ms) within which consecutive resizes merge into a single sample. Defaults to `2000`. */
  readonly mergeWindowMs?: number | undefined;
  /** Recency half-life in observations. Defaults to `5`. */
  readonly halfLife?: number | undefined;
  /** Minimum weighted KDE density required to activate a snap point. Defaults to `2.5`. */
  readonly minWeight?: number | undefined;
  /** Gaussian kernel bandwidth in pixels. Defaults to `12`. */
  readonly bandwidth?: number | undefined;
  /** Hysteresis radius in pixels stabilizing existing snap points. Defaults to `10`. */
  readonly hysteresis?: number | undefined;
  /** Maximum samples retained per viewport bucket. Defaults to `24`. */
  readonly maxSamples?: number | undefined;
  /** Maximum viewport buckets retained in storage. Defaults to `12`. */
  readonly maxBuckets?: number | undefined;
  /** Clock provider for deterministic testing. Defaults to `Date.now`. */
  readonly now?: (() => number) | undefined;
}

export interface AdaptivePanelSizeResult {
  /** Current panel size in pixels. */
  readonly size: number;
  /** Active learned snap point for the current viewport bucket, or `null` before enough history accumulates. */
  readonly snapPoint: number | null;
  /** Whether the current drag position is magnetically snapped to `snapPoint`. */
  readonly snapped: boolean;
  /** Current viewport context bucket key (e.g. `'vp-1440'` or `'global'`). */
  readonly bucket: string;
  /** Observation history for the current viewport bucket. */
  readonly samples: readonly number[];
  /** Live resize handler (compatible with `AppShellStage` `on*WidthChange`). Returns the effective (possibly snapped) size. */
  readonly onResize: (rawSize: number, source?: AdaptivePanelResizeSource) => number;
  /** Resize commit handler (compatible with `AppShellStage` `on*ResizeEnd`). Records history and persists. */
  readonly onResizeEnd: (committedSize?: number, source?: AdaptivePanelResizeSource) => void;
  /** Directly updates the panel size without recording a KDE observation. */
  readonly setSize: (nextSize: number) => void;
  /** Resets the current viewport bucket's size to `defaultSize` without erasing learned history. */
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
  dwellTimer: ReturnType<typeof setTimeout> | null;
  dwellUnlocked: boolean;
  unlockOffset: number;
  lastRaw: number;
  dwellAnchorRaw: number;
  lastCommitted: number;
}

/**
 * Opt-in adaptive panel sizing hook with viewport-context persistence and
 * recency-weighted KDE magnetic snap points.
 *
 * Plugs directly into `AppShellStage` (`navigationWidth`/`onNavigationWidthChange`/`onNavigationResizeEnd`
 * or `inspectorWidth`/`onInspectorWidthChange`/`onInspectorResizeEnd`) as well as custom splitters.
 */
export function useAdaptivePanelSize({
  id,
  defaultSize,
  min,
  max,
  axis = 'horizontal',
  viewportBucketSize = DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE,
  storageKeyPrefix = 'unica:panel:',
  storage: explicitStorage,
  initialSamples,
  snapRadius = DEFAULT_ADAPTIVE_SNAP_RADIUS,
  dwellUnlockMs = DEFAULT_ADAPTIVE_DWELL_UNLOCK_MS,
  mergeWindowMs = DEFAULT_ADAPTIVE_MERGE_WINDOW_MS,
  halfLife = DEFAULT_ADAPTIVE_HALF_LIFE,
  minWeight = DEFAULT_ADAPTIVE_MIN_WEIGHT,
  bandwidth = DEFAULT_ADAPTIVE_BANDWIDTH,
  hysteresis = DEFAULT_ADAPTIVE_HYSTERESIS,
  maxSamples = DEFAULT_ADAPTIVE_MAX_SAMPLES,
  maxBuckets = DEFAULT_ADAPTIVE_MAX_BUCKETS,
  now = Date.now,
}: AdaptivePanelSizeOptions): AdaptivePanelSizeResult {
  const storageKey = `${storageKeyPrefix}${id}`;
  const defaultSizeRef = useRef(defaultSize);
  const nowRef = useRef(now);
  const storageRef = useRef<AdaptivePanelStorage | null>(null);
  const initialSamplesRef = useRef(initialSamples);

  useInsertionEffect(() => {
    defaultSizeRef.current = defaultSize;
    nowRef.current = now;
    storageRef.current = resolveDefaultStorage(explicitStorage);
    initialSamplesRef.current = initialSamples;
  });

  const initialViewport =
    axis === 'vertical' ? DEFAULT_FALLBACK_VIEWPORT_V : DEFAULT_FALLBACK_VIEWPORT_H;
  const initialBucketKey = viewportBucketKey(initialViewport, viewportBucketSize);
  const initialFallbackSize = resolveDefaultSizeValue(defaultSize, initialViewport, min, max);
  const initialSnap =
    initialSamples && initialSamples.length > 0
      ? estimateSnapPoint(initialSamples, null, { bandwidth, halfLife, minWeight, hysteresis })
      : null;

  const persistedRef = useRef<AdaptivePanelPersistedState>({ version: 1, buckets: {} });
  const bucketKeyRef = useRef<string>(initialBucketKey);
  const sizeRef = useRef<number>(initialFallbackSize);
  const snapPointRef = useRef<number | null>(initialSnap);
  const dragRef = useRef<DragSnapSession>({
    dwellTimer: null,
    dwellUnlocked: false,
    unlockOffset: 0,
    lastRaw: initialFallbackSize,
    dwellAnchorRaw: initialFallbackSize,
    lastCommitted: initialFallbackSize,
  });

  const [bucket, setBucket] = useState<string>(initialBucketKey);
  const [size, setSizeState] = useState<number>(initialFallbackSize);
  const [snapPoint, setSnapPoint] = useState<number | null>(initialSnap);
  const [snapped, setSnapped] = useState<boolean>(false);
  const [samples, setSamples] = useState<readonly number[]>(initialSamples ?? []);

  const clearDwellTimer = useCallback((): void => {
    const timer = dragRef.current.dwellTimer;
    if (timer !== null) {
      clearTimeout(timer);
      dragRef.current.dwellTimer = null;
    }
  }, []);

  const resetDragSession = useCallback((): void => {
    clearDwellTimer();
    dragRef.current.dwellUnlocked = false;
    dragRef.current.unlockOffset = 0;
  }, [clearDwellTimer]);

  const applyBucket = useCallback(
    (
      targetKey: string,
      viewportSize: number,
      persisted: AdaptivePanelPersistedState,
      seedSamples?: readonly number[],
    ): void => {
      const existing = persisted.buckets[targetKey];
      const estimator = { bandwidth, halfLife, minWeight, hysteresis };
      const resolvedSamples = existing?.samples ?? seedSamples ?? [];
      const resolvedSnap =
        existing !== undefined
          ? existing.snapPoint
          : resolvedSamples.length > 0
            ? estimateSnapPoint(resolvedSamples, null, estimator)
            : null;
      const resolvedSize =
        existing !== undefined
          ? clampSize(existing.size, min, max)
          : resolveDefaultSizeValue(defaultSizeRef.current, viewportSize, min, max);

      bucketKeyRef.current = targetKey;
      sizeRef.current = resolvedSize;
      snapPointRef.current = resolvedSnap;
      dragRef.current.lastCommitted = resolvedSize;
      dragRef.current.lastRaw = resolvedSize;
      resetDragSession();

      setBucket(targetKey);
      setSizeState(resolvedSize);
      setSnapPoint(resolvedSnap);
      setSamples(resolvedSamples);
      setSnapped(false);
    },
    [bandwidth, halfLife, hysteresis, max, min, minWeight, resetDragSession],
  );

  // Hydrate persisted state before first paint (SSR-safe: skips on server, zero flash on client).
  useIsoLayoutEffect(() => {
    const liveViewport = resolveViewport(axis);
    const liveKey = viewportBucketKey(liveViewport, viewportBucketSize);
    const loaded = readAdaptivePanelState(storageRef.current, storageKey);
    persistedRef.current = loaded;
    applyBucket(liveKey, liveViewport, loaded, initialSamplesRef.current);
  }, [axis, storageKey, viewportBucketSize, applyBucket]);

  // Switch context buckets automatically when the browser window moves between zones/monitors.
  useEffect(() => {
    if (typeof window === 'undefined' || viewportBucketSize <= 0) {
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
        const nextKey = viewportBucketKey(liveViewport, viewportBucketSize);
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
  }, [axis, viewportBucketSize, applyBucket]);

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
    (rawSize: number, source: AdaptivePanelResizeSource = 'pointer'): number => {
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

      const activeSnap = snapPointRef.current;
      drag.lastRaw = clampedRaw;

      if (activeSnap === null || snapRadius <= 0) {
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
        if (Math.abs(adjusted - clampedSnap) > snapRadius) {
          drag.dwellUnlocked = false;
          drag.unlockOffset = 0;
        }
        setSnapped(false);
        sizeRef.current = adjusted;
        drag.lastCommitted = adjusted;
        setSizeState(adjusted);
        return adjusted;
      }

      if (Math.abs(clampedRaw - clampedSnap) <= snapRadius) {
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
          }, dwellUnlockMs);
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
    [clearDwellTimer, dwellUnlockMs, max, min, resetDragSession, snapRadius],
  );

  const persistBucketUpdate = useCallback(
    (key: string, nextBucket: AdaptivePanelBucketState): void => {
      const pruned = pruneAdaptiveBuckets(
        { ...persistedRef.current.buckets, [key]: nextBucket },
        maxBuckets,
        key,
      );
      const nextPersisted: AdaptivePanelPersistedState = { version: 1, buckets: pruned };
      persistedRef.current = nextPersisted;
      writeAdaptivePanelState(storageRef.current, storageKey, nextPersisted);
    },
    [maxBuckets, storageKey],
  );

  const onResizeEnd = useCallback(
    (committedSize?: number, source: AdaptivePanelResizeSource = 'pointer'): void => {
      resetDragSession();
      setSnapped(false);

      const finalSize = clampSize(
        committedSize !== undefined ? committedSize : dragRef.current.lastCommitted,
        min,
        max,
      );
      sizeRef.current = finalSize;
      dragRef.current.lastCommitted = finalSize;
      setSizeState(finalSize);

      const key = bucketKeyRef.current;
      const nowMs = nowRef.current();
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

      const nextBucket = recordAdaptiveSample(existing, finalSize, nowMs, {
        bandwidth,
        halfLife,
        minWeight,
        hysteresis,
        mergeWindowMs,
        maxSamples,
      });

      snapPointRef.current = nextBucket.snapPoint;
      setSnapPoint(nextBucket.snapPoint);
      setSamples(nextBucket.samples);
      persistBucketUpdate(key, nextBucket);
    },
    [
      bandwidth,
      halfLife,
      hysteresis,
      max,
      maxSamples,
      mergeWindowMs,
      min,
      minWeight,
      persistBucketUpdate,
      resetDragSession,
    ],
  );

  const reset = useCallback((): void => {
    const liveViewport = resolveViewport(axis);
    const fallback = resolveDefaultSizeValue(defaultSizeRef.current, liveViewport, min, max);
    onResize(fallback, 'reset');
    onResizeEnd(fallback, 'reset');
  }, [axis, max, min, onResize, onResizeEnd]);

  return {
    size,
    snapPoint,
    snapped,
    bucket,
    samples,
    onResize,
    onResizeEnd,
    setSize,
    reset,
  };
}
