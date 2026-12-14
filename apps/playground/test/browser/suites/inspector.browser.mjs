import assert from 'node:assert/strict';
import { assertFocused, getBox } from '../helpers.mjs';

export default {
  'A counted chip retains label space and a separate disclosure under a narrow cap': async ({
    page,
    mount,
  }) => {
    await mount('inspector');
    const chip = page.locator('.unica-chip');
    const label = await getBox(chip.locator('.unica-chip-label'));
    const count = chip.locator('.unica-chip-count');
    const action = await getBox(page.getByRole('button', { name: 'More formats' }));
    assert.ok(label.width > 8);
    assert.ok(await count.evaluate((e) => e.scrollWidth <= e.clientWidth));
    const box = await getBox(count);
    assert.ok(box.x + box.width <= action.x);
    assert.equal(await page.getByText('Hidden action').isVisible(), false);
  },
  'Equal compact tabs keep both short counted destinations reachable at 218px': async ({
    page,
    mount,
  }) => {
    await mount('inspector');
    const list = page.getByRole('tablist');
    const [first, second] = await list.getByRole('tab').all();
    await second.click();
    assert.equal(await second.getAttribute('aria-selected'), 'true');
    const a = await getBox(first),
      b = await getBox(second);
    assert.ok(Math.abs(a.width - b.width) < 1);
    assert.ok(a.width + b.width >= 215);
    assert.ok(await list.evaluate((e) => e.scrollWidth <= e.clientWidth));
    await first.click();
    assert.equal(await first.getAttribute('aria-selected'), 'true');
  },
  'InlineField gives an actual pointer reset priority over blur and handles keyboard and IME exits':
    async ({ page, mount }) => {
      await mount('inspector');
      const trigger = page.getByRole('button', { name: /Title/ }),
        editor = page.getByRole('textbox');
      await trigger.click();
      await editor.fill('Draft');
      await editor.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
      await assertFocused(editor);
      await page.getByRole('button', { name: 'Reset' }).click();
      await trigger.waitFor();
      assert.equal(await page.locator('#commits').textContent(), '0');
      assert.equal(await trigger.textContent(), 'Original');
      await trigger.click();
      await editor.fill('Discard me');
      await page.getByText('Discard changes').click();
      await trigger.waitFor();
      assert.equal(await page.locator('#commits').textContent(), '0');
      await trigger.press('Enter');
      await editor.fill('Confirmed');
      await editor.press('Tab');
      assert.equal(await page.locator('#commits').textContent(), '1');
      assert.equal(await trigger.textContent(), 'Confirmed');
      await assertFocused(page.getByRole('button', { name: 'Reset' }));
      await trigger.click();
      await editor.press('Escape');
      await assertFocused(trigger);
    },
  'SplitPane owns a captured drag once, mirrors its keys and preserves its preference through a squeeze':
    async ({ page, mount }) => {
      await mount('inspector', {
        direction: 'rtl',
        theme: 'frost-dark',
        surface: 'overlay',
        textScale: 120,
        forcedColors: 'active',
        reducedMotion: 'reduce',
      });
      const seam = page.getByRole('separator');
      const size = () => seam.getAttribute('aria-valuenow');
      const box = await getBox(seam);
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 40, y, { steps: 4 });
      await page.mouse.up();
      assert.equal(await size(), '240');
      assert.equal(await page.locator('#ends').textContent(), '1');
      await seam.press('ArrowRight');
      assert.equal(await size(), '224');
      await page.locator('#columns').evaluate((e) => {
        e.style.inlineSize = '180px';
      });
      await page.locator('[role="separator"][aria-disabled="true"]').waitFor();
      await seam.press('Home');
      assert.equal(await page.locator('#ends').textContent(), '2');
      await page.locator('#columns').evaluate((e) => {
        e.style.inlineSize = '420px';
      });
      await page.locator('[role="separator"]:not([aria-disabled])').waitFor();
      assert.equal(await size(), '224');
      await seam.press('Enter');
      assert.equal(await size(), '200');

      // Changing the reachable range during a drag must preserve the user's
      // last accepted position even when the new range still allows resizing.
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 40, y);
      assert.equal(await size(), '240');
      await page.locator('#columns').evaluate((e) => {
        e.style.inlineSize = '300px';
      });
      await page.locator('[role="separator"]:not([aria-disabled])[aria-valuenow="193"]').waitFor();
      await page.mouse.move(x - 40, y + 1);
      await page.mouse.up();
      await page.locator('#columns').evaluate((e) => {
        e.style.inlineSize = '420px';
      });
      await page.locator('[role="separator"][aria-valuenow="240"]').waitFor();
      assert.equal(await page.locator('#ends').textContent(), '4');
    },
  'Summary focus distinguishes keyboard removal, pointer clear and section clear': async ({
    page,
    mount,
  }) => {
    await mount('inspector');
    const facet = page.getByRole('button', { name: 'Notes', exact: true });
    const remove = page.getByRole('button', { name: 'Remove Notes' });
    await remove.press('Enter');
    await assertFocused(facet);
    await facet.click();
    await remove.click();
    assert.equal(await facet.evaluate((e) => e === document.activeElement), false);
    await facet.click();
    await page.getByRole('button', { name: 'Clear Format filters' }).press('Enter');
    await assertFocused(page.getByRole('heading', { name: 'Format' }));
    const link = page.getByRole('link', { name: 'Assigned' });
    await link.press('Tab');
    await assertFocused(page.getByRole('button', { name: 'Remove tag' }));
  },
};
