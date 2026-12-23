// @vitest-environment node
import { expect, it } from 'vitest';
import { identity } from './catalog.mjs';
import { reservations, schedule, workerCount } from './queue.mjs';

const cases = ['one', 'two', 'render', 'three', 'clipboard', 'four', 'timing', 'five'].map(
  (name) => ({
    suite: 'sample',
    name,
  }),
);
const resources = new Map([
  [identity(cases[2]), 'ssr'],
  [identity(cases[4]), 'clipboard'],
  [identity(cases[6]), 'timing'],
]);

it('rejects stale and duplicate reservations before scheduling', () => {
  const ssr = [['sample', 'render']];
  const clipboard = [['sample', 'clipboard']];
  const timing = [['sample', 'timing']];
  expect(reservations(cases, { ssr, clipboard, timing })).toEqual(resources);
  expect(() => reservations(cases.slice(0, 3), { ssr, clipboard })).toThrow(/Stale/);
  expect(() => reservations(cases, { ssr, clipboard: ssr })).toThrow(/Duplicate/);
});

it('limits an unconfirmed profile to a single worker', () => {
  expect(workerCount(undefined, undefined)).toBe(1);
  expect(workerCount('1', undefined)).toBe(1);
  expect(() => workerCount('2', undefined)).toThrow(/workers=1/);
  for (const invalid of ['0', '-1', '1.5', '2x', '3', '4', '100']) {
    expect(() => workerCount(invalid, '1')).toThrow(/workers=1/);
  }
});

it('waits for cleanup on both sides of each exclusive interval', async () => {
  const active = new Set();
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const beganRendering = Promise.withResolvers();
  const release = Promise.withResolvers();
  const started = [];
  const done = schedule(
    cases,
    2,
    resources,
    new AbortController().signal,
    async (item, signal, ssr) => {
      signal.throwIfAborted();
      expect(ssr).toBe(item.name === 'render');
      if (resources.has(identity(item))) {
        expect(active.size).toBe(0);
      }
      expect([...active].some((other) => resources.has(identity(other)))).toBe(false);
      active.add(item);
      started.push(item.name);
      if (item.name === 'one') {
        await first.promise;
      }
      if (item.name === 'two') {
        second.resolve();
      }
      if (item.name === 'render') {
        beganRendering.resolve();
        await release.promise;
      }
      active.delete(item);
    },
  );
  await second.promise;
  expect(started).toEqual(['one', 'two']);
  first.resolve();
  await beganRendering.promise;
  expect(started).toEqual(['one', 'two', 'render']);
  release.resolve();
  await done;
  expect(started).toEqual(cases.map((item) => item.name));
  expect(active.size).toBe(0);
});

it('cancels the other worker and waits for it when a cleanup fails', async () => {
  const events = [];
  const dirty = new Error('cleanup');
  const stop = new AbortController();
  const done = schedule(cases, 2, new Map(), stop.signal, async (item, signal) => {
    events.push(item.name);
    if (item.name === 'two') {
      throw dirty;
    }
    await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
    await Promise.resolve();
    events.push('closed');
  });
  await expect(done).rejects.toBe(dirty);
  expect(events).toEqual(['one', 'two', 'closed']);
});

it('allows serial diagnostics without overlapping any scenarios', async () => {
  const order = [];
  await schedule(cases, 1, new Map(), new AbortController().signal, async (item, signal, ssr) => {
    expect(signal.aborted).toBe(false);
    expect(ssr).toBe(true);
    order.push(item.name);
    await Promise.resolve();
    order.push(item.name);
  });
  expect(order).toEqual(cases.flatMap((item) => [item.name, item.name]));
});

it('keeps new work queued when an exclusive interval is interrupted', async () => {
  const stop = new AbortController();
  const started = [];
  await expect(
    schedule(cases.slice(2), 2, resources, stop.signal, async (item) => {
      started.push(item.name);
      stop.abort(new Error('server closed'));
    }),
  ).rejects.toThrow('server closed');
  expect(started).toEqual(['render']);
});
