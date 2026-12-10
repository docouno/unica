import assert from 'node:assert/strict';
import { assertFocused, getBox, pressKeys, textContrast } from '../helpers.mjs';

const THEMES = [
  'soft-dark',
  'soft-light',
  'frost-dark',
  'frost-light',
  'pixel-dark',
  'pixel-light',
];

export default {
  'CommandTrigger aligns shortcut concentrically and hides decorative glyph from accessible name':
    async ({ page, mount }) => {
      for (const theme of THEMES) {
        await mount('command-palette', { theme });
        for (const testId of ['trigger-s', 'trigger-m', 'trigger-l']) {
          const trigger = page.getByTestId(testId);
          const kbd = trigger.locator('.unica-command-trigger-shortcut');
          const metrics = await trigger.evaluate((button) => {
            const shortcut = button.querySelector('.unica-command-trigger-shortcut');
            const rect = button.getBoundingClientRect();
            const sRect = shortcut.getBoundingClientRect();
            const border = parseFloat(getComputedStyle(button).borderInlineEndWidth) || 0;
            const topGap = sRect.top - rect.top - border;
            const bottomGap = rect.bottom - sRect.bottom - border;
            const endGap = rect.right - sRect.right - border;
            return {
              topGap,
              bottomGap,
              endGap,
              ariaHidden: shortcut.getAttribute('aria-hidden'),
            };
          });
          assert.equal(metrics.ariaHidden, 'true', `${theme} ${testId} shortcut aria-hidden`);
          assert.ok(
            Math.abs(metrics.topGap - metrics.bottomGap) <= 1.5,
            `${theme} ${testId} vertical centering drift: top=${metrics.topGap} bottom=${metrics.bottomGap}`,
          );
          assert.ok(
            Math.abs(metrics.endGap - metrics.topGap) <= 2,
            `${theme} ${testId} concentric end inset drift: top=${metrics.topGap} end=${metrics.endGap}`,
          );
          await kbd.waitFor();
        }
      }
    },

  'CommandPalette keyboard navigation skips disabled rows, reports modifiers, and returns focus':
    async ({ page, mount }) => {
      await mount('command-palette', { theme: 'soft-dark' });
      const trigger = page.getByTestId('trigger-s');
      await trigger.click();

      const dialog = page.locator('dialog.unica-command-palette:modal');
      await dialog.waitFor();

      const input = dialog.getByRole('combobox');
      await assertFocused(input);
      assert.equal(await input.getAttribute('aria-expanded'), 'true');
      const controlsId = await input.getAttribute('aria-controls');
      assert.ok(controlsId, 'combobox should point aria-controls at mounted listbox');

      const options = dialog.getByRole('option');
      const firstId = await options.nth(0).getAttribute('id');
      const thirdId = await options.nth(2).getAttribute('id');
      const fourthId = await options.nth(3).getAttribute('id');

      // First enabled option is active on open.
      assert.equal(await input.getAttribute('aria-activedescendant'), firstId);
      assert.equal(await options.nth(1).getAttribute('aria-disabled'), 'true');

      // ArrowDown skips disabled second item and activates third item.
      await pressKeys(page, 'ArrowDown');
      assert.equal(await input.getAttribute('aria-activedescendant'), thirdId);

      // End jumps to last enabled item when query is empty; Home returns to first.
      await pressKeys(page, 'End');
      assert.equal(await input.getAttribute('aria-activedescendant'), fourthId);
      await pressKeys(page, 'Home');
      assert.equal(await input.getAttribute('aria-activedescendant'), firstId);

      // Filter and clear keeps focus in input and resets active item.
      await input.fill('release');
      await page.waitForFunction(
        () =>
          document.querySelectorAll('dialog.unica-command-palette [role="option"]').length === 1,
      );
      await dialog.getByRole('button', { name: 'Clear search' }).click();
      await assertFocused(input);
      assert.equal(await input.inputValue(), '');
      const restoredFirstId = await options.nth(0).getAttribute('id');
      assert.equal(await input.getAttribute('aria-activedescendant'), restoredFirstId);

      // Shift+Enter delivers exact modifier snapshot and returns focus to trigger.
      await pressKeys(page, 'ArrowDown', 'Shift+Enter');
      await dialog.waitFor({ state: 'detached' });
      assert.equal(await page.getByTestId('last-select').textContent(), 'settings:shift');
      await assertFocused(trigger);

      // Reopen and dismiss via Escape returns focus cleanly.
      await trigger.click();
      await dialog.waitFor();
      await assertFocused(input);
      await pressKeys(page, 'Escape');
      await dialog.waitFor({ state: 'detached' });
      await assertFocused(trigger);
    },

  'CommandPalette keeps top-aligned icons, non-overlapping meta, and AA contrast across themes and RTL':
    async ({ page, mount }) => {
      for (const config of [
        { theme: 'soft-dark', direction: 'ltr', textScale: '100' },
        { theme: 'frost-light', direction: 'ltr', textScale: '100' },
        { theme: 'pixel-dark', direction: 'rtl', textScale: '120' },
      ]) {
        await mount('command-palette', config);
        await page.getByTestId('trigger-s').click();
        const dialog = page.locator('dialog.unica-command-palette:modal');
        await dialog.waitFor();

        // Top placement: modal starts well above vertical midpoint.
        const dialogBox = await getBox(dialog);
        const viewport = page.viewportSize();
        assert.ok(
          dialogBox.y < viewport.height * 0.25,
          `${config.theme} palette should sit near top of viewport, got y=${dialogBox.y}`,
        );

        // First row: icon aligns near title top, title and right-aligned meta never collide.
        const firstOption = dialog.getByRole('option').first();
        const geometry = await firstOption.evaluate((row) => {
          const icon = row.querySelector('.unica-command-item-icon').getBoundingClientRect();
          const title = row.querySelector('.unica-command-item-title').getBoundingClientRect();
          const meta = row.querySelector('.unica-command-item-meta').getBoundingClientRect();
          return {
            iconTopDelta: Math.abs(icon.top - title.top),
            overlapX: Math.min(title.right, meta.right) - Math.max(title.left, meta.left),
          };
        });
        assert.ok(
          geometry.iconTopDelta <= 6,
          `${config.theme} icon should align with title top, delta=${geometry.iconTopDelta}`,
        );
        assert.ok(
          geometry.overlapX <= 0.5,
          `${config.theme} title and meta must not overlap, overlap=${geometry.overlapX}`,
        );

        // Active row title maintains WCAG AA contrast (>= 4.5).
        const titleContrast = await textContrast(firstOption.locator('.unica-command-item-title'));
        assert.ok(
          titleContrast >= 4.5,
          `${config.theme} active title contrast ${titleContrast.toFixed(2)} < 4.5`,
        );

        // Group heading is wired via aria-labelledby.
        const group = dialog.getByRole('group').first();
        const labelledBy = await group.getAttribute('aria-labelledby');
        assert.ok(labelledBy, `${config.theme} group should declare aria-labelledby`);
      }
    },

  'CommandPalette honors forced-colors and reduced-motion': async ({ page, mount }) => {
    await mount('command-palette', {
      theme: 'soft-dark',
      forcedColors: 'active',
      reducedMotion: 'reduce',
    });
    await page.getByTestId('trigger-s').click();
    const dialog = page.locator('dialog.unica-command-palette:modal');
    await dialog.waitFor();
    const activeTransition = await dialog
      .getByRole('option')
      .first()
      .evaluate((row) => getComputedStyle(row).transitionDuration);
    assert.equal(activeTransition, '0s');
  },
};
