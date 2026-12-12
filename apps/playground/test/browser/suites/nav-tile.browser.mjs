import assert from 'node:assert/strict';
import { assertBox, assertFocused, getBox } from '../helpers.mjs';

export default {
  'NavTile keeps one native destination per link and preserves modified clicks': async ({
    page,
    mount,
    watchPage,
  }) => {
    await mount('nav-tile');
    const links = page.getByRole('link');
    assert.equal(await links.count(), 2);
    const alerts = page.getByRole('link', { name: 'Notifications', exact: true });
    const url = page.url();
    await page.keyboard.press('Tab');
    await assertFocused(links.first());
    await page.keyboard.press('Tab');
    await assertFocused(alerts);
    const [tab] = await Promise.all([
      page.context().waitForEvent('page'),
      alerts.click({ modifiers: ['Control'] }),
    ]);
    watchPage(tab);
    await tab.waitForURL((next) => next.hash === '#alerts');
    await tab.close();
    assert.equal(page.url(), url);
    await alerts.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL((next) => next.hash === '#alerts');
    assert.equal(await page.locator('output').innerText(), '2');
    assert.equal(await alerts.getAttribute('aria-current'), null);
  },

  'NavTile reflows at the group width and keeps focus distinct from current in RTL': async ({
    page,
    mount,
  }) => {
    await mount('nav-tile', { direction: 'rtl', textScale: 120, forcedColors: 'active' });
    const group = page.getByRole('navigation', { name: 'Workspace' });
    const library = group.getByRole('link').first();
    const alerts = group.getByRole('link').last();
    const start = await assertBox(library, { width: 208 });
    await assertBox(alerts, { width: 208, y: start.y, x: start.x - 216 });
    const emptyGap = await library.getByText('Library and documentation').evaluate((title) => {
      return title.parentElement.offsetHeight - title.offsetHeight;
    });
    assert.equal(emptyGap, 0);
    await library.evaluate((link) => (link.hidden = true));
    await assertBox(alerts, { width: 424 });
    await group.locator('a[hidden]').evaluate((link) => (link.hidden = false));
    await group.evaluate((nav) => (nav.style.inlineSize = '423px'));
    const top = await getBox(library);
    await assertBox(alerts, { width: 423, y: top.y + top.height + 8 });
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await assertFocused(alerts);
    await page.getByRole('button', { name: 'Change route' }).evaluate((button) => button.click());
    await group.locator('[aria-current="page"][href="#alerts"]').waitFor();
    assert.equal(await library.getAttribute('aria-current'), null);
    await assertFocused(alerts);
    await alerts.hover();
    const styles = await alerts.evaluate((link) => {
      const css = getComputedStyle(link);
      return [css.borderRightWidth, css.borderRightColor, css.outlineWidth, css.outlineStyle];
    });
    assert.equal(styles[0], '2px');
    assert.notEqual(styles[1], 'rgba(0, 0, 0, 0)');
    assert.deepEqual(styles.slice(2), ['2px', 'solid']);
  },
};
