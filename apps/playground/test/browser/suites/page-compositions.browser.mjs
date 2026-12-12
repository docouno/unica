import assert from 'node:assert/strict';
import { assertBox, assertFocused, getBox, submitForm } from '../helpers.mjs';

async function setWidth(locator, width) {
  await locator.evaluate((node, value) => (node.style.inlineSize = value + 'px'), width);
}

export default {
  'Page compositions wrap header actions at inline-end and preserve local navigation and drafts':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await mount('page-compositions', { direction: 'rtl', textScale: 120 });
      const heading = page.getByRole('heading', {
        level: 1,
        name: 'Platform engineering and documentation settings',
        exact: true,
      });
      const header = page.locator('header').filter({ has: heading });
      const invite = page.getByRole('button', { name: 'Invite' });
      const download = page.getByRole('button', { name: 'Export' });
      const wide = await getBox(header);
      await assertBox(download, { x: wide.x, y: wide.y });
      assert.equal(await header.getByRole('status').innerText(), 'Synced');
      const title = await getBox(heading);
      await setWidth(header, 360);
      const narrow = await getBox(header);
      const meta = await getBox(header.getByText('24 members'));
      assert.ok((await getBox(heading)).height > title.height);
      await assertBox(download, { x: narrow.x, y: meta.y + meta.height + 12 });
      assert.ok(await header.evaluate((node) => node.scrollWidth <= node.clientWidth));

      const layout = page.locator('#workspace');
      const nav = page.getByRole('navigation', { name: 'Settings' });
      const profile = page.getByRole('region', { name: 'Profile' });
      const field = profile.getByRole('textbox', { name: 'Display name' });
      const links = nav.getByRole('link');
      const node = await field.elementHandle();
      for (const stop of [invite, download, links.first(), links.last()]) {
        await page.keyboard.press('Tab');
        await assertFocused(stop);
      }
      await setWidth(layout, 671);
      await assertFocused(links.last());
      await page.keyboard.press('Tab');
      await assertFocused(field);
      await field.fill('Unsaved draft');
      // Cross 42rem in both directions without resizing the viewport.
      for (const width of [672, 671, 672]) {
        await setWidth(layout, width);
        const rail = await getBox(nav);
        if (width === 672) {
          assert.ok(rail.width >= 160 && rail.width <= 192);
          const content = await assertBox(profile, { y: rail.y, width: width - rail.width - 24 });
          assert.equal(content.x + content.width + 24, rail.x);
        } else {
          assert.equal(rail.width, width);
          await assertBox(profile, { y: rail.y + rail.height + 24, width });
        }
        await assertFocused(field);
        assert.ok(await field.evaluate((current, original) => current === original, node));
        assert.equal(await field.inputValue(), 'Unsaved draft');
      }
      await node.dispose();
      const standalone = await getBox(page.locator('#standalone'));
      await assertBox(page.locator('#delivery'), { x: standalone.x, width: standalone.width });
      await page.getByRole('button', { name: 'Details' }).click();
      await assertBox(header.locator('#status-placeholder'), { width: 72, height: 20 });
    },

  'Page compositions divide only the visible rows after hidden and null children change': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await mount('page-compositions', { theme: 'pixel-light', direction: 'rtl', textScale: 120 });
    const delivery = page.getByRole('region', { name: 'Delivery' });
    const action = delivery.getByRole('button', { name: 'Details' });
    const description = await getBox(delivery.getByText('Review the current delivery schedule.'));
    await assertBox(action, {
      x: (await getBox(delivery)).x,
      y: description.y + description.height + 8,
    });
    const group = delivery.locator('#rows');
    for (const [step, count] of [2, 5, 2].entries()) {
      if (step > 0) {
        await action.click();
      }
      const rows = await group.locator(':scope > *:visible').evaluateAll((nodes) =>
        nodes.map((row) => ({
          border: getComputedStyle(row).borderBlockStartWidth,
          height: row.getBoundingClientRect().height,
        })),
      );
      assert.equal(rows.length, count);
      assert.equal(rows[0].border, '0px');
      assert.ok(rows.slice(1).every(({ border }) => border === '1px'));
      await assertBox(group, { height: rows.reduce((total, row) => total + row.height, 2) });
    }
  },

  'Page compositions reflow portaled fields and preserve form ownership and Escape order': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mount('page-compositions-dialog', { theme: 'frost-dark', reducedMotion: 'reduce' });
    const opener = page.getByRole('button', { name: 'Edit delivery' });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Delivery' });
    assert.ok(await dialog.evaluate((node) => node.matches(':modal') && !node.closest('main')));
    const form = dialog.locator('form');
    const field = dialog.getByRole('textbox', { name: 'Recipient' });
    const select = dialog.getByRole('button', { name: 'Channel' });
    const first = form.locator('#recipient');
    const second = form.locator('#channel');
    const inset = (await getBox(dialog)).width - (await getBox(form)).width;
    await setWidth(dialog, inset + 463);
    const top = await assertBox(first, { width: 463 });
    await assertBox(second, { x: top.x, y: top.y + top.height + 16, width: 463 });
    await first.locator('label').click();
    await assertFocused(field);
    assert.equal(
      await field.evaluate(
        (node) => document.getElementById(node.getAttribute('aria-describedby'))?.textContent,
      ),
      'Shown on reports.',
    );
    await field.fill('Design');
    await setWidth(dialog, inset + 464);
    const left = await assertBox(first, { width: 224 });
    await assertBox(second, { x: left.x + left.width + 16, y: left.y, width: 224 });
    await assertFocused(field);
    await page.keyboard.press('Tab');
    await assertFocused(select);
    await page.keyboard.press('Enter');
    const list = dialog.getByRole('listbox');
    await list.getByRole('option', { name: 'Inbox' }).click();
    await list.waitFor({ state: 'hidden' });
    const save = dialog.getByRole('button', { name: 'Save' });
    assert.deepEqual(await submitForm(form, save), [
      ['recipient', 'Design'],
      ['channel', 'inbox'],
    ]);
    await dialog.getByRole('button', { name: 'Reset' }).click();
    assert.deepEqual(await submitForm(form, save), [
      ['recipient', 'Team'],
      ['channel', 'email'],
    ]);
    await select.click();
    await list.waitFor();
    await page.keyboard.press('Escape');
    await list.waitFor({ state: 'hidden' });
    await assertFocused(select);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await assertFocused(opener);
  },

  'Page compositions center the access card and let a short RTL document reach its footer': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await mount('page-compositions-auth', {
      theme: 'soft-light',
      direction: 'rtl',
      textScale: 120,
    });
    await page.evaluate(() => (document.body.style.margin = '0'));
    await assertFocused(page.locator('body'));
    const card = page.locator('[data-unica-card-variant]');
    const wide = await assertBox(card, { x: (1280 - 432) / 2, width: 432 });
    assert.ok(Math.abs(wide.y - (1000 - wide.height) / 2) < 1);

    await page.setViewportSize({ width: 390, height: 480 });
    const short = await assertBox(card, { y: 24 });
    assert.ok(short.height > 480);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const email = page.getByRole('textbox', { name: 'Work email' });
    const password = page.getByLabel('Password');
    const submit = page.getByRole('button', { name: 'Continue' });
    const footer = page.getByRole('link', { name: 'Request access' });
    for (const stop of [email, password, submit, footer]) {
      await page.keyboard.press('Tab');
      await assertFocused(stop);
      const box = await getBox(stop);
      assert.ok(box.y >= 0 && box.y + box.height <= 480);
    }
    assert.ok(await page.evaluate(() => scrollY > 0));
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const end = await getBox(card);
    assert.ok(Math.abs(end.y + end.height + 24 - 480) < 1);
    await page.keyboard.press('Shift+Tab');
    await assertFocused(submit);
  },
};
