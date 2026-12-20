import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

const activate = (locator) => locator.evaluate((element) => element.click());

export default {
  'AllocationBar keeps a quiet multi-selection, keyboard focus and real segment widths': async ({
    page,
    mount,
  }) => {
    await mount('viz', { theme: 'frost-light', surface: 'overlay', reducedMotion: 'reduce' });
    const choices = page.locator('.unica-allocation-bar-choice');
    const parts = page.locator('.unica-allocation-bar-part');
    const result = page.locator('output');
    const first = choices.first();
    const appearance = () =>
      first.evaluate((button) => {
        const style = getComputedStyle(button);
        const marker = button.querySelector('.unica-allocation-bar-swatch');
        return {
          bg: style.backgroundColor,
          outline: style.outlineStyle,
          border: style.borderWidth,
          shadow: style.boxShadow,
          decoration: style.textDecorationLine,
          after: getComputedStyle(button, '::after').content,
          marker: marker.outerHTML,
          text: button.textContent,
          transition: style.transitionDuration,
        };
      });
    await page.getByText('19.99 available').waitFor();
    const before = await appearance();
    assert.equal(await parts.count(), 3);
    const widths = await parts.evaluateAll((elements) =>
      elements.map((node) => node.getBoundingClientRect().width),
    );
    assert.ok(widths[2] < 1 && widths[1] > 2.99 * widths[0]);
    await parts.first().click();
    await assertFocused(first);
    const after = await appearance();
    assert.notEqual(after.bg, before.bg);
    assert.deepEqual(after, { ...before, bg: after.bg });
    assert.equal(after.outline, 'none');
    assert.equal(after.shadow, 'none');
    assert.equal(after.after, 'none');
    assert.equal(after.transition, '0s');
    await page.keyboard.press('Tab');
    await assertFocused(choices.nth(1));
    await page.keyboard.press('Space');
    assert.equal(await result.textContent(), 'a,b||');
    assert.equal(await choices.nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(
      await choices.nth(1).evaluate((node) => getComputedStyle(node).outlineStyle),
      'solid',
    );
    await page.keyboard.press('Escape');
    assert.equal(await result.textContent(), '||');
    await page.keyboard.press('Escape');
    assert.equal(await result.textContent(), '|escaped|');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    await activate(page.getByText('Shorten'));
    await assertFocused(choices.first());
    assert.match(await choices.first().textContent(), /Video/);
    await page.locator('fieldset').evaluate((el) => {
      el.disabled = true;
    });
    await parts.first().click();
    assert.equal(await result.textContent(), 'a|escaped|');
    assert.deepEqual(await page.locator('form').evaluate((form) => [...new FormData(form)]), []);
  },
  'CalendarHeatmap keeps one grid entry and an accurate hint across reflow, RTL and a changed period':
    async ({ page, mount }) => {
      await mount('viz', { theme: 'pixel-light', direction: 'rtl', textScale: 120 });
      const grid = page.getByRole('grid', { name: 'Activity' });
      const day = (name) => grid.getByRole('button', { name });
      const hint = page.locator('.unica-tooltip:popover-open');
      const feb = day(/February 29/);
      await page.getByRole('button', { name: /Text/ }).focus();
      await page.keyboard.press('Tab');
      await assertFocused(feb);
      assert.equal(await grid.locator('button[tabindex="0"]').count(), 1);
      await hint.waitFor();
      assert.match(await hint.textContent(), /February 29, 2024.*5 changes/);
      await activate(page.getByText('Refresh'));
      assert.match(await hint.textContent(), /6 changes/);
      await page.keyboard.press('Escape');
      await hint.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('output').textContent(), '||');
      const original = await feb.elementHandle();
      await page.setViewportSize({ width: 360, height: 800 });
      await page.waitForFunction(
        () => document.querySelectorAll('.unica-calendar-heatmap-label').length > 4,
      );
      assert.equal(await original.evaluate((node) => document.activeElement === node), true);
      assert.equal(await grid.evaluate((node) => node.scrollWidth <= node.clientWidth), true);
      await page.keyboard.press('ArrowDown');
      await assertFocused(day(/March 1,/));
      await page.keyboard.press('ArrowLeft');
      await assertFocused(day(/March 8,/));
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      assert.equal(await day(/March 1,/).getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Space');
      assert.equal(await grid.locator('[aria-selected=true]').count(), 0);
      await page.keyboard.press('End');
      await page.keyboard.press('ArrowDown');
      await assertFocused(day(/December 30,/));
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowUp');
      await assertFocused(day(/January 1,/));
      await activate(page.getByText('Shorten'));
      await assertFocused(day(/January 2,/));
      await hint.waitFor();
      assert.match(await hint.textContent(), /January 2, 2024/);
      await page.keyboard.press('Tab');
      await assertFocused(page.getByText('Shorten'));
      await hint.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('output').textContent(), '||');
    },
  'Meter and both visual filters retain readings in forced colors': async ({ page, mount }) => {
    await mount('viz', { forcedColors: 'active', reducedMotion: 'reduce' });
    const meter = page.getByRole('meter', { name: 'Bandwidth' });
    assert.equal(await meter.getAttribute('aria-valuenow'), '100');
    assert.match(await meter.getAttribute('aria-valuetext'), /120 GB of 100 GB Over limit/);
    const first = page.locator('.unica-allocation-bar-choice').first();
    const color = (node) => node.evaluate((el) => getComputedStyle(el).backgroundColor);
    const base = await color(first);
    await first.click();
    assert.notEqual(await color(first), base);
    const signatures = await page
      .locator('.unica-calendar-heatmap-ranges i')
      .evaluateAll((elements) =>
        elements.map((el) => {
          const style = getComputedStyle(el);
          return [style.backgroundColor, style.borderStyle, style.borderWidth].join('/');
        }),
      );
    assert.equal(new Set(signatures).size, 5);
    assert.equal(
      await page
        .locator('.unica-meter-track > span')
        .evaluate((el) => getComputedStyle(el).forcedColorAdjust),
      'none',
    );
  },
};
