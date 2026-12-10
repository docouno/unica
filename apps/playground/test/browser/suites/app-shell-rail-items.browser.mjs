import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

export default {
  'Hidden rail and navigation destinations leave the native tab sequence and can be revealed':
    async ({ page, mount }) => {
      await mount('app-shell-rail-items');
      const toggle = page.getByRole('button', { name: 'Toggle destinations' });
      const after = page.getByRole('button', { name: 'After destinations' });
      const items = page.locator('[data-unica-app-shell-rail-item-mode]');
      assert.equal(await items.count(), 8);
      assert.equal(await items.filter({ visible: true }).count(), 0);
      await toggle.focus();
      await page.keyboard.press('Tab');
      await assertFocused(after);

      await toggle.click();
      for (const mode of ['rail', 'navigation']) {
        const nav = page.getByRole('navigation', { name: mode });
        await page.keyboard.press('Tab');
        await assertFocused(nav.getByRole('button', { name: 'Home' }));
        await page.keyboard.press('Tab');
        await assertFocused(nav.getByRole('link', { name: 'Files' }));
      }
      await page.keyboard.press('Tab');
      await assertFocused(after);
      assert.equal(await items.filter({ visible: true }).count(), 8);

      // React's hidden prop is boolean. The native HTML mode remains available through the DOM.
      assert.ok(
        await items.evaluateAll((elements) =>
          elements.every((element) => {
            element.setAttribute('hidden', 'UNTIL-FOUND');
            const style = getComputedStyle(element);
            return style.display !== 'none' && style.contentVisibility === 'hidden';
          }),
        ),
      );
    },
};
