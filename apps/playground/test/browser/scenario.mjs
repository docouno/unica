import { once } from 'node:events';
import { chromium } from 'playwright-core';

export async function bounded(operation, limit, message) {
  let timer;
  try {
    return await Promise.race([
      operation,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), limit);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function runScenario(
  { endpoint, origin, renderFixture, signal: runSignal, ssr },
  item,
  report,
) {
  runSignal.throwIfAborted();
  const deadline = performance.now() + 30000;
  // A separate Playwright connection scopes even browser.newPage() and contexts
  // created before watchPage. All connections share one Chromium process.
  const browser = await chromium.connect(endpoint, { timeout: 10000 });
  const controller = new AbortController();
  const { signal } = controller;
  const observed = new WeakSet();
  const contexts = new Set();
  const errors = new Set();
  const pending = new Set();
  let rendering = Promise.resolve();

  function fail(error) {
    if (!errors.has(error)) {
      errors.add(error);
      report(error);
    }
  }

  function track(operation) {
    pending.add(operation);
    operation.then(
      () => pending.delete(operation),
      (error) => {
        pending.delete(operation);
        fail(error);
      },
    );
    return operation;
  }

  function watchPage(page) {
    if (!observed.has(page)) {
      observed.add(page);
      page.on('pageerror', fail);
      page.on('console', (message) => {
        if (message.type() === 'error') {
          fail(new Error(`console.error: ${message.text()}`));
        }
      });
      page.on('response', (response) => {
        if (response.status() >= 400) {
          fail(new Error(`HTTP ${response.status()} from ${response.url()}`));
        }
      });
      page.on('crash', () => fail(new Error(`Page crashed: ${page.url()}`)));
    }
    return page;
  }

  browser.on('context', (context) => {
    contexts.add(context);
    context.on('page', watchPage);
  });

  function render(fixture) {
    const output = rendering.then(() => {
      signal.throwIfAborted();
      if (!ssr) {
        throw new Error('Declare this scenario as an SSR user before running in parallel');
      }
      return renderFixture(fixture);
    });
    rendering = output.catch(() => {});
    return track(output);
  }

  async function execute() {
    const context = await browser.newContext({ viewport: { width: 800, height: 600 } });
    const page = watchPage(await context.newPage());
    page.setDefaultTimeout(5000);
    page.setDefaultNavigationTimeout(10000);

    async function mount(
      fixture,
      {
        theme = 'soft-dark',
        surface = 'base',
        textScale = 100,
        direction = 'ltr',
        forcedColors = 'none',
        reducedMotion = 'no-preference',
      } = {},
    ) {
      signal.throwIfAborted();
      await page.emulateMedia({ forcedColors, reducedMotion });
      const url = new URL('/test/browser/index.html', origin);
      url.search = new URLSearchParams({
        fixture,
        theme,
        surface,
        textScale,
        direction,
      }).toString();
      await page.goto(url.href, { waitUntil: 'commit' });
      await page.locator('[data-browser-ready]').waitFor({ state: 'attached', timeout: 20000 });
    }

    await item.run({
      page,
      mount: (...args) => track(mount(...args)),
      renderFixture: render,
      origin,
      watchPage,
      signal,
    });
  }

  async function cleanup(body) {
    controller.abort();
    const settled = Promise.allSettled([body, ...pending]);
    const closed = await Promise.allSettled([...contexts].map((context) => context.close()));
    await settled;
    for (const outcome of closed) {
      if (outcome.status === 'rejected') {
        throw outcome.reason;
      }
    }
    if (!browser.isConnected() || browser.contexts().length) {
      throw new Error('Chromium disconnected or a context survived cleanup');
    }
  }

  const body = runSignal.aborted ? Promise.resolve() : execute();
  try {
    runSignal.throwIfAborted();
    const interrupted = once(runSignal, 'abort', { signal }).then(() => runSignal.throwIfAborted());
    await bounded(
      Promise.race([body, interrupted]),
      deadline - performance.now(),
      'Scenario timed out after 30000ms',
    );
  } catch (error) {
    if (!runSignal.aborted || error !== runSignal.reason) {
      fail(error);
    }
  }
  try {
    await bounded(cleanup(body), 5000, 'Scenario cleanup timed out');
  } finally {
    await bounded(browser.close(), 5000, 'Browser connection did not close');
  }
  runSignal.throwIfAborted();
  return errors.size ? 'failed' : 'passed';
}
