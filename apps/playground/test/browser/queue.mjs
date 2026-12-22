import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { identity } from './catalog.mjs';

export function reservations(catalog, exclusive) {
  const keys = new Set(catalog.map(identity));
  const result = new Map();
  for (const [resource, pairs] of Object.entries(exclusive)) {
    for (const pair of pairs) {
      const key = JSON.stringify(pair);
      assert.ok(keys.has(key), `Stale ${resource} reservation: ${key}`);
      assert.ok(!result.has(key), `Duplicate reservation: ${key}`);
      result.set(key, resource);
    }
  }
  return result;
}

function localLimit(file) {
  try {
    return readFileSync('/sys/fs/cgroup/' + file, 'utf8').trim();
  } catch (error) {
    // A non-delegated controller has no additional limit below the host.
    return error.code === 'ENOENT' ? 'max' : '';
  }
}

export function workerCount(request, profile) {
  const [quota, period] = localLimit('cpu.max').split(' ');
  const memory = localLimit('memory.max');
  const tested =
    profile === '1' &&
    existsSync('/sys/fs/cgroup/cgroup.controllers') &&
    availableParallelism() >= 8 &&
    (quota === 'max' || (Number(period) > 0 && Number(quota) / Number(period) >= 8)) &&
    (memory === 'max' || Number(memory) >= 16 * 1024 ** 3);
  const limit = tested ? 2 : 1;
  if (request === undefined) {
    return limit;
  }
  assert.ok(
    request === '1' || (request === '2' && tested),
    `Invalid workers setting. Use workers=1 for serial diagnostics (limit ${limit})`,
  );
  return Number(request);
}

// Drain the queue before and after each shared resource, including cleanup.
// A worker may take another case only after its previous connection has closed.
export async function schedule(cases, workers, resources, signal, run) {
  const stop = new AbortController();
  const running = AbortSignal.any([signal, stop.signal]);
  let next = 0;
  async function consume() {
    try {
      while (!running.aborted && next < cases.length && !resources.has(identity(cases[next]))) {
        await run(cases[next++], running, workers === 1);
      }
    } catch (error) {
      stop.abort(error);
    }
  }
  running.throwIfAborted();
  while (next < cases.length) {
    const resource = resources.get(identity(cases[next]));
    if (resource) {
      await run(cases[next++], running, resource === 'ssr');
    } else {
      await Promise.all(Array.from({ length: workers }, consume));
    }
    running.throwIfAborted();
  }
}
