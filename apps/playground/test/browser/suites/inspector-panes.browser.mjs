import assert from 'node:assert/strict';
import { assertFocused, getBox } from '../helpers.mjs';

export default {
  'Inspector panes reveal backward keyboard focus below the owning sticky header': async ({
    page,
    mount,
  }) => {
    for (const [layout, width] of [
      ['Short dock', 1440],
      ['Uneven sections', 1440],
      ['Short dock', 390],
    ]) {
      await page.setViewportSize({ width, height: 240 });
      await mount('inspector-panes', { reducedMotion: 'reduce' });
      await page.getByText(layout).click();
      if (width === 390) {
        await page.getByRole('button', { name: 'Inspector', exact: true }).click();
        await page.locator('[data-unica-dialog-whole-scroll]').waitFor();
      } else if (layout === 'Short dock') {
        await page.locator('[data-unica-app-shell-whole-scroll]').waitFor();
      }
      for (const [name, next] of [
        ['Field 0', page.getByRole('textbox', { name: 'Field 1', exact: true })],
        ['Reference', page.getByRole('button', { name: 'Add', exact: true })],
      ]) {
        const first = page.getByRole('textbox', { name, exact: true });
        await next.focus();
        await first.evaluate((node) => {
          const panel = node.closest(
            '[data-unica-dialog-whole-scroll], [data-unica-app-shell-whole-scroll]',
          );
          const scroller = panel ?? document.scrollingElement;
          scroller.scrollTop +=
            node.getBoundingClientRect().top - (panel?.getBoundingClientRect().top ?? 0) - 4;
        });
        await page.keyboard.press('Shift+Tab');
        await assertFocused(first);
        assert.ok(
          await first.evaluate((node) => {
            const box = node.getBoundingClientRect();
            const header = node.closest('aside').querySelector('.unica-app-shell-aside-header');
            return (
              box.top >= header.getBoundingClientRect().bottom &&
              document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === node
            );
          }),
          layout + ' ' + width + ' ' + name,
        );
      }
    }
  },

  'Inspector panes keep actions clear of the dock toggle during shared scrolling': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 240 });
    for (const direction of ['ltr', 'rtl']) {
      for (const layout of ['Short dock', 'Uneven sections']) {
        await mount('inspector-panes', { direction, reducedMotion: 'reduce' });
        await page.getByText(layout).click();
        const add = page.getByRole('button', { name: 'Add', exact: true });
        const toggle = page.getByRole('button', { name: 'Hide inspector' });
        await toggle.waitFor();
        if (layout === 'Short dock') {
          await page.locator('[data-unica-app-shell-whole-scroll]').evaluate((node) => {
            node.scrollTop = node.scrollHeight;
          });
        } else {
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        }
        const action = await getBox(add);
        const control = await getBox(toggle);
        assert.ok(action.y < control.y + control.height && action.y + action.height > control.y);
        assert.ok(action.x + action.width <= control.x || control.x + control.width <= action.x);
        await add.click();
        await assertFocused(add);
      }
    }
  },

  'Inspector panes keep tall footers reachable when a short sheet docks': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 390, height: 320 });
    await mount('inspector-panes', { reducedMotion: 'reduce' });
    await page.getByText('Short dock').click();
    await page.getByRole('button', { name: 'Inspector', exact: true }).click();
    await page.locator('dialog:modal [data-unica-dialog-whole-scroll]').waitFor();
    await page.setViewportSize({ width: 1440, height: 320 });
    await page.locator('dialog:modal').waitFor({ state: 'hidden' });
    const file = page.getByRole('textbox', { name: 'File', exact: true });
    for (const height of [320, 680, 320]) {
      await page.setViewportSize({ width: 1440, height });
      await file.evaluate((node) => node.scrollIntoView({ block: 'center' }));
      await file.click({ timeout: 2400 });
      await assertFocused(file);
    }
  },

  'Inspector panes keep unequal bodies reachable in a document and on a short sheet': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 720 });
    await mount('inspector-panes', { reducedMotion: 'reduce' });
    await page.getByText('Uneven sections').click();
    const last = page.getByRole('textbox', { name: 'Field 7', exact: true });
    const file = page.getByRole('textbox', { name: 'File', exact: true });
    async function reach() {
      for (const target of [file, last]) {
        await target.evaluate((node) => node.scrollIntoView({ block: 'center' }));
        await target.click();
        await assertFocused(target);
      }
      assert.ok((await getBox(file)).y > (await getBox(last)).y);
    }
    await reach();
    await page.setViewportSize({ width: 390, height: 320 });
    await page.getByRole('button', { name: 'Inspector', exact: true }).click();
    const whole = page.locator('dialog:modal [data-unica-dialog-whole-scroll]');
    await whole.waitFor();
    await reach();
    await page.setViewportSize({ width: 390, height: 188 });
    await reach();
    await page.setViewportSize({ width: 390, height: 640 });
    await whole.waitFor({ state: 'detached' });
    await reach();
  },

  'Inspector panes share a single sheet control and independently lift their headers': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 390, height: 480 });
    await mount('inspector-panes', {
      theme: 'frost-dark',
      direction: 'rtl',
      textScale: 120,
      reducedMotion: 'reduce',
    });
    const open = page.getByRole('button', { name: 'Inspector', exact: true });
    await open.click();
    const sheet = page.getByRole('dialog', { name: 'Inspector' });
    const close = sheet.getByRole('button', { name: 'Close inspector' });
    await close.waitFor();
    async function checkDate() {
      const date = page.getByRole('textbox', { name: 'Review' });
      await date.waitFor();
      assert.ok(
        await date.evaluate((n) => n.clientWidth > 0 && n.scrollWidth <= n.clientWidth + 1),
      );
    }
    await checkDate();
    const headers = sheet.locator('.unica-app-shell-aside-header:visible');
    const bodies = sheet.locator('.unica-app-shell-aside-body');
    assert.equal(await headers.count(), 2);
    assert.equal(await sheet.locator('.unica-app-shell-sheet-header:visible').count(), 0);
    assert.equal((await getBox(headers.first())).height, (await getBox(headers.last())).height);
    assert.equal((await getBox(close)).height, 44);
    assert.equal((await getBox(close.locator('.unica-button-face'))).height, 30);
    const notes = sheet.getByRole('tab', { name: 'Notes' });
    await notes.hover();
    const plate = await notes.evaluate((node) => {
      const style = getComputedStyle(node, '::before');
      return [style.height, style.backgroundColor, style.transitionDuration];
    });
    assert.equal(plate[0], '30px');
    assert.notEqual(plate[1], 'rgba(0, 0, 0, 0)');
    assert.equal(plate[2], '0s');
    assert.ok((await getBox(notes)).height >= 44);
    const lifted = async () =>
      headers.evaluateAll((nodes) =>
        nodes.map((node) => getComputedStyle(node).backdropFilter !== 'none'),
      );
    async function scroll(index, top) {
      await bodies.nth(index).evaluate(async (node, top) => {
        node.scrollTop = top;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, top);
    }
    await scroll(0, 80);
    assert.deepEqual(await lifted(), [true, false]);
    await scroll(1, 80);
    assert.deepEqual(await lifted(), [true, true]);
    const emulation = await page.context().newCDPSession(page);
    await emulation.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    assert.deepEqual(await lifted(), [false, false]);
    const backgrounds = await headers.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).backgroundColor),
    );
    for (const color of backgrounds) {
      assert.match(color, /^rgb\(/);
    }
    await emulation.detach();
    await scroll(0, 0);
    assert.deepEqual(await lifted(), [false, true]);
    await sheet.getByRole('tab', { name: 'Credits' }).click();
    await page.setViewportSize({ width: 390, height: 188 });
    await sheet.locator('[data-unica-dialog-whole-scroll]').waitFor();
    assert.ok(
      (await getBox(headers.last())).y >=
        (await getBox(sheet.getByText('Valleys'))).y +
          (await getBox(sheet.getByText('Valleys'))).height,
    );
    await page.setViewportSize({ width: 390, height: 480 });
    await sheet.locator('[data-unica-dialog-whole-scroll]').waitFor({ state: 'detached' });
    await page.keyboard.press('Escape');
    await assertFocused(open);
    await page.setViewportSize({ width: 1440, height: 480 });
    await page.getByRole('region', { name: 'Resources' }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Hide inspector' }).count(), 1);
    await checkDate();
  },
};
