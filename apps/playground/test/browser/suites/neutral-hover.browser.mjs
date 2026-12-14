import assert from 'node:assert/strict';
import { textContrast } from '../helpers.mjs';

export default {
  'Neutral hover keeps affixes, counts and icons readable over glass': async ({ page, mount }) => {
    for (const theme of ['soft-dark', 'frost-light', 'frost-dark']) {
      await mount('neutral-hover', { theme, reducedMotion: 'reduce' });
      await page.evaluate((dark) => {
        document.body.style.background = dark ? 'white' : 'black';
      }, theme.endsWith('dark'));
      await page.getByRole('button', { name: 'Details' }).click();
      const panel = page.locator('.unica-popover-body');
      const check = async (selector, minimum = 4.5) => {
        const element = panel.locator(selector);
        await element.hover();
        const ratio = await textContrast(element);
        assert.ok(ratio >= minimum, theme + ' ' + selector + ' ' + ratio);
      };
      await check('.unica-input-affix');
      await check('.unica-number-input-affix');
      await check('.unica-select-count:visible');
      await check('.unica-select-chrome', 3);
      await check('.unica-tag-disclosure bdi');
      const calendar = panel.locator('.unica-date-picker-action');
      await calendar.focus();
      await check('.unica-date-picker-action', 3);
      const editor = panel.locator('.unica-date-picker-editor');
      await editor.evaluate((node) => {
        node.style.color = getComputedStyle(node, '::placeholder').color;
        node.removeAttribute('placeholder');
      });
      const placeholder = await textContrast(editor);
      assert.ok(placeholder >= 4.5, theme + ' date placeholder ' + placeholder);
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Actions' }).click();
      const description = page.getByText('Includes the current revision');
      await description.hover();
      const ratio = await textContrast(description);
      assert.ok(ratio >= 4.5, theme + ' menu description ' + ratio);
    }
  },

  'Neutral hover keeps supporting text readable on real floating surfaces': async ({
    page,
    mount,
  }) => {
    for (const theme of [
      'soft-dark',
      'frost-dark',
      'pixel-dark',
      'soft-light',
      'frost-light',
      'pixel-light',
    ]) {
      await mount('neutral-hover', { theme, reducedMotion: 'reduce' });
      await page.evaluate((dark) => {
        document.body.style.background = dark ? 'white' : 'black';
      }, theme.endsWith('dark'));
      await page.getByRole('button', { name: 'Details' }).click();
      const location = page.getByRole('textbox', { name: 'Location' });
      await location.hover();
      await location.evaluate((node) => {
        node.style.color = getComputedStyle(node, '::placeholder').color;
        node.removeAttribute('placeholder');
      });
      const placeholder = await textContrast(location);
      assert.ok(placeholder >= 4.5, theme + ' placeholder ' + placeholder);
      await page.keyboard.press('Escape');
      await page.locator('.unica-select-trigger:visible').click();
      const description = page.getByText('First printing');
      await description.hover();
      const ratio = await textContrast(description);
      assert.ok(ratio >= 4.5, theme + ' description ' + ratio);
    }
  },

  'Neutral hover follows the surface across ghost actions and editable fields': async ({
    page,
    mount,
  }) => {
    await mount('neutral-hover', { reducedMotion: 'reduce' });
    const hosts = [
      '.unica-input',
      '.unica-number-input',
      '.unica-select-trigger',
      '.unica-tags-input-shell',
      '.unica-textarea',
    ];
    const action = page.getByRole('button', { name: 'Edit', exact: true });
    const background = (node) =>
      node.evaluate((element) => getComputedStyle(element).backgroundColor);
    for (const theme of [
      'soft-light',
      'soft-dark',
      'frost-light',
      'frost-dark',
      'pixel-light',
      'pixel-dark',
    ]) {
      for (const surface of ['base', 'overlay']) {
        await action.evaluate(
          (el, [theme, surface]) => {
            el.parentElement.dataset.theme = theme;
            el.parentElement.dataset.surface = surface;
          },
          [theme, surface],
        );
        await action.hover();
        const expected = await background(action.locator('.unica-button-face'));
        assert.notEqual(expected, 'rgba(0, 0, 0, 0)');
        for (const selector of hosts) {
          const field = page.locator(selector).first();
          await field.hover();
          const ink = await field.evaluate((node) => {
            const placeholder = node.querySelector('[data-unica-select-empty]');
            const editor = node.querySelector('input:not([type="hidden"]),textarea');
            const color = placeholder
              ? getComputedStyle(placeholder).color
              : getComputedStyle(editor, '::placeholder').color;
            const sample = document.createElement('span');
            sample.style.color = 'var(--neutral-hover-fg)';
            node.append(sample);
            const expected = getComputedStyle(sample).color;
            sample.remove();
            return [color, expected];
          });
          assert.equal(ink[0], ink[1], theme + ' ' + surface + ' ' + selector);
          assert.equal(await background(field), expected, theme + ' ' + surface + ' ' + selector);
        }
        const locked = page.getByRole('textbox', { name: 'Locked' }).locator('..');
        await locked.hover();
        assert.equal(await background(locked), 'rgba(0, 0, 0, 0)');
      }
    }
  },
};
