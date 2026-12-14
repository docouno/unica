import assert from 'node:assert/strict';

const modeAttribute = 'data-unica-scrollbars';
const sizeAttribute = 'data-unica-button-size';

async function openSettingsDocument({ page, renderFixture, origin }) {
  const html = await renderFixture('root-settings');
  await page.goto(new URL('/package.json', origin).href);
  await page.setContent(`<!doctype html>${html}`);

  const root = page.locator('html');
  const phase = page.getByTestId('settings-phase');
  const action = page.getByRole('button', { name: 'Edit record' });
  const square = page.getByRole('button', { name: 'Edit title' });
  assert.equal(await phase.getAttribute('data-hydrated'), null);
  assert.equal(await root.getAttribute('data-theme'), 'frost-dark');
  assert.equal(await root.getAttribute(modeAttribute), 'auto-hide');
  assert.equal(await action.getAttribute(sizeAttribute), 's');
  assert.equal(await square.getAttribute(sizeAttribute), 'l');

  const originalAction = await action.elementHandle();
  await page.evaluate(async () => {
    await import('/test/browser/root-settings-hydrate.tsx');
  });
  await page.locator('output[data-hydrated]').waitFor({ state: 'attached' });
  assert.equal(await action.evaluate((el, original) => el === original, originalAction), true);
  await originalAction.dispose();
  return { root, action, square };
}

async function advanceSettings(page, buttonName, phase) {
  await page.getByRole('button', { name: buttonName }).click();
  await page.waitForFunction(
    (name) => document.querySelector('output').textContent === name,
    phase,
  );
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

function renderDocumentScroll(page) {
  return page.evaluate(() => {
    document.dispatchEvent(new Event('scroll'));
    return document.documentElement.style.getPropertyValue('--_scrollbar-activity');
  });
}

export default {
  'Provider settings hydrate the document, switch both root attributes, and clear the mode': async (
    context,
  ) => {
    const { page } = context;
    const { root, action, square } = await openSettingsDocument(context);
    assert.equal(await renderDocumentScroll(page), '1');
    const heightOf = (button) => button.evaluate((el) => el.getBoundingClientRect().height);
    assert.ok((await heightOf(action)) < (await heightOf(square)));

    await advanceSettings(page, 'Change settings', 'updated');
    assert.equal(await root.getAttribute('data-theme'), 'soft-light');
    assert.equal(await root.getAttribute(modeAttribute), 'always');
    assert.equal(await root.evaluate((el) => getComputedStyle(el).colorScheme), 'light');
    assert.equal(await action.getAttribute(sizeAttribute), 'l');
    assert.equal(await square.getAttribute(sizeAttribute), 's');
    assert.ok((await heightOf(action)) > (await heightOf(square)));
    assert.equal(await renderDocumentScroll(page), '');

    await advanceSettings(page, 'Remove settings', 'cleared');
    assert.equal(await root.getAttribute('data-theme'), null);
    assert.equal(await root.getAttribute(modeAttribute), null);
    assert.equal(await action.getAttribute(sizeAttribute), 'm');
    assert.equal(await square.getAttribute(sizeAttribute), 'm');
    const local = page.getByTestId('local-settings');
    assert.equal(await local.getAttribute('data-theme'), 'pixel-dark');
    assert.equal(await local.getAttribute(modeAttribute), 'always');
    assert.equal(
      await local.getByRole('button', { name: 'Local action' }).getAttribute(sizeAttribute),
      'm',
    );
    assert.equal(
      await local.getByRole('button', { name: 'Local editor' }).getAttribute(sizeAttribute),
      's',
    );
  },

  'Provider settings clear the initial document mode on direct removal': async (context) => {
    const { page } = context;
    const { root } = await openSettingsDocument(context);
    assert.equal(await renderDocumentScroll(page), '1');
    await advanceSettings(page, 'Remove settings', 'cleared');
    assert.equal(await root.getAttribute('data-theme'), null);
    assert.equal(await root.getAttribute(modeAttribute), null);
    assert.equal(await renderDocumentScroll(page), '');
  },

  'Provider settings keep a parallel root active and restore an external document mode': async (
    context,
  ) => {
    const { page } = context;
    const { root } = await openSettingsDocument(context);
    const start = () => page.getByRole('button', { name: 'Start parallel root' }).click();
    const stop = () => page.getByRole('button', { name: 'Stop parallel root' }).click();
    const parallel = page.getByText('Parallel root', { exact: true });

    await start();
    await parallel.waitFor();
    await advanceSettings(page, 'Remove settings', 'cleared');
    assert.equal(await root.getAttribute('data-theme'), null);
    assert.equal(await root.getAttribute(modeAttribute), 'auto-hide');
    assert.equal(await renderDocumentScroll(page), '1');
    await stop();
    await parallel.waitFor({ state: 'detached' });
    assert.equal(await root.getAttribute(modeAttribute), null);
    assert.equal(await renderDocumentScroll(page), '');

    await root.evaluate((el, attr) => el.setAttribute(attr, 'always'), modeAttribute);
    await start();
    await page.waitForFunction(
      (attr) => document.documentElement.getAttribute(attr) === 'auto-hide',
      modeAttribute,
    );
    await stop();
    await parallel.waitFor({ state: 'detached' });
    assert.equal(await root.getAttribute(modeAttribute), 'always');
  },
};
