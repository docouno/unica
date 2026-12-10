export type AdaptivePanelAxis = 'horizontal' | 'vertical';

export type PanelResizeSource = 'pointer' | 'keyboard' | 'reset';

export interface PanelResizeDetail {
  readonly source: PanelResizeSource;
  /** Smallest size the splitter can currently apply, in pixels. */
  readonly min: number;
  /** Largest size the splitter can currently apply, in pixels. */
  readonly max: number;
}

export interface AdaptivePanelStorage {
  readonly getItem: (key: string) => string | null;
  readonly setItem: (key: string, value: string) => void;
  readonly removeItem?: ((key: string) => void) | undefined;
}

export interface AdaptivePanelBucketState {
  readonly size: number;
  readonly samples: readonly number[];
  readonly snapPoint: number | null;
  readonly lastSampleAt: number;
  readonly updatedAt: number;
}

export interface AdaptivePanelPersistedState {
  readonly version: 1;
  readonly buckets: Readonly<Record<string, AdaptivePanelBucketState>>;
}

export interface AdaptiveSnapEstimatorOptions {
  readonly bandwidth?: number | undefined;
  readonly halfLife?: number | undefined;
  readonly minWeight?: number | undefined;
  readonly hysteresis?: number | undefined;
}

export interface AdaptiveSampleOptions extends AdaptiveSnapEstimatorOptions {
  readonly mergeWindowMs?: number | undefined;
  readonly maxSamples?: number | undefined;
}

export const DEFAULT_ADAPTIVE_BANDWIDTH = 12;
export const DEFAULT_ADAPTIVE_HALF_LIFE = 5;
export const DEFAULT_ADAPTIVE_MIN_WEIGHT = 2.5;
export const DEFAULT_ADAPTIVE_HYSTERESIS = 10;
export const DEFAULT_ADAPTIVE_SNAP_RADIUS = 10;
export const DEFAULT_ADAPTIVE_DWELL_UNLOCK_MS = 300;
export const DEFAULT_ADAPTIVE_MERGE_WINDOW_MS = 2000;
export const DEFAULT_ADAPTIVE_MAX_SAMPLES = 24;
export const DEFAULT_ADAPTIVE_MAX_BUCKETS = 12;
export const DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE = 160;

/**
 * Quantizes a viewport width or height into a stable context bucket so distinct
 * window layouts maintain independent panel preferences without fragmenting on
 * minor window adjustments.
 */
export function viewportBucketKey(
  viewportSize: number,
  bucketSize: number = DEFAULT_ADAPTIVE_VIEWPORT_BUCKET_SIZE,
): string {
  if (!Number.isFinite(bucketSize) || bucketSize <= 0) {
    return 'global';
  }
  const safeViewport = Number.isFinite(viewportSize) && viewportSize > 0 ? viewportSize : 1280;
  const step = Math.max(1, Math.round(bucketSize));
  const quantized = Math.max(step, Math.round(safeViewport / step) * step);
  return `vp-${quantized}`;
}

function parseViewportBucket(key: string): number | null {
  if (!key.startsWith('vp-')) {
    return null;
  }
  const value = Number(key.slice(3));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Resolves the saved bucket for `targetKey`, or falls back to the nearest saved
 * viewport bucket so resizing a window into an unvisited viewport never snaps
 * the panel back to its factory default.
 */
export function resolveBucketEntry(
  buckets: Readonly<Record<string, AdaptivePanelBucketState>>,
  targetKey: string,
  viewportSize: number,
): { readonly entry: AdaptivePanelBucketState; readonly exact: boolean } | null {
  const exact = buckets[targetKey];
  if (exact) {
    return { entry: exact, exact: true };
  }
  const entries = Object.entries(buckets);
  if (entries.length === 0) {
    return null;
  }

  let best: AdaptivePanelBucketState | null = null;
  let bestDistance = Infinity;
  let bestUpdated = -Infinity;

  for (const [key, candidate] of entries) {
    const parsed = parseViewportBucket(key);
    const distance = parsed !== null ? Math.abs(parsed - viewportSize) : Infinity;
    if (
      best === null ||
      distance < bestDistance ||
      (distance === bestDistance && candidate.updatedAt > bestUpdated)
    ) {
      best = candidate;
      bestDistance = distance;
      bestUpdated = candidate.updatedAt;
    }
  }

  return best ? { entry: best, exact: false } : null;
}

function kernelDensityAt(
  position: number,
  samples: readonly number[],
  bandwidth: number,
  halfLife: number,
): number {
  const n = samples.length;
  const invTwoSigmaSq = 1 / (2 * bandwidth * bandwidth);
  let total = 0;
  for (let i = 0; i < n; i += 1) {
    const sample = samples[i]!;
    const age = n - 1 - i;
    const weight = Math.pow(0.5, age / halfLife);
    const diff = position - sample;
    total += weight * Math.exp(-(diff * diff) * invTwoSigmaSq);
  }
  return total;
}

/**
 * Estimates a preferred panel snap point via recency-weighted Gaussian KDE using
 * sample-centered peak search and local integer hill-climbing (O(N^2), independent
 * of pixel span). Returns `null` until accumulated weight reaches `minWeight`,
 * and stabilizes existing snap points within `±hysteresis` px to prevent jitter.
 */
export function estimateSnapPoint(
  samples: readonly number[],
  currentSnap: number | null,
  options?: AdaptiveSnapEstimatorOptions,
): number | null {
  if (samples.length === 0) {
    return null;
  }

  const bandwidth = Math.max(1, options?.bandwidth ?? DEFAULT_ADAPTIVE_BANDWIDTH);
  const halfLife = Math.max(0.5, options?.halfLife ?? DEFAULT_ADAPTIVE_HALF_LIFE);
  const minWeight = Math.max(0.5, options?.minWeight ?? DEFAULT_ADAPTIVE_MIN_WEIGHT);
  const hysteresis = Math.max(0, options?.hysteresis ?? DEFAULT_ADAPTIVE_HYSTERESIS);

  const halfStep = Math.max(1, Math.round(bandwidth / 2));
  const candidates = new Set<number>();
  let minSample = Infinity;
  let maxSample = -Infinity;

  for (const sample of samples) {
    const rounded = Math.round(sample);
    if (rounded < minSample) {
      minSample = rounded;
    }
    if (rounded > maxSample) {
      maxSample = rounded;
    }
    candidates.add(rounded);
    candidates.add(rounded - halfStep);
    candidates.add(rounded + halfStep);
  }

  let bestPos = minSample;
  let bestWeight = -1;
  const scored: { pos: number; density: number }[] = [];

  for (const x of candidates) {
    if (x < minSample || x > maxSample) {
      continue;
    }
    const density = kernelDensityAt(x, samples, bandwidth, halfLife);
    scored.push({ pos: x, density });
    if (density > bestWeight || (density === bestWeight && x < bestPos)) {
      bestWeight = density;
      bestPos = x;
    }
  }

  // Refine around the strongest peaks by local ±1px hill climbing.
  scored.sort((a, b) => b.density - a.density);
  const maxRefines = Math.min(3, scored.length);
  for (let i = 0; i < maxRefines; i += 1) {
    let pos = scored[i]!.pos;
    let weight = scored[i]!.density;
    for (let step = 0; step < Math.ceil(bandwidth); step += 1) {
      let moved = false;
      for (const delta of [-1, 1]) {
        const next = pos + delta;
        if (next < minSample || next > maxSample) {
          continue;
        }
        const nextWeight = kernelDensityAt(next, samples, bandwidth, halfLife);
        if (nextWeight > weight) {
          pos = next;
          weight = nextWeight;
          moved = true;
        }
      }
      if (!moved) {
        break;
      }
    }
    if (weight > bestWeight || (weight === bestWeight && pos < bestPos)) {
      bestWeight = weight;
      bestPos = pos;
    }
  }

  if (bestWeight < minWeight) {
    return null;
  }

  if (currentSnap !== null && Math.abs(bestPos - currentSnap) <= hysteresis) {
    const existingDensity = kernelDensityAt(currentSnap, samples, bandwidth, halfLife);
    if (existingDensity >= minWeight) {
      return currentSnap;
    }
  }

  return Math.round(bestPos);
}

/**
 * Records a completed resize into a viewport bucket's history, collapsing rapid
 * adjustments within `mergeWindowMs` into a single observation and recomputing
 * the bucket's KDE snap point.
 */
export function recordAdaptiveSample(
  bucket: AdaptivePanelBucketState | undefined,
  value: number,
  nowMs: number,
  options?: AdaptiveSampleOptions,
): AdaptivePanelBucketState {
  const rounded = Math.round(value);
  const mergeWindowMs = Math.max(0, options?.mergeWindowMs ?? DEFAULT_ADAPTIVE_MERGE_WINDOW_MS);
  const maxSamples = Math.max(3, options?.maxSamples ?? DEFAULT_ADAPTIVE_MAX_SAMPLES);

  const prevSamples = bucket?.samples ?? [];
  const withinMergeWindow =
    bucket !== undefined && prevSamples.length > 0 && nowMs - bucket.lastSampleAt < mergeWindowMs;

  const nextSamples = withinMergeWindow
    ? [...prevSamples.slice(0, -1), rounded]
    : [...prevSamples, rounded].slice(-maxSamples);

  const nextSnap = estimateSnapPoint(nextSamples, bucket?.snapPoint ?? null, options);

  return {
    size: rounded,
    samples: nextSamples,
    snapPoint: nextSnap,
    lastSampleAt: nowMs,
    updatedAt: nowMs,
  };
}

/**
 * Prunes the least-recently-used viewport buckets when the persisted map exceeds
 * `maxBuckets`, always retaining `preserveKey` when provided.
 */
export function pruneAdaptiveBuckets(
  buckets: Readonly<Record<string, AdaptivePanelBucketState>>,
  maxBuckets: number = DEFAULT_ADAPTIVE_MAX_BUCKETS,
  preserveKey?: string,
): Record<string, AdaptivePanelBucketState> {
  const entries = Object.entries(buckets);
  if (entries.length <= maxBuckets) {
    return { ...buckets };
  }
  entries.sort((a, b) => {
    if (a[0] === preserveKey) {
      return -1;
    }
    if (b[0] === preserveKey) {
      return 1;
    }
    return b[1].updatedAt - a[1].updatedAt;
  });
  return Object.fromEntries(entries.slice(0, maxBuckets));
}

function isValidBucket(value: unknown): value is AdaptivePanelBucketState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.size !== 'number' ||
    !Number.isFinite(candidate.size) ||
    !Array.isArray(candidate.samples) ||
    !candidate.samples.every((item) => typeof item === 'number' && Number.isFinite(item)) ||
    (candidate.snapPoint !== null &&
      (typeof candidate.snapPoint !== 'number' || !Number.isFinite(candidate.snapPoint))) ||
    typeof candidate.lastSampleAt !== 'number' ||
    typeof candidate.updatedAt !== 'number'
  ) {
    return false;
  }
  return true;
}

export function readAdaptivePanelState(
  storage: AdaptivePanelStorage | null,
  storageKey: string,
): AdaptivePanelPersistedState | null {
  if (!storage) {
    return null;
  }
  let raw: string | null;
  try {
    raw = storage.getItem(storageKey);
  } catch {
    // An unreadable record may contain another window's preferences.
    return null;
  }
  try {
    if (!raw) {
      return { version: 1, buckets: {} };
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed as Record<string, unknown>).version !== 1 ||
      typeof (parsed as Record<string, unknown>).buckets !== 'object' ||
      (parsed as Record<string, unknown>).buckets === null
    ) {
      return { version: 1, buckets: {} };
    }
    const rawBuckets = (parsed as Record<string, unknown>).buckets as Record<string, unknown>;
    const valid: Record<string, AdaptivePanelBucketState> = {};
    for (const [key, entry] of Object.entries(rawBuckets)) {
      if (isValidBucket(entry)) {
        valid[key] = entry;
      }
    }
    return { version: 1, buckets: valid };
  } catch {
    return { version: 1, buckets: {} };
  }
}

export function writeAdaptivePanelState(
  storage: AdaptivePanelStorage,
  storageKey: string,
  state: AdaptivePanelPersistedState,
): boolean {
  try {
    storage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
