import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

const button = (owner, name) => owner.getByRole('button', { name, exact: true });
const nav = (page, name = 'Editor') => page.getByRole('navigation', { name, exact: true });
const command = (page, name) => button(page, name).evaluate((node) => node.click());
const waitFocus = (target) =>
  target.evaluate(
    (node) =>
      new Promise((resolve, reject) => {
        const until = performance.now() + 2000;
        function inspect() {
          if (node.ownerDocument.activeElement === node) {
            resolve();
          } else if (performance.now() > until) {
            reject(new Error(`Focus stayed on ${node.ownerDocument.activeElement?.outerHTML}`));
          } else {
            requestAnimationFrame(inspect);
          }
        }
        inspect();
      }),
  );
const setWidth = (page, width) =>
  page.getByTestId('strip-width').evaluate((node, size) => {
    node.style.inlineSize = size + 'px';
  }, width);

export default {
  'DocumentTabs preserves the actual removal order and asynchronous focus ownership': async ({
    mount,
    page,
  }) => {
    await mount('document-tabs');
    const strip = nav(page);
    await command(page, 'Delay close');
    await button(strip, 'Close B').click();
    await command(page, 'Reorder');
    await command(page, 'Commit removal');
    assert.equal(await button(strip, 'A').getAttribute('aria-current'), 'page');
    assert.equal(await button(strip, 'A').evaluate((n) => n === document.activeElement), false);
    await command(page, 'Accept close');
    await waitFocus(button(strip, 'A'));
    await button(strip, 'Close C').click();
    await command(page, 'Accept close');
    const outside = button(page, 'Other task');
    await outside.focus();
    await command(page, 'Commit removal');
    await assertFocused(outside);

    const add = button(strip, 'Open another document');
    await add.click();
    await command(page, 'Decline D');
    await command(page, 'Append D');
    await assertFocused(add);
    assert.equal(await button(strip, 'D').getAttribute('aria-current'), null);
  },

  'DocumentTabs resolves dirty confirmation, background deletion and the last destination': async ({
    mount,
    page,
  }) => {
    await mount('document-tabs');
    const strip = nav(page);
    await command(page, 'Confirm close');
    const close = button(strip, 'Close B');
    await close.click();
    const modal = page.getByRole('alertdialog');
    await waitFocus(button(modal, 'Keep document'));
    await button(modal, 'Keep document').click();
    await waitFocus(close);
    assert.equal(await button(strip, 'B, Unsaved changes').getAttribute('aria-current'), 'page');
    await close.click();
    await button(modal, 'Discard document').click();
    await waitFocus(button(strip, 'C'));
    assert.equal(await button(strip, 'C').getAttribute('aria-current'), 'page');
    await button(strip, 'A').focus();
    await page.keyboard.press('Delete');
    await button(modal, 'Discard document').click();
    await waitFocus(button(strip, 'C'));
    await button(strip, 'Close C').click();
    await button(modal, 'Discard document').click();
    await waitFocus(button(strip, 'Open another document'));

    await mount('document-tabs');
    await command(page, 'Disable creation');
    for (const id of ['A', 'B', 'C']) {
      await button(nav(page), 'Close ' + id).click();
    }
    await waitFocus(nav(page));
  },

  'DocumentTabs releases an abandoned command in a modal and accepts its nested close confirmation':
    async ({ mount, page }) => {
      await mount('document-tabs');
      await button(page, 'Open workspace dialog').click();
      const workspace = page.getByRole('dialog', { name: 'Workspace' });
      const strip = nav(workspace);
      const add = button(strip, 'Open another document');
      await add.click();
      await workspace.getByRole('textbox', { name: 'Other editor' }).fill('Independent edit');
      await add.focus();
      await command(workspace, 'Append D');
      await command(workspace, 'Accept D');
      await button(strip, 'D').and(page.locator('[aria-current="page"]')).waitFor();
      await assertFocused(add);

      await command(workspace, 'Confirm close');
      const dirtyClose = button(strip, 'Close B');
      await dirtyClose.click();
      const confirmation = page.getByRole('alertdialog');
      await waitFocus(button(confirmation, 'Keep document'));
      await button(confirmation, 'Keep document').click();
      await waitFocus(dirtyClose);
      await dirtyClose.click();
      await button(confirmation, 'Discard document').click();
      await waitFocus(button(strip, 'C'));
      assert.ok(await workspace.evaluate((node) => node.matches(':modal')));

      // A new task can also start from a shortcut without first focusing a sibling.
      await command(workspace, 'Delay close');
      const closeA = button(strip, 'Close A');
      await closeA.click();
      await page.keyboard.press('F2');
      const search = page.getByRole('dialog', { name: 'Search workspace' });
      await button(search, 'Done searching').click();
      await waitFocus(closeA);
      await command(workspace, 'Commit removal');
      await command(workspace, 'Accept close');
      await closeA.waitFor({ state: 'detached' });
      assert.equal(
        await strip.evaluate((node) => node.contains(node.ownerDocument.activeElement)),
        false,
      );
    },

  'DocumentTabs keeps an unrelated timer dialog and its restored opener in control': async ({
    mount,
    page,
  }) => {
    for (const resultFirst of [true, false]) {
      await mount('document-tabs');
      await button(page, 'Open workspace dialog').click();
      const workspace = page.locator('dialog[aria-label="Workspace"]');
      const strip = nav(workspace);
      const add = button(strip, 'Open another document');
      await add.click();
      await workspace.locator('dialog').evaluate((node) => {
        setTimeout(() => node.showModal(), 0);
      });
      const search = page.getByRole('dialog', { name: 'Search workspace' });
      const done = button(search, 'Done searching');
      await waitFocus(done);
      if (resultFirst) {
        await done.click();
        await waitFocus(add);
        await command(workspace, 'Accept D');
        await command(workspace, 'Append D');
      } else {
        // The owner supplies data and resolves the promise while its editor is inert.
        await workspace.getByText('Append D', { exact: true }).evaluate((node) => node.click());
        await workspace.getByText('Accept D', { exact: true }).evaluate((node) => node.click());
        await workspace
          .locator('[aria-label="D"][aria-current="page"]')
          .waitFor({ state: 'attached' });
        await assertFocused(done);
        await done.click();
      }
      await button(strip, 'D').and(page.locator('[aria-current="page"]')).waitFor();
      await waitFocus(add);
    }
  },

  'DocumentTabs observes focus transfers within the same shadow root': async ({ mount, page }) => {
    await mount('document-tabs');
    await page.locator('#root').evaluate((root) => {
      const host = root.ownerDocument.createElement('div');
      root.after(host);
      host.attachShadow({ mode: 'open' }).append(root);
    });
    const strip = nav(page);
    const add = button(strip, 'Open another document');
    await add.click();
    await button(page, 'Other task').focus();
    await add.focus();
    await command(page, 'Append D');
    await command(page, 'Accept D');
    await button(strip, 'D').and(page.locator('[aria-current="page"]')).waitFor();
    assert.ok(await add.evaluate((node) => node.getRootNode().activeElement === node));
  },

  'DocumentTabs receives explicit focus from a confirmation before either delayed close step':
    async ({ mount, page }) => {
      for (const [action, complete] of [
        ['Accept before removal', 'Commit removal'],
        ['Remove before reply', 'Accept close'],
      ]) {
        await mount('document-tabs');
        const strip = nav(page);
        await command(page, 'Confirm close');
        await button(strip, 'Close B').click();
        const modal = page.getByRole('alertdialog');
        await waitFocus(button(modal, 'Keep document'));
        await button(modal, action).click();
        await waitFocus(strip);
        await command(page, complete);
        await waitFocus(button(strip, 'C'));
        assert.equal(await button(strip, 'C').getAttribute('aria-current'), 'page');
      }
    },

  'DocumentTabs waits for an accepted confirmation to return focus after the document is gone':
    async ({ mount, page }) => {
      for (const leaveWindow of ['never', 'before', 'after']) {
        await mount('document-tabs');
        const strip = nav(page);
        await command(page, 'Confirm close');
        await button(strip, 'Close B').click();
        const modal = page.getByRole('alertdialog');
        const discard = button(modal, 'Discard and wait');
        const leaveForFrame = async () => {
          await modal.evaluate((dialog) => {
            const frame = dialog.ownerDocument.createElement('iframe');
            frame.title = 'Separate editor';
            frame.srcdoc = '<input aria-label="Other work">';
            dialog.append(frame);
          });
          const blurred = page.evaluate(
            () =>
              new Promise((resolve) => {
                window.addEventListener('blur', (event) => resolve(event.isTrusted), {
                  once: true,
                });
              }),
          );
          await modal
            .frameLocator('iframe')
            .getByRole('textbox')
            .fill('Review from another context');
          assert.equal(await blurred, true);
        };
        if (leaveWindow === 'before') {
          await leaveForFrame();
        }
        await discard.click();
        await page.locator('[aria-label="C"][aria-current="page"]').waitFor({ state: 'attached' });
        await assertFocused(discard);
        if (leaveWindow === 'after') {
          await leaveForFrame();
        }
        await button(modal, 'Finish confirmation').click();
        await waitFocus(leaveWindow === 'never' ? button(strip, 'C') : strip);
      }
    },

  'DocumentTabs fits an overflow picker at the same width in either direction and reveals its choice':
    async ({ mount, page }) => {
      await mount('document-tabs', { direction: 'rtl', theme: 'frost-light', textScale: 120 });
      const strip = nav(page, 'Addressed files');
      const all = button(strip, 'All open documents');
      const add = button(strip, 'Open another document');
      const picker = strip.getByRole('region', { name: 'All open documents' });
      const draft = button(strip, 'Draft');
      await all.click();
      await waitFocus(button(picker, 'Document with a long full title for review'));
      assert.equal(
        await picker.evaluate(
          (node) => node.matches(':popover-open') && node.dataset.surface === 'overlay',
        ),
        true,
      );
      assert.equal(await picker.getByRole('listitem').count(), 5);
      await button(picker, 'Draft').click();
      await waitFocus(draft);
      const fits = await draft.evaluate((node) => {
        const row = node.closest('li').getBoundingClientRect();
        const bounds = node.closest('ul').parentElement.getBoundingClientRect();
        return row.left >= bounds.left - 1 && row.right <= bounds.right + 1;
      });
      assert.equal(fits, true);
      await all.click();
      await page.keyboard.press('Escape');
      await waitFocus(all);
      await setWidth(page, 1200);
      await all.waitFor({ state: 'hidden' });
      await waitFocus(draft);
      // Find the first width at which it disappears. The title cap also
      // responds to container width, so measure the real transition.
      const threshold = await strip.evaluate(async (node) => {
        const holder = node.parentElement;
        const frame = () => new Promise(requestAnimationFrame);
        let narrow = 200,
          wide = 1200;
        while (wide - narrow > 1) {
          const middle = Math.floor((narrow + wide) / 2);
          holder.style.inlineSize = middle + 'px';
          await frame();
          await frame();
          if (node.querySelector('[aria-label="All open documents"]')) {
            narrow = middle;
          } else {
            wide = middle;
          }
        }
        return wide;
      });
      await setWidth(page, threshold - 1);
      await all.waitFor();
      await all.click();
      await picker.waitFor();
      await setWidth(page, threshold);
      await all.waitFor({ state: 'hidden' });
      await waitFocus(draft);
      await setWidth(page, 200);
      await all.click();
      await button(page, 'Other task').click();
      await picker.waitFor({ state: 'hidden' });
      await assertFocused(button(page, 'Other task'));
      assert.equal(await add.count(), 1);
    },

  'DocumentTabs flips its picker, releases a clipped anchor and keeps touch actions reachable in forced colors':
    async ({ mount, page }) => {
      const device = await page.context().newCDPSession(page);
      try {
        await device.send('Emulation.setTouchEmulationEnabled', {
          enabled: true,
          maxTouchPoints: 1,
        });
        await mount('document-tabs', {
          theme: 'pixel-dark',
          textScale: 120,
          forcedColors: 'active',
          reducedMotion: 'reduce',
        });
        const strip = nav(page, 'Addressed files');
        const all = button(strip, 'All open documents');
        const host = page.getByTestId('strip-width');
        await host.evaluate((node) =>
          Object.assign(node.style, { position: 'fixed', bottom: '2px', margin: 0 }),
        );
        for (const action of [
          all,
          button(strip, 'Open another document'),
          button(nav(page), 'Close B'),
        ]) {
          const box = await action.boundingBox();
          assert.ok(box.width >= 44 && box.height >= 44);
        }
        const selected = button(strip, 'Document with a long full title for review');
        await selected.focus();
        const appearance = await selected.evaluate((node) => ({
          motion: getComputedStyle(node).transitionDuration,
          focus: getComputedStyle(node).outlineStyle,
          current: getComputedStyle(node.closest('li')).borderStyle,
        }));
        assert.deepEqual(appearance, { motion: '0s', focus: 'solid', current: 'solid' });
        await all.click();
        const popup = strip.getByRole('region', { name: 'All open documents' });
        await popup.and(page.locator('[data-side="top"]')).waitFor();
        const surface = await popup.boundingBox();
        const anchor = await all.boundingBox();
        assert.ok(surface.y + surface.height <= anchor.y);
        await host.evaluate((node) => {
          node.style.insetInlineStart = '150vw';
        });
        await popup.waitFor({ state: 'hidden' });
        assert.equal(await all.getAttribute('aria-expanded'), 'false');
      } finally {
        await device.detach();
      }
    },

  'DocumentTabs keeps native links and honours a late veto and the document base target': async ({
    mount,
    page,
  }) => {
    await mount('document-tabs');
    const strip = nav(page, 'Addressed files');
    const all = button(strip, 'All open documents');
    const picker = strip.getByRole('region', { name: 'All open documents' });
    await all.click();
    const route = picker.getByRole('link', { name: 'Route' });
    assert.equal(await route.getAttribute('href'), '#approved');
    await command(page, 'Cancel links');
    await route.click();
    assert.equal(await page.getByTestId('changes').textContent(), '');
    assert.equal(await picker.isVisible(), true);
    await mount('document-tabs');
    await all.click();
    await page.evaluate(() => {
      const base = document.createElement('base');
      base.target = '_blank';
      document.head.append(base);
    });
    const popupPromise = page.waitForEvent('popup');
    await route.click();
    const external = await popupPromise;
    assert.equal(await page.getByTestId('changes').textContent(), '');
    await external.close();
    await page.evaluate(() => document.querySelector('base').remove());
    await route.click();
    await picker.waitFor({ state: 'hidden' });
    assert.equal(await page.getByTestId('changes').textContent(), 'r');
    assert.equal(new URL(page.url()).hash, '#approved');
  },
};
