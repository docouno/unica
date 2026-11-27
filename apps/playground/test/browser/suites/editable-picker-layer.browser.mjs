import assert from 'node:assert/strict';
import { assertFocused, getBox } from '../helpers.mjs';

const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const option = (scope, name) => scope.getByRole('option', { name, exact: true });

async function openDrawer({ page, mount }, options) {
  await mount('editable-picker-layer', options);
  await button(page, 'Edit suggestions').click();
  const dialog = page.getByRole('dialog', { name: 'Suggestion settings' });
  await dialog.waitFor();
  return {
    dialog,
    editor: dialog.getByRole('combobox', { name: 'Drawer suggestions', exact: true }),
    popover: dialog.locator('[popover="manual"]:popover-open'),
  };
}

async function activateCommand(page, id) {
  await page.locator(`#${id}`).evaluate((node) => node.click());
}

export default {
  'Editable picker virtual focus scrolls its rail inside Drawer and drops removed active rows':
    async ({ page, mount }) => {
      const { dialog, editor, popover } = await openDrawer(
        { page, mount },
        {
          theme: 'frost-dark',
          direction: 'rtl',
          textScale: 120,
          reducedMotion: 'reduce',
          forcedColors: 'active',
        },
      );
      await editor.focus();
      await editor.evaluate((node) => node.setSelectionRange(1, 3));
      const scroll = dialog.getByTestId('drawer-scroll');
      const scrollStart = await scroll.evaluate((node) => node.scrollTop);
      const documentStart = await page.evaluate(() => document.scrollingElement.scrollTop);

      await editor.press('ArrowDown');
      await popover.waitFor();
      assert.equal(
        await popover.evaluate((node) => node.closest('dialog').matches(':modal')),
        true,
      );
      const listbox = popover.getByRole('listbox');
      assert.equal(await editor.getAttribute('aria-controls'), await listbox.getAttribute('id'));
      const first = option(listbox, 'Entry 1');
      assert.equal(
        await editor.getAttribute('aria-activedescendant'),
        await first.getAttribute('id'),
      );
      assert.equal(await first.getAttribute('aria-selected'), 'true');
      await activateCommand(page, 'remove-first');
      assert.equal(await editor.getAttribute('aria-activedescendant'), null);
      await editor.press('Enter');
      assert.equal(await dialog.getByTestId('drawer-submissions').textContent(), '1');
      assert.equal(await editor.inputValue(), 'Entry');
      assert.equal(await popover.count(), 0);

      await editor.press('ArrowUp');
      await popover.waitFor();
      const last = option(listbox, 'Entry 24');
      assert.equal(
        await editor.getAttribute('aria-activedescendant'),
        await last.getAttribute('id'),
      );
      await editor.press('ArrowDown');
      assert.equal(
        await editor.getAttribute('aria-activedescendant'),
        await last.getAttribute('id'),
      );
      assert.equal(await scroll.evaluate((node) => node.scrollTop), scrollStart);
      assert.equal(await page.evaluate(() => document.scrollingElement.scrollTop), documentStart);
      assert.equal(
        await last.evaluate((row) => {
          for (
            let parent = row.parentElement;
            parent && !parent.hasAttribute('popover');
            parent = parent.parentElement
          ) {
            if (parent.scrollTop > 0) {
              return true;
            }
          }
          return false;
        }),
        true,
      );
      assert.equal(
        await last.evaluate((row) => {
          const rail = row.closest('.unica-editable-picker-rail');
          const rowBounds = row.getBoundingClientRect();
          const railBounds = rail.getBoundingClientRect();
          const rowStyle = getComputedStyle(row);
          const inactiveStyle = getComputedStyle(row.previousElementSibling);
          return (
            Math.round(rowBounds.bottom) <= Math.round(railBounds.bottom) &&
            Math.round(rowBounds.top) >= Math.round(railBounds.top) &&
            parseFloat(rowStyle.borderInlineStartWidth) >= 2 &&
            rowStyle.borderInlineStartColor !== inactiveStyle.borderInlineStartColor
          );
        }),
        true,
      );
      await assertFocused(editor);
      assert.deepEqual(
        await editor.evaluate((node) => [node.selectionStart, node.selectionEnd]),
        [1, 3],
      );

      await activateCommand(page, 'veto-escape');
      await editor.press('Escape');
      assert.equal(await popover.count(), 1);
      await activateCommand(page, 'veto-escape');
      await editor.press('Escape');
      assert.equal(await popover.count(), 0);
      assert.equal(await dialog.count(), 1);
      await assertFocused(editor);

      await editor.press('ArrowDown');
      const next = button(dialog, 'Next control');
      await next.focus();
      assert.equal(await popover.count(), 0);
      assert.equal(await editor.getAttribute('aria-controls'), null);
      assert.equal(await editor.getAttribute('aria-activedescendant'), null);
      await assertFocused(next);

      const context = dialog.getByRole('textbox', { name: 'Required context' });
      await context.fill('');
      await editor.press('ArrowDown');
      await dialog.locator('form').evaluate((form) => form.requestSubmit());
      await assertFocused(context);
      assert.equal(await popover.count(), 0);
      await context.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await assertFocused(button(page, 'Edit suggestions'));
    },

  'Editable picker Retry restores keyboard focus once and late responses stay closed': async ({
    page,
    mount,
  }) => {
    const { dialog, editor, popover } = await openDrawer({ page, mount });
    await editor.press('ArrowDown');
    await activateCommand(page, 'lookup-error');
    const retry = button(dialog, 'Retry');
    await popover.getByText('The directory is offline.').waitFor();
    assert.equal(await popover.getByRole('option').count(), 0);
    await editor.press('Tab');
    assert.equal(await popover.count(), 0);
    await assertFocused(retry);
    await retry.press('Enter');
    await assertFocused(editor);
    await popover.waitFor();
    assert.equal(await popover.getByRole('option').count(), 0);

    await activateCommand(page, 'lookup-error');
    await popover.getByText('The directory is offline.').waitFor();
    await retry.click();
    await assertFocused(editor);
    const next = button(dialog, 'Next control');
    await next.focus();
    await activateCommand(page, 'lookup-ready');
    assert.equal(await popover.count(), 0);
    await assertFocused(next);

    await editor.press('ArrowDown');
    await popover.getByRole('option', { name: 'Entry 1', exact: true }).waitFor();
    await activateCommand(page, 'hide-editor');
    assert.equal(await popover.count(), 0);
    await next.focus();
    await next.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  },

  'Editable picker native IME preedit cannot select or submit inside Drawer': async ({
    page,
    mount,
  }) => {
    const { dialog, editor, popover } = await openDrawer({ page, mount });
    await editor.press('ArrowDown');
    await popover.waitFor();
    await editor.evaluate((node) => node.setSelectionRange(node.value.length, node.value.length));
    const values = dialog.getByTestId('drawer-values');
    const submits = dialog.getByTestId('drawer-submissions');
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.imeSetComposition', {
        text: 'とう',
        selectionStart: 2,
        selectionEnd: 2,
      });
      assert.equal(await editor.inputValue(), 'Entryとう');
      assert.equal(await values.textContent(), '[]');
      await page.keyboard.press('Enter');
      assert.equal(await submits.textContent(), '0');
      assert.equal(await dialog.count(), 1);
      await session.send('Input.insertText', { text: '東京' });
      await page.waitForFunction(
        () => document.getElementById('drawer-suggestions')?.value === 'Entry東京',
      );
      await dialog.getByText('["Entry東京"]', { exact: true }).waitFor();
    } finally {
      await session.detach();
    }
    assert.equal(await submits.textContent(), '0');
    await assertFocused(editor);
    await editor.press('Enter');
    assert.equal(await submits.textContent(), '1');
  },

  'Editable picker honors onInput cancellation when native IME finishes': async ({
    page,
    mount,
  }) => {
    const { dialog, editor, popover } = await openDrawer({ page, mount });
    await activateCommand(page, 'veto-input');
    await editor.focus();
    await editor.evaluate((node) => node.setSelectionRange(node.value.length, node.value.length));
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.imeSetComposition', {
        text: 'とう',
        selectionStart: 2,
        selectionEnd: 2,
      });
      assert.equal(await editor.inputValue(), 'Entryとう');
      await session.send('Input.insertText', { text: '東京' });
      await page.waitForFunction(
        () => document.getElementById('drawer-suggestions')?.value === 'Entry',
      );
    } finally {
      await session.detach();
    }
    assert.equal(await dialog.getByTestId('drawer-values').textContent(), '[]');
    assert.deepEqual(await editor.evaluate((node) => [...new FormData(node.form)]), [
      ['suggestions', 'Entry'],
    ]);
    assert.equal(await popover.count(), 0);
    await assertFocused(editor);
  },

  'Editable picker touch scrolling does not pick a suggestion and a tap accepts once': async ({
    page,
    mount,
  }) => {
    const { dialog, editor, popover } = await openDrawer(
      { page, mount },
      {
        reducedMotion: 'reduce',
      },
    );
    await editor.press('ArrowDown');
    await popover.waitFor();
    const session = await page.context().newCDPSession(page);
    const move = (type, x, y) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x === undefined ? [] : [{ x, y }],
      });
    try {
      await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      const panel = await getBox(popover);
      const x = panel.x + panel.width / 2;
      const y = panel.y + panel.height * 0.75;
      await move('touchStart', x, y);
      for (let step = 1; step <= 8; step++) {
        await move('touchMove', x, y - (step * panel.height) / 16);
      }
      await move('touchEnd');
      assert.equal(await editor.inputValue(), 'Entry');
      await popover.waitFor();
      await page.waitForFunction(() => {
        const list = document.querySelector('[popover]:popover-open [role="listbox"]');
        return list?.parentElement?.scrollTop > 0;
      });

      const row = option(popover, 'Entry 14');
      await row.scrollIntoViewIfNeeded();
      const target = await getBox(row);
      await move('touchStart', target.x + target.width / 2, target.y + target.height / 2);
      await move('touchEnd');
      await popover.waitFor({ state: 'hidden' });
      assert.equal(await editor.inputValue(), 'Entry 14');
      assert.equal(await dialog.getByTestId('drawer-values').textContent(), '["Entry 14"]');
      await assertFocused(editor);
    } finally {
      await session.detach();
    }
  },
};
