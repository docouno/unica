// @vitest-environment node
import { EventEmitter } from 'node:events';
import { afterEach, expect, it, vi } from 'vitest';
import { chromium } from 'playwright-core';
import { holdRoute } from './helpers.mjs';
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

it('fails a wrapper that returns a generator without running its body', async () => {
  const { run, errors } = harness();
  async function* scenario() {
    yield 'never executed';
  }
  expect(await run(() => scenario())).toBe('failed');
  expect(errors).toEqual(['Scenario returned a value. Await the checks and return nothing.']);
});

it('fails a scenario that returns its checks instead of executing them', async () => {
  const { run, errors } = harness();
  const checks = vi.fn();
  const factory = () => checks;
  expect(await run(async () => factory())).toBe('failed');
  expect(checks).not.toHaveBeenCalled();
  expect(errors).toEqual(['Scenario returned a value. Await the checks and return nothing.']);
});

it('does not interpret a returned status as a successful test', async () => {
  const { run, errors } = harness();
  expect(await run(() => false)).toBe('failed');
  expect(errors).toHaveLength(1);
});

it('aborts each held request if the page closes before release', async () => {
  const page = new EventEmitter();
  const respond = vi.fn();
  const gate = holdRoute(page, respond);
  const routes = [{ abort: vi.fn() }, { abort: vi.fn() }];
  const waiting = routes.map(gate.handle);
  page.emit('close');
  gate.release();
  await Promise.all(waiting);
  expect(respond).not.toHaveBeenCalled();
  for (const route of routes) {
    expect(route.abort).toHaveBeenCalledOnce();
  }
});

it('continues a released request exactly once even if the page then closes', async () => {
  const page = new EventEmitter();
  const gate = holdRoute(page);
  const route = { abort: vi.fn(), continue: vi.fn() };
  const pending = gate.handle(route);
  gate.release();
  page.emit('close');
  await pending;
  expect(route.continue).toHaveBeenCalledOnce();
  expect(route.abort).not.toHaveBeenCalled();
});

it('reports the original failure and late events from additional pages until close', async () => {
  const { run, errors, client } = harness();
  const status = await run(async ({ watchPage }) => {
    const [main] = client.contexts();
    const extra = await client.newContext();
    const popup = watchPage(await extra.newPage());
    popup.url = () => '/popup';
    extra.once('close', () => {
      main.emit('weberror', { error: () => new Error('late') });
      extra.emit('console', { type: () => 'error', text: () => 'broken', location: () => ({}) });
      extra.emit('response', { status: () => 404, url: () => '/missing' });
      popup.emit('crash');
    });
    throw new Error('first');
  });
  expect(status).toBe('failed');
  expect(errors).toEqual([
    'first',
    'late',
    'console.error: broken',
    'HTTP 404 from /missing',
    'Page crashed: /popup',
  ]);
  expect(client.contexts()).toEqual([]);
  expect(client.close).toHaveBeenCalledOnce();
});

it('observes navigation and script errors before a popup becomes available', async () => {
  const { run, errors, client } = harness();
  const status = await run(async () => {
    const context = await client.newContext();
    context.emit('response', { status: () => 418, url: () => '/popup' });
    context.emit('console', {
      type: () => 'error',
      text: () => 'early',
      location: () => ({ url: '/popup', line: 0, column: 8 }),
    });
    context.emit('weberror', { error: () => new Error('script') });
    await context.newPage();
  });
  expect(status).toBe('failed');
  expect(errors).toEqual(['HTTP 418 from /popup', 'console.error: early at /popup:1:9', 'script']);
});

it.each([false, true])(
  'reports SSR console errors immediately and restores the console (render throws: %s)',
  async (throws) => {
    const { run, environment, errors } = harness();
    const original = console.error;
    const diagnostic = 'Node SSR console.error in test: problem in test';
    environment.renderFixture.mockImplementationOnce((fixture) => {
      console.error('problem in %s', fixture);
      expect(errors).toEqual([diagnostic]);
      if (throws) {
        throw new Error('render');
      }
      return '<div />';
    });
    expect(await run(({ renderFixture }) => renderFixture('test'))).toBe('failed');
    expect(errors).toEqual(throws ? [diagnostic, 'render'] : [diagnostic]);
    expect(console.error).toBe(original);
  },
);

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

it('retains all cleanup errors even after an ordinary failure', async () => {
  const { run, errors, client } = harness();
  await expect(
    run(({ onCleanup }) => {
      client.contexts()[0].close.mockRejectedValue(new Error('close failed'));
      onCleanup(() => {
        throw new Error('receiver close failed');
      });
      throw new Error('assertion');
    }),
  ).rejects.toThrow('Scenario cleanup failed');
  expect(errors).toEqual(['assertion', 'receiver close failed', 'close failed']);
  expect(client.close).toHaveBeenCalledOnce();
});

it('keeps the connection until registered resources finish closing', async () => {
  const { run, errors, client } = harness();
  const started = Promise.withResolvers();
  const finished = Promise.withResolvers();
  const result = run(({ signal, onCleanup }) => {
    onCleanup(() => {
      started.resolve(signal.aborted);
      return finished.promise;
    });
    throw new Error('assertion');
  });
  expect(await started.promise).toBe(true);
  expect(client.close).not.toHaveBeenCalled();
  finished.resolve();
  expect(await result).toBe('failed');
  expect(errors).toEqual(['assertion']);
  expect(client.close).toHaveBeenCalledOnce();
});

it.each([false, true])('aborts on a resource close failure (timeout: %s)', async (timeout) => {
  vi.useFakeTimers();
  const { run, errors, client } = harness();
  const result = run(async ({ onCleanup, signal }) => {
    onCleanup(async () => {
      throw new Error('receiver close failed');
    });
    if (timeout) {
      await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
      throw new Error('late failure');
    }
  });
  const failure = expect(result).rejects.toThrow('Scenario cleanup failed');
  await vi.advanceTimersByTimeAsync(30001);
  await failure;
  expect(errors).toContain('receiver close failed');
  if (timeout) {
    expect(errors).toContain('Scenario timed out after 30000ms');
    expect(errors).toContain('late failure');
  }
  expect(client.contexts()).toEqual([]);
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
