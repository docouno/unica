import assert from 'node:assert/strict';
import { assertFocused, getBox } from '../helpers.mjs';

async function resize(page, width) {
  await page.locator('.unica-section-layout').evaluate((node, size) => {
    node.style.inlineSize = size + 'px';
  }, width);
}

export default {
  'SectionNavTrigger brings transferred focus into view in a short canvas': async ({
    page,
    mount,
  }) => {
    await mount('section-scroll');
    const trigger = page.getByRole('heading').getByRole('button');
    const canvas = page.locator('#canvas');
    const visibleFocus = async (target) => {
      await target.waitFor();
      await assertFocused(target);
      const viewport = await getBox(canvas);
      const box = await getBox(target);
      assert.ok(box.y >= viewport.y && box.y + box.height <= viewport.y + viewport.height);
    };
    await trigger.focus();
    await resize(page, 672);
    const rail = page.getByRole('navigation', { name: 'Pages' });
    await visibleFocus(rail.getByRole('button', { name: 'Page 12' }));
    await resize(page, 671);
    await visibleFocus(trigger);
  },
  'SectionNavTrigger moves one navigation between the rail and a named dialog without moving the draft':
    async ({ page, mount }) => {
      await mount('section-navigation', { direction: 'rtl', textScale: 120 });
      const field = page.getByRole('textbox');
      const rail = page.getByRole('navigation', { name: 'Account' });
      const trigger = page.getByRole('heading', { level: 1 }).getByRole('button');
      const dialog = page.getByRole('dialog', { name: 'Account pages' });
      await field.fill('Keep this');
      await rail.getByRole('button', { name: 'Delivery' }).focus();
      await resize(page, 671);
      await trigger.waitFor();
      await assertFocused(trigger);
      assert.equal(await rail.count(), 0);
      assert.equal(await trigger.innerText(), 'Profile');
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      await page.keyboard.press('Enter');
      await dialog.waitFor();
      await rail.getByRole('button').first().waitFor();
      await assertFocused(rail.getByRole('button').first());
      assert.equal(await trigger.getAttribute('aria-controls'), await dialog.getAttribute('id'));
      assert.equal(await page.locator('h1 [popover]').count(), 0);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await assertFocused(trigger);
      await page.keyboard.press('Space');
      await dialog.getByRole('button', { name: 'Delivery' }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await trigger.innerText(), 'Delivery');
      await assertFocused(trigger);
      await trigger.click();
      await dialog.waitFor();
      await resize(page, 672);
      await trigger.waitFor({ state: 'detached' });
      await assertFocused(rail.getByRole('button', { name: 'Delivery' }));
      assert.equal(await page.locator('nav[aria-label="Account"]').count(), 1);
      await field.focus();
      await resize(page, 328);
      await trigger.waitFor();
      await assertFocused(field);
      assert.equal(await field.inputValue(), 'Keep this');
      assert.equal(await page.locator('output').innerText(), '0');
    },
  'SectionNavTrigger preserves native links, cancellation and outside focus for a separate scope':
    async ({ page, mount }) => {
      await mount('section-navigation', { forcedColors: 'active', reducedMotion: 'reduce' });
      await page.getByText('Change scope').click();
      await resize(page, 328);
      const trigger = page.getByRole('button', { name: 'Profile', exact: true });
      const dialog = page.getByRole('dialog', { name: 'Scope' });
      await trigger.click();
      await dialog.getByText('Blocked').click();
      assert.equal(await dialog.isVisible(), true);
      await dialog.getByText('Guide').evaluate((link) => {
        link.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
      });
      await page.evaluate(() => new Promise(requestAnimationFrame));
      assert.equal(await dialog.isVisible(), true);
      await dialog.getByText('Guide').click();
      await page.waitForURL((next) => next.hash === '#guide');
      await dialog.waitFor({ state: 'hidden' });
      await trigger.click();
      await dialog.waitFor();
      await page.getByText('Outside').click();
      await dialog.waitFor({ state: 'hidden' });
      await assertFocused(page.getByText('Outside'));
      await resize(page, 690);
      await trigger.waitFor({ state: 'detached' });
      assert.equal(await page.getByRole('heading').innerText(), 'Settings');
    },
  'NavTile compact rows keep a metric or an icon and preserve title and background tokens': async ({
    page,
    mount,
  }) => {
    await mount('section-navigation', { textScale: 120, reducedMotion: 'reduce' });
    const leading = page.getByRole('navigation', { name: 'leading' });
    const detail = page.getByRole('navigation', { name: 'detail' });
    const sales = leading.getByRole('link', { name: 'Sales' });
    const other = leading.getByRole('link', { name: 'Orders' });
    await sales.waitFor();
    assert.equal(await leading.evaluate((nav) => nav.scrollWidth - nav.clientWidth), 0);
    await page.keyboard.press('Tab');
    await sales.focus();
    await assertFocused(sales);
    assert.equal(await sales.evaluate((link) => getComputedStyle(link).outlineOffset), '-4px');
    assert.equal(
      await sales.evaluate(
        (node) => document.getElementById(node.getAttribute('aria-describedby'))?.textContent,
      ),
      '0',
    );
    assert.equal(await sales.getByText('0').isVisible(), false);
    assert.equal(await detail.getByText('0').isVisible(), true);
    assert.equal(await detail.getByText('O', { exact: true }).isVisible(), false);
    assert.equal(await detail.getByText('C', { exact: true }).isVisible(), true);
    assert.equal((await getBox(sales)).y, (await getBox(other)).y);
    const read = (link) =>
      link.evaluate((node) => {
        const css = getComputedStyle(node);
        const color = (part) =>
          getComputedStyle(node.querySelector('.unica-nav-tile-' + part)).color;
        return [
          css.backgroundColor,
          color('title'),
          color('leading'),
          color('detail'),
          css.borderInlineStartWidth,
          css.transitionDuration,
        ];
      });
    const current = await read(sales);
    const rest = await read(other);
    assert.notEqual(current[0], rest[0]);
    assert.equal(current[1], rest[1]);
    assert.notEqual(current[2], rest[2]);
    assert.notEqual(current[3], rest[3]);
    assert.deepEqual(rest.slice(4), ['1px', '0s']);
    await other.hover();
    assert.equal((await read(other))[0], current[0]);
    await leading.evaluate((node) => (node.style.inlineSize = '608px'));
    assert.equal(await sales.getByText('0').isVisible(), true);
    assert.equal((await getBox(sales)).y, (await getBox(other)).y);
  },
  'NavTile reveals a new current destination in an overflowing RTL row without page scroll':
    async ({ page, mount }) => {
      await mount('section-navigation', { direction: 'rtl', textScale: 120 });
      const group = page.getByRole('navigation', { name: 'leading' });
      const target = group.getByRole('link').last();
      await group.evaluate((node) => {
        node.style.inlineSize = '125px';
        node.querySelector('[aria-current]').removeAttribute('aria-current');
        node.querySelector('li:last-child a').setAttribute('aria-current', 'page');
      });
      await page.waitForFunction(
        () => document.querySelector('nav[aria-label="leading"] ul').scrollLeft < 0,
      );
      const bounds = await getBox(group);
      const item = await getBox(target);
      assert.ok(item.x >= bounds.x - 1 && item.x + item.width <= bounds.x + bounds.width + 1);
      assert.equal(await page.evaluate(() => window.scrollY), 0);
    },
};
