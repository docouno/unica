import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

async function resize(page, id, width) {
  await page.getByTestId(id).evaluate(async (node, width) => {
    node.style.inlineSize = `${width}px`;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, width);
}

async function preserveThroughResize(page, initial, target) {
  const field = page.getByRole('textbox', { name: 'Reason' });
  await field.fill('Attached to this document');
  const node = await field.elementHandle();
  const before = await page.getByTestId('editor-modes').textContent();
  for (const width of [target, initial, target]) {
    await resize(page, 'editor', width);
    assert.equal(await field.inputValue(), 'Attached to this document');
    assert.ok(await field.evaluate((field, old) => field === old, node));
    await assertFocused(field);
    assert.equal(await page.getByTestId('editor-modes').textContent(), before);
  }
  await resize(page, 'peer', 780);
  assert.equal(await page.getByTestId('peer-mode').textContent(), 'drawer-closed');
  await node.dispose();
}

async function checkPortaledConfirmation({ page, mount }, menuLabel, triggerLabel, removesPopup) {
  for (const initial of [1200, 768]) {
    await mount('app-shell-modal-resize');
    const target = initial === 1200 ? 768 : 1200;
    const editor = page.getByTestId('editor');
    await resize(page, 'editor', initial);
    if (initial === 768) {
      await editor.getByRole('button', { name: 'Inspector', exact: true }).click();
    }
    const menu = editor.getByRole('button', { name: menuLabel, exact: true });
    const opener = await menu.elementHandle();
    await menu.click();
    const trigger = page.getByRole('button', { name: triggerLabel });
    if (initial === 768) {
      await trigger.focus();
      await page.keyboard.press('Enter');
    } else {
      await trigger.click();
    }
    await preserveThroughResize(page, initial, target);
    if (removesPopup) {
      assert.equal(await opener.evaluate((el) => el.isConnected), false);
    }
    await opener.dispose();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelectorAll('dialog:modal').length === 0);
    const next =
      target === 1200
        ? editor.getByRole('main', { name: 'Document' })
        : editor.getByRole('button', { name: 'Inspector', exact: true });
    await next.waitFor();
    await assertFocused(next);
  }
}

export default {
  'Fractional shell content width admits the initial controlled Inspector request before any rounded or transformed measurement':
    async ({ page, mount }) => {
      await mount('app-shell-modal-resize');
      await page.getByRole('button', { name: 'Mount fractional shell' }).click();
      const sheet = page.getByRole('dialog', { name: 'Properties' });
      await sheet.waitFor();
      await assertFocused(sheet.getByRole('heading', { name: 'Properties', exact: true }));
      assert.equal(await page.getByTestId('editor-modes').textContent(), 'drawer-open');
      assert.equal(await page.getByTestId('requests').textContent(), '[]');
    },
  'Panel resizing preserves a direct native dialog and applies only the final width after close or removal':
    async ({ page, mount }) => {
      await mount('app-shell-modal-resize');
      const editor = page.getByTestId('editor');
      const open = editor.getByRole('button', { name: 'Open native confirmation' });
      await open.click();
      await preserveThroughResize(page, 1200, 768);
      const native = page.getByRole('dialog', { name: 'Native confirmation' });
      await native.evaluate((dialog) => {
        dialog.close();
        dialog.ownerDocument.querySelector('[data-testid="elsewhere"]').focus();
      });
      await editor.getByRole('button', { name: 'Inspector', exact: true }).waitFor();
      await assertFocused(page.getByTestId('elsewhere'));
      await editor.getByRole('button', { name: 'Inspector', exact: true }).click();
      await open.click();
      await preserveThroughResize(page, 768, 1200);
      await native.getByRole('button', { name: 'Remove confirmation' }).click();
      await page.waitForFunction(() => document.querySelectorAll('dialog:modal').length === 0);
      await assertFocused(editor.getByRole('main', { name: 'Document' }));
      assert.equal(
        (await page.getByTestId('editor-modes').textContent()).split(',').at(-1),
        'dock-open',
      );
    },
  'Panel resizing preserves a Modal launched from a portaled Popover in both dock and sheet presentations':
    (context) =>
      checkPortaledConfirmation(context, 'Inspect options', 'Confirm from options', false),
  'Panel resizing preserves a shared Modal after its initiating Popover unmounts in either presentation':
    (context) =>
      checkPortaledConfirmation(context, 'More actions', 'Request shared approval', true),
  'Panel resizing stays independent of a shared programmatic Modal when focus was last inside the panel':
    async ({ page, mount }) => {
      await mount('app-shell-modal-resize');
      await page.getByRole('button', { name: 'Open native confirmation' }).focus();
      await page
        .getByRole('button', { name: 'Open external workflow' })
        .evaluate((el) => el.click());
      const reason = page.getByRole('dialog', { name: 'Shared approval' }).getByRole('textbox');
      await reason.fill('External approval');
      await resize(page, 'editor', 768);
      assert.equal(
        (await page.getByTestId('editor-modes').textContent()).split(',').at(-1),
        'drawer-closed',
      );
      await assertFocused(reason);
    },
};
