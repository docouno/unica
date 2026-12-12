import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

export default {
  'Folio inspector sections meet their panel edges in both a dock and an RTL sheet': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    for (const [item, width, dialogName] of [
      ['03-document-collection', 360, 'Collection scope'],
      ['04-document-reader', 320, 'Inspector'],
    ]) {
      await page.goto(
        new URL('/?item=' + item + '&family=frost&scheme=light&vp=1280&dir=rtl', origin).href,
      );
      const scene = page.frameLocator('iframe.folio-workspace-frame');
      const section = scene.locator('.folio-inspector-section:visible').first();
      await section.waitFor({ timeout: 20_000 });
      const measure = () =>
        section.evaluate((node) => {
          const aside = node.closest('aside');
          let body = node.parentElement;
          while (body.parentElement !== aside) {
            body = body.parentElement;
          }
          const rect = node.getBoundingClientRect();
          const bodyRect = body.getBoundingClientRect();
          const scale = bodyRect.width / body.offsetWidth;
          return {
            width: aside.offsetWidth,
            background: getComputedStyle(aside).backgroundColor,
            inset: Math.abs((rect.left - bodyRect.left) / scale - body.clientLeft),
            widthDifference: Math.abs(rect.width / scale - body.clientWidth),
            gap:
              Math.abs(node.nextElementSibling.getBoundingClientRect().top - rect.bottom) / scale,
          };
        });
      const dock = await measure();
      assert.ok(Math.abs(dock.width - width) <= 1, JSON.stringify(dock));
      assert.ok(Math.max(dock.inset, dock.widthDifference, dock.gap) <= 1, JSON.stringify(dock));

      await page.getByRole('combobox', { name: 'Width', exact: true }).selectOption('360');
      await scene.getByRole('button', { name: 'Inspector', exact: true }).click();
      const dialog = scene.getByRole('dialog', { name: dialogName, exact: true });
      await dialog.waitFor();
      assert.ok(await dialog.evaluate((node) => node.matches(':modal')));
      assert.equal(await dialog.evaluate((node) => node.ownerDocument.defaultView.innerWidth), 360);
      assert.equal(await page.locator('dialog:modal').count(), 0);
      const sheet = await measure();
      assert.equal(sheet.background, 'rgba(0, 0, 0, 0)');
      assert.ok(
        Math.max(sheet.inset, sheet.widthDifference, sheet.gap) <= 1,
        JSON.stringify(sheet),
      );
    }
  },

  'A Folio category commit updates the canvas and releases mobile Navigation, including reactivation':
    async ({ page, origin }) => {
      await page.goto(
        new URL(
          '/?item=08-extensions-empty&family=frost&scheme=dark&vp=360&scale=120&dir=rtl',
          origin,
        ).href,
      );
      const scene = page.frameLocator('iframe.folio-workspace-frame');
      const open = scene.getByRole('button', { name: 'Navigation', exact: true });
      const panel = scene.getByRole('dialog', { name: 'Navigation' });
      const canvas = scene.getByRole('region', { name: 'Workspace canvas' });
      await open.waitFor({ timeout: 20_000 });
      const incident = panel.getByRole('button', { name: /^Incident response/ });
      for (let turn = 0; turn < 2; turn++) {
        await open.press('Enter');
        await incident.waitFor();
        if (turn > 0) {
          assert.equal(await incident.getAttribute('aria-current'), 'page');
        }
        await incident.press('Enter');
        await panel.waitFor({ state: 'hidden' });
        await assertFocused(canvas);
        await canvas.getByText('PagerDuty Incident Sync', { exact: true }).waitFor();
        assert.equal(await canvas.getByText('GitHub Enterprise', { exact: true }).count(), 0);
      }
    },

  'Folio preferences commit and discard the draft, returning focus to its last editor': async ({
    page,
    origin,
  }) => {
    await page.goto(
      new URL(
        '/?item=09-user-preferences&family=pixel&scheme=light&vp=360&scale=120&dir=rtl',
        origin,
      ).href,
    );
    const scene = page.frameLocator('iframe.folio-workspace-frame');
    const save = scene.getByRole('button', { name: 'Save preferences' });
    const discard = scene.getByRole('button', { name: 'Discard' });
    const dark = scene.getByRole('radio', { name: 'Dark', exact: true });
    const light = scene.getByRole('radio', { name: 'Light', exact: true });
    await dark.waitFor({ timeout: 20_000 });
    await dark.press('Space');
    assert.equal(await dark.isChecked(), true);
    await save.press('Enter');
    await dark.and(scene.locator(':focus')).waitFor();
    assert.equal(await discard.isDisabled(), true);
    await scene.getByText('Your preferences have been saved.', { exact: true }).waitFor();

    await light.press('Space');
    assert.equal(await light.isChecked(), true);
    await discard.press('Enter');
    await light.and(scene.locator(':focus')).waitFor();
    assert.equal(await dark.isChecked(), true);
    assert.equal(await save.isDisabled(), true);
  },
};
