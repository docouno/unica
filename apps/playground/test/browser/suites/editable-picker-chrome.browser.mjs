import assert from 'node:assert/strict';
import { assertFocused, getBox } from '../helpers.mjs';

const themes = [
  'soft-dark',
  'soft-light',
  'frost-dark',
  'frost-light',
  'pixel-dark',
  'pixel-light',
];
const clearLabels = {
  catalog: 'Clear selection and search text',
  suggestions: 'Clear text',
};

function horizontalGap(a, b) {
  return Math.max(b.x - a.x - a.width, a.x - b.x - b.width);
}

function outline(row) {
  return row.evaluate((node) => {
    const style = getComputedStyle(node);
    return style.outlineStyle === 'none' ? null : `${style.outlineWidth} ${style.outlineStyle}`;
  });
}

async function checkActions(field, clearName, targetSize, radius) {
  const editor = field.getByRole('combobox');
  const disclosure = field.locator('button[aria-expanded]');
  const clear = field.getByRole('button', { name: clearName });
  const status = field.locator('.unica-input-status');
  const empty = await getBox(editor);
  const restingDisclosure = await getBox(disclosure);
  const restingStatus = await getBox(status);
  assert.equal(await field.locator('button').count(), 1);
  assert.equal(await clear.count(), 0);
  assert.ok(horizontalGap(empty, restingStatus) <= 10);
  assert.ok(horizontalGap(restingStatus, restingDisclosure) <= 6);

  await editor.fill('Entry');
  await clear.waitFor();
  const clearBox = await getBox(clear);
  const populatedDisclosure = await getBox(disclosure);
  assert.deepEqual(populatedDisclosure, restingDisclosure);
  assert.equal(clearBox.width, targetSize);
  assert.equal(clearBox.height, targetSize);
  assert.equal(populatedDisclosure.height, targetSize);
  assert.equal(horizontalGap(clearBox, populatedDisclosure), 4);
  assert.equal(empty.width - (await getBox(editor)).width, targetSize + 4);
  for (const action of [clear, disclosure]) {
    assert.equal(await action.evaluate((node) => getComputedStyle(node).borderRadius), radius);
  }
}

const scenarios = {};

for (const theme of themes) {
  scenarios[`Editable picker chrome shares Listbox fills and spaces visible actions in ${theme}`] =
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      await mount('editable-picker-chrome', {
        theme,
        direction: theme.endsWith('light') ? 'rtl' : 'ltr',
        surface: theme.startsWith('frost') ? 'overlay' : 'base',
        textScale: 120,
      });
      const radius = theme.startsWith('pixel') ? '0px' : '4px';
      for (const [id, clearName, targetSize] of [
        ['catalog-s', clearLabels.catalog, 24],
        ['catalog-m', clearLabels.catalog, 28],
        ['catalog-l', clearLabels.catalog, 34],
        ['suggestions', clearLabels.suggestions, 28],
      ]) {
        const field = page.getByTestId(id);
        const editor = field.getByRole('combobox');
        const disclosure = field.locator('button[aria-expanded]');
        const clear = field.getByRole('button', { name: clearName });
        await checkActions(field, clearName, targetSize, radius);
        await editor.press('Escape');
        await disclosure.click();
        const rows = field.getByRole('option');
        const first = rows.first();
        const last = rows.last();
        await first.waitFor();
        const restingBorder = await last.evaluate((node) => getComputedStyle(node).border);
        await editor.press('ArrowDown');
        assert.equal(
          await editor.getAttribute('aria-activedescendant'),
          await first.getAttribute('id'),
        );
        assert.equal(await outline(first), '2px solid');
        const activeBackground = await first.evaluate(
          (node) => getComputedStyle(node).backgroundColor,
        );
        assert.notEqual(
          activeBackground,
          await last.evaluate((node) => getComputedStyle(node).backgroundColor),
        );
        await first.hover();
        assert.equal(await outline(first), null);
        await last.hover();
        assert.equal(
          await editor.getAttribute('aria-activedescendant'),
          await last.getAttribute('id'),
        );
        assert.equal(
          await last.evaluate((node) => getComputedStyle(node).backgroundColor),
          activeBackground,
        );
        assert.equal(await last.evaluate((node) => getComputedStyle(node).border), restingBorder);
        assert.equal(await outline(last), null);
        await editor.press('ArrowDown');
        assert.equal(
          await editor.getAttribute('aria-activedescendant'),
          await last.getAttribute('id'),
        );
        assert.equal(await outline(last), '2px solid');

        await clear.hover();
        assert.equal(await disclosure.getAttribute('aria-expanded'), 'true');
        for (const action of [clear, disclosure]) {
          assert.notEqual(
            await action.evaluate((node) => getComputedStyle(node).backgroundColor),
            'rgba(0, 0, 0, 0)',
          );
        }
        await clear.click();
        assert.equal(await editor.inputValue(), '');
        assert.equal(await clear.count(), 0);
        await assertFocused(editor);
      }
    };
}

scenarios['Editable picker chrome fits coarse actions and renders progress only during loading'] =
  async ({ page, mount, watchPage }) => {
    await mount('editable-picker-chrome', {
      theme: 'frost-light',
      direction: 'rtl',
      textScale: 120,
    });
    const phone = watchPage(
      await page
        .context()
        .browser()
        .newPage({ hasTouch: true, viewport: { width: 360, height: 780 } }),
    );
    try {
      await phone.goto(page.url(), { waitUntil: 'commit' });
      assert.equal(await phone.evaluate(() => matchMedia('(pointer: coarse)').matches), true);
      const field = phone.getByTestId('catalog-l');
      await checkActions(field, clearLabels.catalog, 44, '4px');
      const editor = field.getByRole('combobox');
      const normal = await getBox(editor);
      const toggle = phone.getByRole('button', { name: 'Toggle search loading' });
      await editor.press('Escape');
      await toggle.tap();
      const spinner = field.locator('.unica-input-spinner');
      await spinner.waitFor();
      assert.equal(await editor.getAttribute('aria-busy'), 'true');
      assert.equal(await editor.getAttribute('aria-invalid'), 'true');
      assert.ok((await getBox(editor)).width < normal.width);
      const clear = field.getByRole('button', { name: clearLabels.catalog });
      assert.equal((await getBox(clear)).height, 44);
      await clear.tap();
      assert.equal(await editor.inputValue(), '');
      await assertFocused(editor);
      await toggle.tap();
      assert.equal(await spinner.count(), 0);
      assert.equal(await editor.getAttribute('aria-busy'), null);
    } finally {
      await phone.close();
    }
  };

export default scenarios;
