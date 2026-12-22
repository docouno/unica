// @vitest-environment node
import { EventEmitter } from 'node:events';
import { afterEach, expect, it, vi } from 'vitest';
import { chromium } from 'playwright-core';
import { runScenario } from './scenario.mjs';

vi.mock('playwright-core', () => ({ chromium: { connect: vi.fn() } }));

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

function harness() {
  const controller = new AbortController();
  const environment = { signal: controller.signal, renderFixture: vi.fn(), ssr: true };
  const errors = [];
  const client = new EventEmitter();
  const contexts = new Set();
  client.isConnected = () => true;
  client.contexts = () => [...contexts];
  client.close = vi.fn();
  client.newContext = async () => {
    const context = new EventEmitter();
    context.newPage = async () => {
      const page = new EventEmitter();
      page.setDefaultTimeout = vi.fn();
      page.setDefaultNavigationTimeout = vi.fn();
      context.emit('page', page);
      return page;
    };
    context.close = vi.fn(() => {
      contexts.delete(context);
      context.emit('close');
    });
    contexts.add(context);
    client.emit('context', context);
    return context;
  };
  chromium.connect.mockResolvedValueOnce(client);
  return {
    client,
    controller,
    environment,
    errors,
    run: (run) => runScenario(environment, { run }, (error) => errors.push(error.message)),
  };
}

it('reports the original failure and late events from additional pages until close', async () => {
  const { run, errors, client } = harness();
  const status = await run(async ({ page, watchPage }) => {
    const extra = await client.newContext();
    const popup = watchPage(await extra.newPage());
    extra.once('close', () => {
      page.emit('pageerror', new Error('late'));
      popup.emit('console', { type: () => 'error', text: () => 'broken' });
      popup.emit('response', { status: () => 404, url: () => '/missing' });
    });
    throw new Error('first');
  });
  expect(status).toBe('failed');
  expect(errors).toEqual(['first', 'late', 'console.error: broken', 'HTTP 404 from /missing']);
  expect(client.contexts()).toEqual([]);
  expect(client.close).toHaveBeenCalledOnce();
});

it('rejects undeclared SSR before the server can capture console output', async () => {
  const { run, environment, errors } = harness();
  environment.ssr = false;
  const status = await run(({ renderFixture }) => renderFixture('unknown'));
  expect(status).toBe('failed');
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatch(/Declare.*SSR/);
  expect(environment.renderFixture).not.toHaveBeenCalled();
});

it('serializes renders and waits for pending SSR even after another operation rejects', async () => {
  const { run, environment, errors, client } = harness();
  const slow = Promise.withResolvers();
  const started = Promise.withResolvers();
  const closed = Promise.withResolvers();
  environment.renderFixture.mockImplementationOnce(() => {
    started.resolve();
    return slow.promise;
  });
  const result = run(async ({ renderFixture }) => {
    client.contexts()[0].once('close', closed.resolve);
    const first = renderFixture('first');
    const next = renderFixture('next');
    await started.promise;
    await Promise.all([first, next, Promise.reject(new Error('mount'))]);
  });
  await closed.promise;
  expect(environment.renderFixture).toHaveBeenCalledOnce();
  expect(client.close).not.toHaveBeenCalled();
  slow.reject(new Error('render'));
  expect(await result).toBe('failed');
  expect(errors).toContain('mount');
  expect(errors).toContain('render');
  expect(environment.renderFixture).toHaveBeenCalledOnce();
});

it('cancels a timed-out wait and closes only its own additional context', async () => {
  vi.useFakeTimers();
  const first = harness();
  const second = harness();
  const wait = Promise.withResolvers();
  const result = first.run(async ({ signal }) => {
    await first.client.newContext();
    signal.addEventListener('abort', wait.resolve, { once: true });
    await wait.promise;
  });
  await vi.advanceTimersByTimeAsync(5000);
  const neighbor = Promise.withResolvers();
  const other = second.run(() => neighbor.promise);
  await vi.advanceTimersByTimeAsync(25000);
  expect(await result).toBe('failed');
  expect(first.errors[0]).toMatch(/timed out/);
  expect(first.client.contexts()).toEqual([]);
  expect(second.client.contexts()).toHaveLength(1);
  expect(second.client.close).not.toHaveBeenCalled();
  neighbor.resolve();
  expect(await other).toBe('passed');
});

it('rejects a failed cleanup even after an ordinary failure', async () => {
  const { run, errors, client } = harness();
  await expect(
    run(() => {
      client.contexts()[0].close.mockRejectedValue(new Error('close failed'));
      throw new Error('assertion');
    }),
  ).rejects.toThrow('close failed');
  expect(errors).toContain('assertion');
  expect(client.close).toHaveBeenCalledOnce();
});

it('cleans up an interrupted case without attributing another failure to it', async () => {
  const { run, errors, client, controller } = harness();
  const stopped = new Error('infrastructure failure');
  await expect(
    run(({ signal }) => {
      const { promise, resolve } = Promise.withResolvers();
      signal.addEventListener('abort', resolve, { once: true });
      controller.abort(stopped);
      return promise;
    }),
  ).rejects.toBe(stopped);
  expect(errors).toEqual([]);
  expect(client.contexts()).toEqual([]);
  expect(client.close).toHaveBeenCalledOnce();
});

it('never starts work if the run stops while connecting', async () => {
  const { run, client, controller } = harness();
  const body = vi.fn();
  const result = run(body);
  controller.abort(new Error('browser unavailable'));
  await expect(result).rejects.toThrow('browser unavailable');
  expect(body).not.toHaveBeenCalled();
  expect(client.close).toHaveBeenCalledOnce();
});

it('aborts the run if the scenario does not settle after cancellation', async () => {
  vi.useFakeTimers();
  const { run, client } = harness();
  const failure = expect(run(() => new Promise(() => {}))).rejects.toThrow('cleanup timed out');
  await vi.advanceTimersByTimeAsync(35001);
  await failure;
  expect(client.close).toHaveBeenCalledOnce();
});
