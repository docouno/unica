import assert from 'node:assert/strict';
import { assertFocused, resetForm, submitForm } from '../helpers.mjs';

export default {
  'A table sort keeps the same button and waits for its owner while cell editors submit and reset':
    async ({ page, mount }) => {
      await mount('table-behavior');
      const form = page.getByRole('form', { name: 'Service settings' });
      const table = form.getByRole('table', { name: 'Services' });
      const header = table.getByRole('columnheader', { name: 'Service', exact: true });
      const button = header.getByRole('button', { name: 'Service' });
      const checkbox = table.getByRole('checkbox', { name: 'Enable Worker' });
      const route = table.getByRole('textbox', { name: 'Worker route' });
      const save = form.getByRole('button', { name: 'Save settings' });
      const original = await button.elementHandle();

      await route.fill('/draft');
      await checkbox.press('Space');
      await button.press('Enter');
      await assertFocused(button);
      assert.equal(await page.getByRole('status', { name: 'Sort requests' }).textContent(), '1');
      assert.deepEqual(await table.getByRole('rowheader').allTextContents(), ['Worker', 'Gateway']);
      assert.equal(await table.locator('th[aria-sort]').count(), 0);

      await page.getByRole('checkbox', { name: 'Apply sort requests' }).check();
      await button.press('Space');
      assert.equal(await page.getByRole('status', { name: 'Sort requests' }).textContent(), '2');
      assert.equal(await page.getByRole('status', { name: 'Submissions' }).textContent(), '0');
      assert.equal(await header.getAttribute('aria-sort'), 'ascending');
      assert.deepEqual(await table.getByRole('rowheader').allTextContents(), ['Gateway', 'Worker']);
      await assertFocused(button);
      assert.ok(await button.evaluate((node, before) => node === before, original));
      await original.dispose();

      assert.deepEqual(await submitForm(form, save), [
        ['Gateway-route', '/gateway'],
        ['Worker-route', '/draft'],
        ['service', 'Worker'],
      ]);
      await resetForm(form);
      assert.equal(await checkbox.isChecked(), false);
      assert.equal(await route.inputValue(), '/worker');
      assert.deepEqual(await submitForm(form, save), [
        ['Gateway-route', '/gateway'],
        ['Worker-route', '/worker'],
      ]);
    },

  'Build queue moves records with their selection and clears the previous sorted column': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      new URL('/?item=table&tab=states&block=queue&family=soft&scheme=light', origin).href,
      { waitUntil: 'domcontentloaded' },
    );
    const study = page.locator('[data-wb-block="queue"]');
    const queue = study.getByRole('table', { name: 'Build queue' });
    const service = queue.getByRole('columnheader', { name: 'Service' });
    const time = queue.getByRole('columnheader', { name: 'Time (s)' });
    const sort = service.getByRole('button');
    const first = queue.getByRole('rowheader').first();
    const gateway = queue.getByRole('checkbox', { name: 'Select Gateway', exact: true });
    const auth = queue.getByRole('checkbox', { name: 'Select Auth broker' });
    await first.waitFor({ timeout: 20_000 });
    assert.equal(await time.getAttribute('aria-sort'), 'descending');
    assert.ok(await gateway.isChecked());
    for (const [direction, record] of [
      ['ascending', 'Auth broker'],
      ['descending', 'Search API'],
      [null, 'Gateway'],
    ]) {
      await sort.press('Enter');
      assert.equal(await service.getAttribute('aria-sort'), direction);
      assert.equal(await time.getAttribute('aria-sort'), null);
      assert.match(await first.textContent(), new RegExp('^' + record));
      assert.ok(await gateway.isChecked());
      assert.equal(await auth.isChecked(), false);
    }

    const scope = study.getByRole('combobox', { name: 'Builds shown' });
    await scope.selectOption('locked');
    const bulk = queue.getByRole('checkbox', { name: 'Select all available builds' });
    assert.ok(await bulk.isDisabled());
    assert.equal(await bulk.isChecked(), false);
    assert.equal(await bulk.evaluate((input) => input.indeterminate), false);
    await study.getByText('0 of 0 builds selected', { exact: true }).waitFor();
    await scope.selectOption('all');
    assert.ok(await gateway.isChecked());
    assert.equal(await auth.isChecked(), false);
    await study.getByText('2 of 7 builds selected', { exact: true }).waitFor();

    await scope.selectOption('passed');
    await bulk.press('Space');
    assert.ok(await bulk.isChecked());
    await bulk.press('Space');
    await scope.selectOption('all');
    assert.equal(await gateway.isChecked(), false);
    assert.ok(await queue.getByRole('checkbox', { name: 'Select Index worker' }).isChecked());
    await study.getByText('1 of 7 builds selected', { exact: true }).waitFor();
  },

  'Retry from the second Table preview focuses its own caption while both results load': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(
      new URL('/?item=table&tab=states&block=results&family=soft&scheme=both', origin).href,
      { waitUntil: 'domcontentloaded' },
    );
    const results = page.locator('[data-wb-block="results"]');
    const tables = results.getByRole('table', { name: 'Branch checks' });
    const second = tables.nth(1);
    const feedbackCell = second.locator('tbody td');
    await second.waitFor({ timeout: 20_000 });
    assert.equal(await feedbackCell.count(), 1);
    assert.equal(await feedbackCell.getAttribute('colspan'), '2');
    await feedbackCell.getByText('No branches match').waitFor();
    await results.getByRole('combobox', { name: 'Preview result' }).selectOption('error');
    const retry = feedbackCell.getByRole('button', { name: 'Retry' });
    const announcements = await results
      .locator('.unica-table-container + [role="status"]')
      .elementHandles();
    assert.equal(announcements.length, 2);
    for (const announcement of announcements) {
      assert.equal(await announcement.textContent(), '');
    }
    await retry.press('Enter');
    await assertFocused(second.locator('caption'));
    assert.equal(await tables.count(), 2);
    for (const table of await tables.all()) {
      assert.equal(await table.getAttribute('aria-busy'), 'true');
      assert.deepEqual(await table.getByRole('columnheader').allTextContents(), [
        'Branch',
        'Open checks',
      ]);
      assert.equal(await table.locator('tbody tr[aria-hidden="true"]').count(), 3);
      assert.equal(await table.getByRole('status').count(), 0);
    }
    for (const announcement of announcements) {
      assert.equal(
        await announcement.evaluate((node) => node.isConnected && node.textContent),
        'Loading branch checks',
      );
    }
  },

  'The narrow relations Drawer scrolls its table underneath the header in the open dialog': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(
      new URL(
        '/?item=table&tab=states&block=drawer&family=frost&scheme=light&vp=360&scale=120&raw=1',
        origin,
      ).href,
      { waitUntil: 'domcontentloaded' },
    );
    const frame = page.getByTitle('Document relations example').contentFrame();
    const drawer = frame.getByRole('dialog', { name: 'Document relations' });
    const region = drawer.getByRole('region', { name: 'Linked documents' });
    await region.waitFor({ timeout: 20_000 });
    const observed = await region.evaluate((viewport) => {
      const drawer = viewport.closest('dialog');
      const header = viewport.querySelector('thead');
      const body = viewport.querySelector('tbody');
      const drawerTop = drawer.scrollTop;
      const headerTop = header.getBoundingClientRect().top;
      const bodyTop = body.getBoundingClientRect().top;
      viewport.scrollTop = viewport.scrollHeight;
      return {
        scroll: viewport.scrollTop,
        headerShift: header.getBoundingClientRect().top - headerTop,
        bodyShift: bodyTop - body.getBoundingClientRect().top,
        drawerShift: drawer.scrollTop - drawerTop,
        modal: drawer.matches(':modal'),
      };
    });
    assert.ok(observed.scroll > 0);
    assert.ok(Math.abs(observed.headerShift) < 1);
    assert.ok(Math.abs(observed.bodyShift - observed.scroll) < 1);
    assert.equal(observed.drawerShift, 0);
    assert.ok(observed.modal);
  },
};
