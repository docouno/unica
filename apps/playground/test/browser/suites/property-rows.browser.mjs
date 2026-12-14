import assert from 'node:assert/strict';
import { assertFocused, getBox } from '../helpers.mjs';

async function setWidth(locator, width) {
  await locator.evaluate((node, value) => (node.style.inlineSize = value + 'px'), width);
}

async function settle(page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

export default {
  'Property and settings rows wrap at their own widths and keep the label and gap distinct':
    async ({ page, mount }) => {
      await mount('property-rows', { theme: 'pixel-light', textScale: 120, direction: 'rtl' });
      const form = page.locator('#rows');
      for (const [id, label, floor] of [
        ['single', 'Alias', 248],
        ['explained', 'Editor', 285],
      ]) {
        const row = page.locator('#' + id);
        const input = row.getByRole('textbox', { name: label });
        const heading = row.locator('label');
        const frame = row.locator('.fixture-editor');
        await setWidth(form, floor - 1);
        const narrow = await getBox(frame);
        const top = await getBox(heading);
        assert.ok(narrow.y >= top.y + top.height + 7);
        assert.ok(narrow.width <= 221);
        await setWidth(form, floor);
        const wide = await getBox(frame);
        const head = await getBox(heading);
        assert.ok(head.x >= wide.x + wide.width + 15);
        assert.ok(Math.abs(wide.width - floor * 0.44) < 1);
        // A click in the two-column gap may blur a previous editor, but never activates this one.
        const bounds = await getBox(row);
        await page.mouse.click(wide.x + wide.width + 8, bounds.y + bounds.height / 2);
        assert.equal(
          await input.evaluate((node) => node === node.ownerDocument.activeElement),
          false,
        );
        await heading.click();
        await assertFocused(input);
      }
      assert.equal(await page.locator('#editor').getAttribute('aria-describedby'), 'editor-help');
      assert.match(await page.locator('#rows').ariaSnapshot(), /Editorial/);
    },

  'A bounded action bar clears focused editors as the summary grows and releases a short canvas':
    async ({ page, mount }) => {
      await mount('property-rows', {
        theme: 'frost-dark',
        textScale: 120,
        direction: 'rtl',
        forcedColors: 'active',
      });
      await page.getByLabel('Example').selectOption('bar');
      const canvas = page.getByRole('region', { name: 'Preferences' });
      const bar = page.getByRole('region', { name: 'Preference changes' });
      const field = page.getByRole('textbox', { name: 'Last setting' });
      await field.focus();
      async function checkClearance() {
        await settle(page);
        const editor = await getBox(field);
        const surface = await getBox(bar);
        const area = await getBox(canvas);
        assert.ok(editor.y >= area.y - 1 && editor.y + editor.height + 3 <= surface.y);
        assert.ok(Math.abs(area.y + area.height - surface.y - surface.height - 16) < 2);
        const padding = await canvas.evaluate((node) =>
          parseFloat(getComputedStyle(node).scrollPaddingBlockEnd),
        );
        assert.ok(padding >= surface.height + 16);
        await assertFocused(field);
      }
      await checkClearance();
      await page.getByText('Change summary length').evaluate((node) => node.click());
      await checkClearance();
      await page.locator('#bounded').evaluate((node) => (node.style.blockSize = '132px'));
      await settle(page);
      assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'static');
      assert.ok(
        await canvas.evaluate(
          (node) => parseFloat(getComputedStyle(node).scrollPaddingBlockEnd) < 24,
        ),
      );
      for (const control of [
        field,
        bar.getByRole('button', { name: 'Discard' }),
        bar.getByRole('button', { name: 'Save', exact: true }),
      ]) {
        await control.evaluate((node) => node.scrollIntoView({ block: 'nearest' }));
        const box = await getBox(control);
        const area = await getBox(canvas);
        assert.ok(box.y >= area.y - 1 && box.y + box.height <= area.y + area.height + 1);
      }
      await page.locator('#bounded').evaluate((node) => (node.style.blockSize = '470px'));
      await settle(page);
      assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'sticky');

      // Workbench fits a full layout into each artboard with CSS zoom.
      const shell = page.locator('#bounded');
      await page.getByText('Change summary length').evaluate((node) => node.click());
      await shell.evaluate((node) => {
        Object.assign(node.style, { zoom: '0.31', inlineSize: '710px', blockSize: '72px' });
      });
      await field.focus();
      await settle(page);
      assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'static');
      await shell.evaluate((node) => (node.style.blockSize = '320px'));
      await settle(page);
      assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'sticky');
      const geometry = await canvas.evaluate((node) => {
        const editor = node.querySelector('input');
        const surface = node.querySelector('[aria-label="Preference changes"]');
        const scale = node.getBoundingClientRect().height / node.offsetHeight;
        const box = () => surface.getBoundingClientRect();
        const gap = () => (box().top - editor.getBoundingClientRect().bottom) / scale;
        editor.blur();
        // Put the editor partly behind the bar, then suppress the browser's focus scroll.
        node.scrollTop -= gap() + 16;
        const initialGap = gap();
        const start = node.scrollTop;
        editor.focus({ preventScroll: true });
        return {
          initialGap,
          finalGap: gap(),
          scrollDistance: node.scrollTop - start,
          height: box().height / scale,
          padding: parseFloat(getComputedStyle(node).scrollPaddingBlockEnd),
        };
      });
      assert.ok(geometry.initialGap < -12, JSON.stringify(geometry));
      assert.ok(Math.abs(geometry.finalGap - 8) < 3, JSON.stringify(geometry));
      assert.ok(Math.abs(geometry.scrollDistance - (8 - geometry.initialGap)) < 3);
      assert.ok(Math.abs(geometry.padding - (geometry.height + 16 + 8)) < 2);

      // A focused editor can have a different scale from the canvas and its bar.
      await field.evaluate((node) => (node.style.zoom = '2'));
      const shortHeight = await canvas.evaluate((node) => {
        const editor = node.querySelector('input');
        const scale = node.getBoundingClientRect().height / node.offsetHeight;
        const editorHeight = editor.getBoundingClientRect().height / scale;
        const ordinaryHeight = 44;
        const barClearance = parseFloat(getComputedStyle(node).scrollPaddingBlockEnd);
        const chrome = node.closest('#bounded').offsetHeight - node.clientHeight;
        return chrome + barClearance + 8 + (ordinaryHeight + editorHeight) / 2;
      });
      await shell.evaluate((node, height) => (node.style.blockSize = height + 'px'), shortHeight);
      await settle(page);
      assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'static');
      await bar.getByRole('button', { name: 'Discard' }).focus();
      await settle(page);
      assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'sticky');
      for (const destination of ['outside', 'body']) {
        await field.focus();
        await settle(page);
        assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'static');
        await canvas.evaluate((node) => (node.scrollTop = 0));
        if (destination === 'outside') {
          await page.keyboard.press('Shift+Tab');
          await assertFocused(page.getByRole('link', { name: 'Skip to content' }));
        } else {
          await field.evaluate((node) => node.blur());
          await assertFocused(page.locator('body'));
        }
        await settle(page);
        assert.equal(await bar.evaluate((node) => getComputedStyle(node).position), 'sticky');
        const restored = await canvas.evaluate((node) => ({
          padding: parseFloat(getComputedStyle(node).scrollPaddingBlockEnd),
          scrollTop: node.scrollTop,
        }));
        assert.ok(Math.abs(restored.padding - geometry.padding) < 2);
        assert.equal(restored.scrollTop, 0);
      }
      await page.getByText('Toggle action bar').click();
      assert.equal(await bar.count(), 0);
      assert.ok(
        await canvas.evaluate(
          (node) => parseFloat(getComputedStyle(node).scrollPaddingBlockEnd) < 24,
        ),
      );
    },

  'Interactive submission reveals the first invalid inspector editor and preserves native external form ownership':
    async ({ page, mount }) => {
      for (const width of [1280, 768]) {
        await page.setViewportSize({ width, height: 820 });
        await mount('property-rows');
        await page.getByLabel('Example').selectOption('form');
        const form = page.locator('form');
        const code = page.locator('input[name="code"]');
        const title = page.getByRole('textbox', { name: 'Title' });
        await title.focus();
        const original = await code.elementHandle();
        assert.equal(await form.evaluate((node) => node.checkValidity()), false);
        assert.deepEqual(await form.evaluate((node) => new FormData(node).getAll('code')), ['']);
        assert.equal(await code.isVisible(), false);
        await assertFocused(title);
        await title.press('Enter');
        await code.waitFor({ state: 'visible' });
        await settle(page);
        await assertFocused(code);
        assert.equal(await code.evaluate((node, initial) => node === initial, original), true);
        assert.equal(await page.locator('dialog:modal').count(), width < 1100 ? 1 : 0);
        await code.fill('ADR-1');
        assert.deepEqual(await form.evaluate((node) => new FormData(node).getAll('code')), [
          'ADR-1',
        ]);
        await code.press('Enter');
        await page.getByText('Saved Design notes (ADR-1).').waitFor();
        assert.equal(await page.locator('dialog:modal').count(), 0);
        await original.dispose();
      }
    },

  'A declined automatic inspector reveal leaves an available correction action': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 750, height: 600 });
    await mount('property-rows');
    await page.getByLabel('Example').selectOption('deferred');
    const publish = page.getByRole('button', { name: 'Publish document' });
    await publish.click();
    await assertFocused(publish);
    assert.equal(await page.locator('dialog:modal').count(), 0);
    await page.getByText('Reference code is required.').waitFor();
    await page.getByRole('button', { name: 'Correct Reference code' }).click();
    const code = page.getByRole('textbox', { name: 'Reference code' });
    await code.waitFor();
    await assertFocused(code);
  },

  'Submitting from the compact inspector returns to the first invalid canvas field': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 768, height: 820 });
    await mount('property-rows');
    await page.getByLabel('Example').selectOption('form');
    const title = page.getByRole('textbox', { name: 'Title' });
    await title.fill('');
    await page.getByRole('button', { name: 'Inspector', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Publishing details', exact: true });
    const code = dialog.getByRole('textbox', { name: 'Reference code' });
    await code.fill('ADR-1');
    await dialog.getByRole('button', { name: 'Save metadata' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('status').filter({ hasText: 'Title is required.' }).waitFor();
    await assertFocused(title);
    await title.fill('Release notes');
    await title.press('Enter');
    await page.getByText('Saved Release notes (ADR-1).').waitFor();
  },

  'A changed draft or new external focus supersedes a pending canvas correction': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 768, height: 820 });
    for (const change of ['draft', 'focus']) {
      await mount('property-rows');
      const outside = page.getByLabel('Example');
      await outside.selectOption('form');
      const title = page.getByRole('textbox', { name: 'Title' });
      await title.fill('');
      const opener = page.getByRole('button', { name: 'Inspector', exact: true });
      await opener.click();
      const dialog = page.getByRole('dialog', { name: 'Publishing details', exact: true });
      await dialog.getByRole('textbox', { name: 'Reference code' }).fill('ADR-1');
      if (change === 'draft') {
        // A form subscriber updates the draft while the sheet close is being processed.
        await page.locator('form').evaluate((form) => {
          form.ownerDocument.addEventListener(
            'submit',
            () => {
              const code = form.elements.namedItem('code');
              code.value = 'ADR-2';
              code.dispatchEvent(new Event('input', { bubbles: true }));
            },
            { once: true },
          );
        });
      } else {
        // Another focus owner takes over as the native sheet returns focus to its opener.
        await opener.evaluate((button) => {
          button.addEventListener(
            'focus',
            () => button.ownerDocument.querySelector('select').focus(),
            { once: true },
          );
        });
      }
      await dialog
        .getByRole('button', { name: 'Save metadata' })
        .evaluate((submitter) => submitter.form.requestSubmit(submitter));
      await dialog.waitFor({ state: 'hidden' });
      await settle(page);
      await assertFocused(change === 'draft' ? opener : outside);
      if (change === 'draft') {
        assert.equal(await page.locator('input[name="code"]').inputValue(), 'ADR-2');
      }
    }
  },
};
