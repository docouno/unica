import assert from 'node:assert/strict';

async function openPicker(page, name) {
  await page.evaluate((key) => {
    window.editablePickerShadows[key].root.querySelector('input').focus();
  }, name);
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(
    (key) =>
      window.editablePickerShadows[key].root.querySelector(
        '[popover]:popover-open[data-unica-editable-picker-positioned]',
      ),
    name,
  );
}

async function waitForClose(page, name) {
  await page.waitForFunction((key) => {
    const { root } = window.editablePickerShadows[key];
    return (
      !root.querySelector('[popover]:popover-open') &&
      root.querySelector('input').getAttribute('aria-expanded') === 'false'
    );
  }, name);
}

export default {
  'Editable picker classifies internal choices and outside hits in closed shadow roots': async ({
    page,
    mount,
  }) => {
    await mount('editable-picker-shadow');
    for (const name of ['single', 'nested']) {
      await openPicker(page, name);
      const option = await page.evaluate((key) => {
        const row = window.editablePickerShadows[key].root.querySelectorAll('[role="option"]')[1];
        const box = row.getBoundingClientRect();
        return [box.left + box.width / 2, box.top + box.height / 2];
      }, name);
      await page.mouse.click(...option);
      await waitForClose(page, name);
      assert.deepEqual(
        await page.evaluate((key) => {
          const { root } = window.editablePickerShadows[key];
          return [root.querySelector('input').value, root.activeElement?.localName];
        }, name),
        ['Item two', 'input'],
      );

      await openPicker(page, name);
      const padding = await page.evaluate((key) => {
        const box = window.editablePickerShadows[key].host.getBoundingClientRect();
        return [box.left + 5, box.top + 5];
      }, name);
      await page.mouse.click(...padding);
      await waitForClose(page, name);
      assert.equal(
        await page.evaluate(
          (key) => window.editablePickerShadows[key].root.activeElement?.localName,
          name,
        ),
        'input',
      );

      await openPicker(page, name);
      await page.evaluate((key) => window.editablePickerShadows[key].outsideButton.focus(), name);
      await waitForClose(page, name);
      assert.equal(
        await page.evaluate((key) => {
          const { outsideButton } = window.editablePickerShadows[key];
          return outsideButton.getRootNode().activeElement === outsideButton;
        }, name),
        true,
      );
    }
  },
};
