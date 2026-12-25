import assert from 'node:assert/strict';
import { assertFocused, getBox, pressKeys } from '../helpers.mjs';

const requests = async (page) => JSON.parse(await page.getByTestId('requests').textContent());
const item = (page, name) => page.getByRole('treeitem', { name, exact: true });
const settle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
async function composition(page, origin, name) {
  await page.setViewportSize({ width: 980, height: 850 });
  await page.goto(
    origin +
      '/?item=' +
      name +
      '&tab=compositions&block=window&family=soft&scheme=light&vp=768&raw=1',
    { waitUntil: 'domcontentloaded', timeout: 20000 },
  );
  await page.locator('html[data-wb-ready="1"]').waitFor({ state: 'attached', timeout: 20000 });
}
export default {
  'Windowed collections swap at the moving record edge from any grab point': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Group order' });
    await list.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page);
    const rows = list.locator('.unica-record-frame-header');
    const box = await getBox(rows.nth(1));
    const marker = list.locator('.unica-list-slot');
    const x = box.x + 54;
    for (const direction of [-1, 1]) {
      const peer = await getBox(rows.nth(1 + direction));
      const middle = peer.y + peer.height / 2;
      const leading = direction < 0 ? box.y : box.y + box.height;
      for (const grab of [3, box.height / 2, box.height - 3]) {
        const y = box.y + grab;
        const crossing = y + middle - leading;
        await page.mouse.move(x, y);
        await page.mouse.down();
        const check = async (delta, expected) => {
          await page.mouse.move(x, crossing + direction * delta);
          await settle(page);
          assert.deepEqual(await getBox(marker), expected);
        };
        await check(-2, box);
        await check(2, peer);
        // Crossing back a couple of pixels must not oscillate between slots.
        await check(-2, peer);
        await page.mouse.move(x, y);
        await settle(page);
        assert.deepEqual(await getBox(marker), box);
        await page.mouse.up();
        assert.equal(await page.getByTestId('priority').textContent(), '');
      }
    }

    // The pointer is still below the midpoint when the top edge has crossed it.
    const bottom = box.y + box.height - 3;
    await page.mouse.move(x, bottom);
    await page.mouse.down();
    await page.mouse.move(x, bottom - box.height);
    await page.mouse.up();
    assert.equal(await page.getByTestId('priority').textContent(), 'inner 1 0');
  },
  'DisclosureList keeps guides stationary and highlights the entire header through its actions':
    async ({ page, mount }) => {
      await mount('windowed-collections', { theme: 'soft-dark' });
      const parent = page.getByRole('button', { name: 'Group priority' });
      const group = page.getByRole('list', { name: 'Group order' });
      const child = group.getByRole('listitem').first();
      const last = group.getByRole('listitem').last();
      const header = parent.locator(
        'xpath=ancestor::div[contains(@class,"unica-record-frame-header")][1]',
      );
      const leaf = child.locator('.unica-record-frame-header');
      const link = child.getByRole('link');
      const clear = 'rgba(0, 0, 0, 0)';
      const fill = (node) => node.evaluate((el) => getComputedStyle(el).backgroundColor);
      await group.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const frame = page.getByRole('list', { name: 'Priorities' });
      const stroke = await frame.evaluate((el) => getComputedStyle(el).borderTopColor);
      const stem = () =>
        header.evaluate((el) => {
          const line = getComputedStyle(el, '::before');
          const caret = el.querySelector('.unica-record-frame-caret').getBoundingClientRect();
          return {
            gap: parseFloat(line.top) + el.getBoundingClientRect().top - caret.bottom,
            height: line.height,
            ink: line.backgroundColor,
            below: line.borderBlockEndColor,
            transition: line.transition,
          };
        });
      await page.mouse.move(0, 0);
      const motion = await stem();
      assert.equal(
        motion.transition,
        await header.evaluate((el) => getComputedStyle(el).transition),
      );
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const rest = await stem();
      assert.equal(rest.gap, 2);
      assert.equal(rest.ink, stroke);
      assert.equal(rest.below, stroke);
      assert.notEqual(rest.transition, motion.transition);
      await parent.hover();
      const background = await fill(header);
      assert.notEqual(background, clear);
      assert.equal(await fill(leaf), clear);
      const lifted = { ...rest, ink: clear };
      assert.deepEqual(await stem(), lifted, 'Only the ink within the header blends into the fill');
      for (const target of [link, child.getByRole('button', { name: 'Remove' })]) {
        await target.hover();
        assert.equal(await fill(header), clear);
        assert.equal(await fill(leaf), background);
        assert.equal(await fill(link), clear, 'The link must not add another layer');
      }
      const guide = (node, pseudo) =>
        node.evaluate((el, part) => {
          const line = getComputedStyle(el, part);
          return [line.borderBlockEndColor, line.borderBlockEndWidth, line.borderEndStartRadius];
        }, pseudo);
      assert.deepEqual(await stem(), rest);
      const elbow = await guide(child, '::after');
      assert.equal(elbow[0], stroke);
      assert.equal(elbow[1], '1px');
      assert.ok(parseFloat(elbow[2]) > 0);
      assert.deepEqual(await guide(last, '::after'), elbow);
      assert.equal(await last.evaluate((el) => getComputedStyle(el, '::before').content), 'none');

      await page.mouse.move(0, 0);
      await parent.focus();
      await page.keyboard.down('Space');
      assert.notEqual(await fill(header), clear);
      assert.deepEqual(await stem(), lifted, 'Pressing without hover keeps the same geometry');
      await page.keyboard.up('Space');
      assert.equal(await parent.getAttribute('aria-expanded'), 'false');
    },
  'Windowed collections move disclosure headers and nested links independently': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const outer = page.getByRole('list', { name: 'Priorities' });
    const nested = page.getByRole('list', { name: 'Group order' });
    const group = outer.getByRole('button', { name: 'Group priority' });
    const last = page.getByTestId('priority');
    const first = nested.getByRole('link').first();
    const rows = nested.getByRole('listitem');
    await outer.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page);
    assert.equal(await outer.locator('.unica-drag-handle').count(), 0);
    assert.equal(await first.getAttribute('aria-keyshortcuts'), 'Control+Space');
    const source = await getBox(rows.first());
    const next = await getBox(rows.nth(1));
    const header = rows.first().locator('.unica-record-frame-header');
    const ink = await getBox(header);
    await first.focus();
    await page.mouse.move(ink.x + 80, ink.y + 14);
    await page.mouse.down();
    // Align the moving header with its neighbour, regardless of contact offset.
    await page.mouse.move(next.x + 80, ink.y + 14 + next.height, { steps: 4 });
    const preview = page.locator('.unica-list-preview');
    await preview.waitFor();
    assert.equal((await getBox(preview)).height, source.height);
    assert.equal((await getBox(preview)).width, source.width);
    assert.equal(await nested.getByRole('link').count(), 3);
    assert.equal(await preview.getByRole('link').count(), 1);
    assert.equal(await preview.getByRole('button', { name: 'Remove' }).isVisible(), true);
    const fill = (el) => getComputedStyle(el).backgroundColor;
    assert.equal(await first.evaluate(fill), 'rgba(0, 0, 0, 0)');
    const carried = await getBox(header);
    assert.deepEqual(carried, { ...ink, x: next.x, y: ink.y + next.height });
    const plate = await preview.evaluate((el) => {
      const style = getComputedStyle(el, '::before');
      return [parseFloat(style.width), parseFloat(style.height)];
    });
    assert.deepEqual(plate, [ink.width, ink.height]);
    assert.deepEqual(await getBox(nested.locator('.unica-list-slot')), {
      ...ink,
      y: ink.y + next.height,
    });
    assert.equal((await getBox(rows.nth(1))).y, source.y);
    assert.equal(await outer.locator('.unica-list-slot').count(), 1);
    assert.equal(await nested.locator('.unica-list-slot').count(), 1);
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '');
    await page.mouse.up();
    assert.equal(await last.textContent(), 'inner 0 2');
    assert.equal(new URL(page.url()).hash, '');
    const from = await getBox(group);
    const to = await getBox(outer.getByRole('button', { name: 'First priority' }));
    const expanded = await getBox(outer.locator(':scope > li').last());
    await group.focus();
    await page.mouse.move(from.x + 80, from.y + 14);
    await page.mouse.down();
    await page.mouse.move(to.x + 80, to.y + 4, { steps: 5 });
    await preview.waitFor();
    assert.equal(
      await preview.locator('.unica-record-frame-name').first().textContent(),
      'Group priority',
    );
    assert.equal(await preview.locator('li').count(), 3);
    assert.equal(await outer.getByRole('list', { name: 'Group order' }).count(), 1);
    assert.equal((await getBox(preview)).height, expanded.height);
    assert.equal(
      await preview.locator('.unica-record-frame-header').first().evaluate(fill),
      'rgba(0, 0, 0, 0)',
    );
    assert.equal((await getBox(outer.locator('.unica-list-slot'))).height, expanded.height - 8);
    assert.deepEqual(await getBox(group), { ...from, x: to.x, y: to.y - 10 });
    await pressKeys(page, 'Enter', 'Space');
    assert.equal(await group.getAttribute('aria-expanded'), 'true');
    await page.mouse.up();
    assert.equal(await last.textContent(), 'outer 1 0');
    assert.equal(await group.getAttribute('aria-expanded'), 'true');
    const outline = (el) => getComputedStyle(el).outlineStyle;
    await page.emulateMedia({ forcedColors: 'active' });
    await group.focus();
    await page.keyboard.press('Control+Space');
    assert.equal(await group.evaluate(outline), 'dashed');
    await page.keyboard.press('Escape');
    assert.equal(await group.evaluate(outline), 'solid');
    await page.emulateMedia({ forcedColors: 'none' });
    await first.focus();
    await page.keyboard.press('Control+Space');
    assert.equal(await first.evaluate(outline), 'dashed');
    await pressKeys(page, 'ArrowDown', 'Enter');
    assert.equal(await last.textContent(), 'inner 0 2');
    await assertFocused(first);
    await group.click();
    assert.equal(await group.getAttribute('aria-expanded'), 'false');
    await group.click();
    await first.click();
    assert.equal(new URL(page.url()).hash, '#record-0');
  },
  'Windowed collections keep guides visible below the fourth folder even in a narrow pane': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    for (const name of ['Deep window', 'Deep hierarchy']) {
      const tree = page.getByRole('tree', { name });
      for (const width of [640, 180]) {
        await tree.evaluate((el, size) => {
          el.style.width = size + 'px';
        }, width);
        const folder = await getBox(tree.locator('[aria-label="E"] .unica-navigation-icon'));
        const last = tree.locator('[aria-label="Last document"]');
        const leaf = await getBox(last);
        assert.ok(Math.abs(leaf.x - 12 - (folder.x + folder.width / 2)) < 1);
        assert.ok(leaf.width > 90);
        const guide = await last.locator('.unica-tree-spacer').evaluate((el) => {
          const style = getComputedStyle(el, '::before');
          return [
            style.borderBlockEndColor,
            parseFloat(style.borderEndStartRadius),
            style.borderBlockEndWidth,
          ];
        });
        assert.notEqual(guide[0], 'rgba(0, 0, 0, 0)');
        assert.ok(guide[1] > 0);
        assert.equal(guide[2], '1px');
        assert.equal(await tree.evaluate((el) => el.scrollWidth > el.clientWidth), width === 180);
      }
    }
  },
  'Windowed collections reveal deep labels and pan to a hidden branch on touch in either direction':
    async ({ page, origin, watchPage }) => {
      const context = await page
        .context()
        .browser()
        .newContext({ hasTouch: true, viewport: { width: 360, height: 720 } });
      try {
        const touch = watchPage(await context.newPage());
        const cdp = await context.newCDPSession(touch);
        for (const dir of ['ltr', 'rtl']) {
          await touch.goto(
            origin + '/test/browser/index.html?fixture=windowed-collections&theme=soft-light',
          );
          for (const name of ['Deep window', 'Deep hierarchy']) {
            const tree = touch.getByRole('tree', { name });
            await tree.evaluate((el, d) => {
              el.style.width = '136px';
              el.dir = d;
              el.scrollIntoView({ block: 'center' });
            }, dir);
            const source = await getBox(tree.locator('[aria-label="Source"]'));
            const target = await getBox(tree.locator('[aria-label="Destination"]'));
            // Aim inside the scrollport, excluding any vertical scrollbar.
            const edge = await tree.evaluate((el) => {
              const left = el.getBoundingClientRect().left + el.clientLeft;
              return el.dir === 'rtl' ? left + 4 : left + el.clientWidth - 4;
            });
            const box = await getBox(tree);
            assert.ok(
              dir === 'rtl' ? target.x + target.width < box.x : target.x > box.x + box.width,
            );
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchStart',
              touchPoints: [{ x: source.x + 90, y: source.y + 18 }],
            });
            await touch.locator('.unica-tree-preview').waitFor();
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchMove',
              touchPoints: [
                {
                  x: edge,
                  y: target.y + target.height / 2,
                },
              ],
            });
            // Keep the finger still while expansion widens the scrollable subtree.
            const opened = tree.locator('[aria-label="Destination"][aria-expanded="true"]');
            await opened.waitFor();
            await settle(touch);
            assert.equal(await opened.getAttribute('data-unica-drag-zone'), 'inside');
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await settle(touch);
            assert.equal(
              await touch
                .getByTestId(name === 'Deep window' ? 'window-target' : 'plain-target')
                .textContent(),
              'one',
            );
          }
          const tree = touch.getByRole('tree', { name: 'Deep window' });
          for (const zoom of ['1', '0.5', '1.25']) {
            await tree.locator('[aria-label="Source"]').press('Enter');
            await tree.evaluate((el, scale) => {
              el.parentElement.style.zoom = scale;
              el.scrollLeft = 0;
              el.style.height = '92px';
            }, zoom);
            const external = touch.getByRole('button', { name: 'Select deep document' });
            await external.focus();
            await external.press('Enter');
            await settle(touch);
            await assertFocused(external);
            const box = await getBox(tree);
            const label = await getBox(
              tree.locator('[aria-label="Last document"] .unica-navigation-label'),
            );
            assert.ok(label.x >= box.x - 1 && label.x + label.width <= box.x + box.width + 1);
            assert.ok(label.y >= box.y - 1 && label.y + label.height <= box.y + box.height + 1);
          }
        }
      } finally {
        await context.close();
      }
    },
  'Windowed collections allow two taps without a permanent grip in a focusable panel': async ({
    page,
    origin,
    watchPage,
  }) => {
    const context = await page
      .context()
      .browser()
      .newContext({ hasTouch: true, viewport: { width: 980, height: 850 } });
    try {
      const touch = watchPage(await context.newPage());
      await composition(touch, origin, 'list');
      const list = touch.getByRole('list', { name: 'Reading queue' });
      await list.evaluate((el) => {
        el.parentElement.tabIndex = -1;
      });
      const first = list.getByRole('listitem').first();
      const grip = first.getByRole('button');
      assert.equal(await grip.evaluate((el) => getComputedStyle(el).opacity), '0');
      await first.locator('.unica-list-item-title').tap();
      assert.equal(await grip.getAttribute('data-unica-drag-source'), '');
      const row = await getBox(list.getByRole('listitem').nth(1));
      await touch.touchscreen.tap(row.x + 60, row.y + row.height - 5);
      await settle(touch);
      assert.match(await list.getByRole('listitem').nth(1).textContent(), /Getting started/);
    } finally {
      await context.close();
    }
  },
  'Windowed collections keep activation separate from row dragging and end only at the logical last sibling':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const tree = page.getByRole('tree', { name: 'Explorer' });
      const library = item(page, 'Library');
      assert.equal(await tree.locator('.unica-drag-handle').count(), 0);
      await library.locator('.unica-tree-disclosure').click();
      assert.equal(await library.getAttribute('aria-selected'), 'false');
      await item(page, 'Note 0').locator('.unica-navigation-icon').click();
      assert.equal(await item(page, 'Note 0').getAttribute('aria-selected'), 'true');
      assert.equal(await tree.locator('[data-unica-drag-source]').count(), 0);
      const group = tree.locator('[role=group]');
      assert.equal(await group.locator('[data-unica-tree-last]').count(), 0);
      await page.getByRole('button', { name: 'Reveal', exact: true }).click();
      await item(page, 'Note 9999').waitFor();
      assert.equal(
        await group.locator('[data-unica-tree-last] > [role=treeitem]').getAttribute('aria-label'),
        'Note 9999',
      );
      assert.deepEqual(await requests(page), []);
    },
  'Windowed collections keep idle records quiet and let the text start a drag': async ({
    page,
    origin,
  }) => {
    await composition(page, origin, 'list');
    const list = page.getByRole('list', { name: 'Reading queue' });
    const first = list.getByRole('listitem').first();
    const text = first.locator('.unica-list-item-title');
    const control = first.getByRole('button');
    await list.evaluate((el) => {
      el.parentElement.tabIndex = -1;
      el.setAttribute('data-unica-list-reserve-leading', '');
    });
    await settle(page);
    const opacity = () => control.evaluate((el) => getComputedStyle(el).opacity);
    await page.mouse.move(1, 1);
    assert.equal(await opacity(), '0');
    const before = await getBox(text);
    const x = Math.round(before.x + 20);
    await page.mouse.move(x, before.y + 8);
    assert.equal(await opacity(), '0');
    assert.deepEqual(await getBox(text), before);
    await page.mouse.down();
    const second = await getBox(list.getByRole('listitem').nth(1));
    const aligned = before.y + 8 + second.height;
    await page.mouse.move(x, aligned, { steps: 5 });
    const copy = page.locator('.unica-list-preview');
    assert.equal(await copy.locator('.unica-list-item-title').textContent(), 'Getting started');
    assert.ok(await copy.locator('.unica-list-item-description').isVisible());
    assert.equal(await list.getByText('Getting started', { exact: true }).count(), 1);
    const slot = list.locator('.unica-list-slot');
    const marker = await getBox(slot);
    const lifted = await getBox(copy.locator('.unica-list-item-title'));
    assert.equal(lifted.x, before.x);
    assert.equal(lifted.width, before.width);
    assert.equal(marker.height, (await getBox(copy)).height);
    assert.equal(marker.y + marker.height, second.y + second.height);
    assert.equal((await getBox(list.getByRole('listitem').nth(1))).y + second.height, marker.y);
    for (const delta of [1, -1, 2, -2]) {
      await page.mouse.move(x, aligned + delta);
      await settle(page);
      assert.deepEqual(await getBox(slot), marker);
    }
    await page.mouse.up();
    await settle(page);
    assert.match(await list.getByRole('listitem').nth(1).textContent(), /Getting started/);
    await page.mouse.move(1, 1);
    await control.focus();
    assert.equal(await opacity(), '1');
  },
  'Windowed collections cancel before pickup and mark a forbidden keyboard destination': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections', { theme: 'pixel-light' });
    const move = page
      .getByRole('list', { name: 'Sets' })
      .getByRole('button', { name: 'Move Note 2' });
    await move.scrollIntoViewIfNeeded();
    await move.hover();
    await page.mouse.down();
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await page.locator('[data-unica-drag-source]').count(), 0);
    const other = page
      .getByRole('list', { name: 'Sets' })
      .getByRole('button', { name: 'Move Note 0' });
    await other.click();
    // The destination moves out from under the pointer to open the slot.
    const dest = await getBox(move);
    await page.mouse.move(dest.x + 5, dest.y + dest.height - 2);
    await settle(page);
    assert.equal(await page.locator('[data-unica-drag-zone="after"]').count(), 1);
    await page.mouse.down();
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await page.locator('[data-unica-drag-source]').count(), 0);
    await move.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await assertFocused(move);
    const rest = await move.evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.keyboard.press('Space');
    assert.notEqual(await move.evaluate((el) => getComputedStyle(el).backgroundColor), rest);
    assert.equal(await move.evaluate((el) => getComputedStyle(el).opacity), '1');
    await page.keyboard.press('Escape');
    const inbox = item(page, 'Inbox');
    await inbox.focus();
    await pressKeys(page, 'Control+Space', 'ArrowDown');
    assert.equal(await inbox.evaluate((el) => getComputedStyle(el).opacity), '1');
    const locked = item(page, 'Locked');
    assert.equal(await locked.getAttribute('data-unica-drag-zone'), 'unavailable');
    assert.ok(await locked.locator('.unica-drag-unavailable').isVisible());
    await page.keyboard.press('Enter');
    assert.deepEqual(await requests(page), []);
    assert.equal(await page.locator('.unica-drag-unavailable').count(), 0);
  },
  'Windowed collections keep sparse Tab neighbors and measured border boxes on resize': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const viewport = page.getByTestId('viewport');
    await settle(page);
    await viewport.evaluate((el) => {
      el.style.width = '310px';
    });
    await settle(page);
    const first = await getBox(viewport.locator('[data-unica-virtual-key="0"]'));
    const next = await getBox(viewport.locator('[data-unica-virtual-key="1"]'));
    assert.equal(next.y - first.y, 96);
    const list = page.getByRole('list', { name: 'Sparse' });
    for (const [key, expected] of [
      ['Tab', 5100],
      ['Shift+Tab', 5000],
    ]) {
      await list.evaluate((el) => {
        el.parentElement.scrollTop = 5050 * 40;
      });
      await list.getByRole('button', { name: 'Go 5050', exact: true }).focus();
      await page.keyboard.press(key);
      await assertFocused(list.getByRole('button', { name: 'Go ' + expected, exact: true }));
    }
  },
  'Windowed collections dismiss an externally closed preview on release and respect hidden handles':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const list = page.getByRole('list', { name: 'Sets' });
      await list.scrollIntoViewIfNeeded();
      const move = list.getByRole('button', { name: 'Move Note 2' });
      const other = list.getByRole('button', { name: 'Move Note 1' });
      const from = await getBox(move);
      const to = await getBox(other);
      await page.evaluate(() =>
        window.addEventListener(
          'pointerup',
          () => document.querySelector('.unica-drag-preview')?.hidePopover(),
          { capture: true, once: true },
        ),
      );
      await page.mouse.move(from.x + 9, from.y + 9);
      await page.mouse.down();
      await page.mouse.move(to.x + 8, to.y + 2, { steps: 5 });
      await page.locator('.unica-drag-preview').waitFor();
      await page.mouse.up();
      assert.deepEqual(await requests(page), []);
      await move.evaluate((el) => {
        el.hidden = true;
      });
      assert.equal(await list.locator('[data-unica-drag-id="2"]').isVisible(), false);
    },
  'Windowed collections switch from hover to arrows at the displayed boundary': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Sets' });
    await list.scrollIntoViewIfNeeded();
    await list.getByRole('button', { name: 'Move Note 0' }).click();
    const last = await getBox(list.getByRole('button', { name: 'Move Note 3' }));
    await page.mouse.move(last.x + 4, last.y + last.height - 2);
    await settle(page);
    const where = () =>
      list
        .locator('[data-unica-drag-zone="after"] [data-unica-drag-id]')
        .getAttribute('data-unica-drag-id');
    assert.equal(await where(), '3');
    const second = list.locator(':scope > li').nth(1);
    await second.evaluate((el) => {
      el.style.paddingBottom = el.offsetHeight + 'px';
    });
    await settle(page);
    assert.equal(await where(), '2');
    await second.evaluate((el) => {
      el.style.paddingBottom = '';
    });
    await settle(page);
    assert.equal(await where(), '3');
    await pressKeys(page, 'ArrowUp', 'Enter');
    assert.deepEqual(await requests(page), [{ id: '0', beforeId: '3' }]);
  },
  'Windowed collections keep a declined tree destination closed and the source visible': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const inbox = item(page, 'Inbox');
    await inbox.focus();
    await pressKeys(page, 'Control+Space', 'ArrowUp', 'Enter');
    await settle(page);
    assert.deepEqual(await requests(page), [{ id: 'empty', parentId: 'folder', beforeId: null }]);
    assert.equal(await item(page, 'Library').getAttribute('aria-expanded'), 'false');
    await assertFocused(inbox);
  },
  'Windowed collections retain nested focus and align the initial last row after a height clamp':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const initial = page.getByTestId('initial');
      await settle(page);
      const last = await getBox(initial.locator('[data-unica-virtual-key="99"]'));
      const rect = await getBox(initial);
      assert.ok(Math.abs(last.y + last.height - rect.y - rect.height) <= 1);
      const outer = page.getByRole('list', { name: 'Outer window' }).locator('..');
      await outer.evaluate((el) => {
        el.scrollTop = 5000;
      });
      const child = page.getByRole('button', { name: 'Child 0' });
      await child.focus();
      await outer.evaluate((el) => {
        el.scrollTop = 0;
      });
      await settle(page);
      await assertFocused(child);
    },
  'Windowed collections reveal the far edge of a tall target and announce its current label':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const list = page.getByRole('list', { name: 'Mixed' });
      await list.getByRole('button', { name: 'Move Note 0' }).focus();
      await page.keyboard.press('Space');
      await page.getByLabel('Rename').dispatchEvent('input');
      await page.keyboard.press('ArrowDown');
      await settle(page);
      const slot = await getBox(list.locator('.unica-list-slot'));
      const bounds = await getBox(list.locator('..'));
      assert.ok(slot.y >= bounds.y && slot.y + slot.height <= bounds.y + bounds.height + 1);
      assert.equal(
        await list.evaluate((el) => el.nextElementSibling.textContent),
        'after Updated 1, row 2 of 4',
      );
      // Resizing an already mounted sibling changes offsets without replacing a node.
      const target = list.locator('[data-unica-virtual-key="1"]');
      const height = target.locator(':scope > .unica-list-item-layout > div');
      for (const size of ['48px', '400px']) {
        await height.evaluate((el, next) => {
          el.style.height = next;
        }, size);
        await settle(page);
        await settle(page);
        const row = await getBox(target);
        const slot = await getBox(list.locator('.unica-list-slot'));
        assert.equal(slot.y, row.y + row.height);
        assert.ok(slot.y >= bounds.y && slot.y + slot.height <= bounds.y + bounds.height + 1);
      }
      // A paired resize can move the destination without resizing the viewport,
      // the list or either endpoint of the move.
      await page.keyboard.press('ArrowDown');
      await settle(page);
      const peer = list.locator('[data-unica-virtual-key="2"]');
      const originalTop = await peer.evaluate((row) => row.offsetTop);
      await list.evaluate((el) => {
        for (const [id, height] of [
          ['1', '48px'],
          ['3', '400px'],
        ]) {
          el.querySelector(
            '[data-unica-virtual-key="' + id + '"] > .unica-list-item-layout > div',
          ).style.height = height;
        }
      });
      await settle(page);
      await settle(page);
      assert.equal(await peer.count(), 1);
      assert.equal(await peer.evaluate((row) => row.offsetTop), originalTop - 352);
      const shifted = await getBox(peer);
      const projected = await getBox(list.locator('.unica-list-slot'));
      assert.equal(projected.y, shifted.y + shifted.height);
      assert.ok(
        projected.y >= bounds.y && projected.y + projected.height <= bounds.y + bounds.height + 1,
      );
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('ArrowUp');
      await settle(page);
      const grip = await getBox(list.locator('[data-unica-drag-source]'));
      const restored = await getBox(list.locator('..'));
      assert.ok(
        grip.y >= restored.y - 1 && grip.y + grip.height <= restored.y + restored.height + 1,
      );
      await page.keyboard.press('Escape');
    },
  'Windowed collections track live scroll geometry during hover and temporary expansion': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const tree = page.getByRole('tree', { name: 'Explorer' });
    const folder = item(page, 'Library');
    const button = item(page, 'Inbox').locator('.unica-navigation-label');
    const from = await getBox(button);
    const header = await getBox(folder);
    const box = await getBox(tree);
    await page.mouse.move(from.x + 8, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(header.x + 100, header.y + header.height / 2, { steps: 5 });
    await page.locator('[aria-label="Library"][aria-expanded="true"]').waitFor();
    await page.mouse.move(header.x + 100, box.y + box.height - 6);
    await page.waitForFunction(
      () => document.querySelector('[aria-label="Explorer"]').scrollTop > 80,
    );
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await settle(page);
    await item(page, 'Inbox').press('Control+Space');
    await folder.hover();
    await page.locator('[aria-label="Library"][aria-expanded="true"]').waitFor();
    await tree.evaluate((el) => {
      el.scrollTop = 70;
    });
    await settle(page);
    assert.equal(await folder.getAttribute('data-unica-drag-zone'), null);
    await page.keyboard.press('Escape');
  },
  'Windowed collections preserve focused details in oversized records and isolate nested tree drags':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const button = page.getByRole('button', { name: 'Bottom 0' });
      const viewport = page.getByRole('list', { name: 'Tall' }).locator('..');
      await viewport.evaluate((el) => {
        el.scrollTop = 240;
      });
      await settle(page);
      await button.evaluate((el) => el.focus({ preventScroll: true }));
      await settle(page);
      const box = await getBox(viewport);
      const detail = await getBox(button);
      assert.ok(detail.y >= box.y && detail.y + detail.height <= box.y + box.height + 1);
      const nested = item(page, 'Nested file');
      await nested.press('Control+Space');
      assert.equal(await nested.getAttribute('data-unica-drag-source'), '');
      assert.equal(await page.getByRole('button', { name: 'Root' }).count(), 0);
      await page.keyboard.press('Escape');
    },
  'Windowed collections use the parent of a file and the empty area below rows as drop targets':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      for (const name of ['Deep window', 'Deep hierarchy']) {
        const tree = page.getByRole('tree', { name });
        await tree.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        const source = tree.locator('[aria-label="Source"]');
        const leaf = tree.locator('[aria-label="Last document"]');
        const folder = tree.locator('[aria-label="E"]');
        const result = page.getByTestId(name === 'Deep window' ? 'window-target' : 'plain-target');
        await source.press('Control+Space');
        await leaf.hover();
        assert.equal(await folder.getAttribute('data-unica-drag-zone'), 'inside');
        await leaf.click();
        assert.equal(await result.textContent(), 'e');
        const icon = await getBox(folder.locator('.unica-tree-disclosure'));
        const box = await getBox(tree);
        await page.mouse.move(icon.x + 10, icon.y + 12);
        await page.mouse.down();
        await page.mouse.move(icon.x + 10, box.y + box.height - 12, { steps: 6 });
        await settle(page);
        assert.equal(await tree.getAttribute('data-unica-drag-zone'), 'inside');
        assert.equal(await page.getByRole('button', { name: 'Root' }).count(), 0);
        await page.mouse.up();
        assert.equal(await result.textContent(), '');
        assert.equal(await folder.getAttribute('aria-expanded'), 'true');
      }
    },
  'Windowed collections preserve the contact point when the tree scrolls before pickup': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    await item(page, 'Library').locator('.unica-tree-disclosure').click();
    const explorer = page.getByRole('tree', { name: 'Explorer' });
    const plain = page.getByTestId('plain');
    for (const [port, row] of [
      [explorer, item(page, 'Note 4')],
      [plain, item(page, 'File 2')],
    ]) {
      await port.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const box = await getBox(row);
      await page.mouse.move(box.x + 52, box.y + 10);
      await page.mouse.down();
      await port.evaluate((el) => {
        el.scrollTop += 64;
      });
      await settle(page);
      assert.equal((await getBox(row)).y, box.y - 64);
      await page.mouse.move(box.x + 60, box.y + 10);
      const copy = await getBox(page.locator('.unica-tree-preview'));
      assert.equal(copy.y, box.y);
      assert.equal(copy.x, box.x + 8);
      await page.keyboard.press('Escape');
      await page.mouse.up();
    }
  },
  'Windowed collections keep a stable folder preview and separate pointer and keyboard targets':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      await page.getByRole('tree', { name: 'Explorer' }).evaluate((el) => {
        el.style.width = '232px';
      });
      const source = item(page, 'Inbox');
      const target = item(page, 'Library');
      const folder = await getBox(source);
      const destination = await getBox(target);
      const x = folder.x + 68;
      const y = folder.y + 7;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 8, y);
      const preview = page.locator('.unica-drag-preview');
      const path = '.unica-navigation-icon path';
      assert.equal(
        await preview.locator(path).getAttribute('d'),
        await source.locator(path).getAttribute('d'),
      );
      assert.equal(await preview.locator('[id], [role=treeitem]').count(), 0);
      const before = await getBox(preview);
      assert.equal(before.width, folder.width);
      assert.equal(before.x, folder.x + 8);
      assert.equal(before.y, folder.y);
      await page.mouse.move(x + 8, destination.y + destination.height / 2);
      await settle(page);
      const after = await getBox(preview);
      assert.deepEqual(
        [after.x, after.width, after.height],
        [before.x, before.width, before.height],
      );
      assert.equal(await preview.textContent(), 'Inbox');
      await assertFocused(source);
      await pressKeys(page, 'Enter', 'Space');
      assert.equal(await source.getAttribute('aria-selected'), 'false');
      assert.equal(await target.getAttribute('data-unica-drag-zone'), 'inside');
      assert.equal(await target.evaluate((el) => getComputedStyle(el).outlineStyle), 'none');
      assert.notEqual(
        await target.evaluate((el) => getComputedStyle(el).backgroundColor),
        'rgba(0, 0, 0, 0)',
      );
      await page.keyboard.press('Escape');
      await page.mouse.up();
      assert.equal(await preview.count(), 0);
      await source.press('Control+Space');
      await page.keyboard.press('ArrowUp');
      assert.equal(await target.getAttribute('data-unica-drag-zone'), 'inside');
      assert.equal(await target.evaluate((el) => getComputedStyle(el).outlineStyle), 'solid');
      await page.keyboard.press('Escape');
    },
  'Windowed collections keep coarse grips large enough without changing the tree step': async ({
    page,
    origin,
    watchPage,
  }) => {
    const context = await page
      .context()
      .browser()
      .newContext({ hasTouch: true, viewport: { width: 360, height: 720 } });
    try {
      const touch = watchPage(await context.newPage());
      await touch.goto(
        origin + '/test/browser/index.html?fixture=windowed-collections&theme=soft-light',
      );
      assert.ok(await touch.evaluate(() => matchMedia('(pointer: coarse)').matches));
      const grip = touch.locator('[aria-label="Sets"] .unica-drag-handle').first();
      const box = await getBox(grip);
      assert.ok(box.width >= 44 && box.height >= 44);
      const source = item(touch, 'Inbox');
      await source.tap();
      assert.equal(await source.getAttribute('aria-selected'), 'true');
      const point = await getBox(source);
      assert.ok(point.height >= 44);
      const cdp = await context.newCDPSession(touch);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: point.x + 100, y: point.y + 16 }],
      });
      await touch.locator('.unica-tree-preview').waitFor();
      assert.equal(await touch.getByRole('button', { name: 'Root' }).count(), 0);
      assert.ok((await getBox(touch.locator('.unica-tree-preview'))).height >= 44);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      assert.deepEqual(await requests(touch), []);
      const inbox = await getBox(item(touch, 'Inbox'));
      const locked = await getBox(item(touch, 'Locked'));
      assert.equal(inbox.height, locked.height);
      assert.ok(locked.y >= inbox.y + inbox.height);
      // Hovering a blocked destination must preserve the lifted row.
      const x = inbox.x + inbox.width - 24;
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y: inbox.y + 16 }],
      });
      const preview = touch.locator('.unica-drag-preview');
      await preview.waitFor();
      const lifted = await getBox(preview);
      assert.equal(lifted.y, inbox.y);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: locked.y + locked.height / 2 }],
      });
      await settle(touch);
      assert.equal(await preview.textContent(), 'Inbox');
      assert.equal(await preview.getAttribute('data-unica-drag-blocked'), '');
      assert.equal(await preview.locator('.unica-navigation-icon').count(), 1);
      const bounds = await getBox(preview);
      assert.equal(bounds.width, lifted.width);
      assert.equal(bounds.height, lifted.height);
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 360);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      assert.deepEqual(await requests(touch), []);
    } finally {
      await context.close();
    }
  },
  'Windowed collections keep inherited type and action insets in the lifted record': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Outer', exact: true });
    const row = list.locator(':scope > li').nth(2);
    const grip = row.getByRole('button', { name: 'Move Note 2' });
    await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page);
    const geometry = (el) => {
      const title = el.querySelector('.unica-list-item-title').getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return [title.x - bounds.x, title.y - bounds.y, title.width, title.height];
    };
    const layout = row.locator(':scope > .unica-list-item-layout');
    const source = await layout.evaluate(geometry);
    const initial = await getBox(layout);
    const box = await getBox(grip);
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(x, box.y - 36, { steps: 4 });
    const preview = page.locator('.unica-list-preview');
    assert.deepEqual(await preview.evaluate(geometry), source);
    assert.ok(source[0] > 0);
    assert.deepEqual(await getBox(preview), { ...initial, y: initial.y - 44 });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await preview.count(), 0);
    assert.deepEqual(await getBox(layout), initial);
    assert.equal(await list.locator('.unica-list-slot').count(), 0);
    assert.equal(await list.locator('[popover]').count(), 0);
  },
  'Windowed collections isolate nested list keys and announce a return to the start': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Outer', exact: true });
    const button = list.getByRole('button', { name: 'Move Note 0' });
    await button.focus();
    await pressKeys(page, 'Space', 'ArrowDown', 'ArrowUp');
    assert.equal(
      await list.evaluate((el) => el.nextElementSibling.textContent),
      'Original position.',
    );
    await page.keyboard.press('Escape');
    await button.click();
    const row = list.locator(':scope > li').nth(1);
    const rect = await getBox(row);
    await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height - 3);
    assert.equal(await page.getByTestId('before').textContent(), '2');
  },
  'Windowed collections show click placement before confirmation and return on a plain tree':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      await item(page, 'Inbox').press('Control+Space');
      const folder = item(page, 'Library');
      await folder.hover();
      await page.locator('[aria-label="Library"][aria-expanded="true"]').waitFor();
      assert.equal(await folder.getAttribute('data-unica-drag-zone'), 'inside');
      await page.keyboard.press('Escape');
      const plain = page.getByTestId('plain');
      const source = item(page, 'File 0');
      await source.focus();
      await pressKeys(page, 'Control+Space', 'ArrowUp');
      assert.equal(
        await page.getByRole('tree', { name: 'Plain' }).getAttribute('data-unica-drag-zone'),
        'inside',
      );
      assert.equal(await plain.evaluate((el) => el.scrollTop), 0);
      await page.keyboard.press('Escape');
      for (const key of ['Escape', 'Enter']) {
        await pressKeys(page, 'Control+Space', ...Array(25).fill('ArrowDown'));
        assert.ok(await plain.evaluate((el) => el.scrollTop > 0));
        await page.keyboard.press(key);
        await assertFocused(source);
        assert.equal(await plain.evaluate((el) => el.scrollTop), 0);
      }
    },
  'Windowed collections reveal a selected row on opening a hidden tree': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const open = page.getByRole('button', { name: 'Show tree' });
    await open.click();
    const tree = page.getByRole('tree', { name: 'Hidden files' });
    await settle(page);
    const box = await getBox(tree);
    const selected = await getBox(tree.locator('[aria-selected="true"]'));
    assert.ok(selected.y >= box.y && selected.y + selected.height <= box.y + box.height + 1);
    await assertFocused(open);
  },
  'Windowed collections correct jumps after measurement and discard obsolete fixed sizes': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    await page.getByRole('button', { name: 'Jump' }).click();
    const viewport = page.getByTestId('viewport');
    const target = viewport.locator('[data-unica-virtual-key="500"]');
    await target.waitFor();
    await settle(page);
    const box = await getBox(viewport);
    const row = await getBox(target);
    assert.ok(row.y >= box.y && row.y + row.height <= box.y + box.height + 1);
    await page.getByRole('button', { name: 'Pinned' }).click();
    await settle(page);
    const pinned = await getBox(viewport.locator('[data-unica-virtual-key="800"]'));
    const windowBox = await getBox(viewport);
    assert.ok(Math.abs(pinned.y + pinned.height - windowBox.y - windowBox.height) <= 1);
    await page.getByRole('button', { name: 'Jump' }).click();
    await settle(page);
    await page.getByRole('button', { name: 'Grow neighbors' }).click();
    await page.getByRole('button', { name: 'Pinned' }).click();
    await settle(page);
    const again = await getBox(viewport.locator('[data-unica-virtual-key="800"]'));
    const now = await getBox(viewport);
    assert.ok(Math.abs(again.y + again.height - now.y - now.height) <= 1);
    const list = page.getByRole('list', { name: 'Results' });
    await page.getByRole('button', { name: 'Fixed' }).click();
    await settle(page);
    assert.equal((await getBox(list.getByRole('listitem').first())).height, 64);
    assert.equal((await getBox(list)).height, 640000);
  },
  'Windowed collections show an expanded branch boundary at the header': async ({
    page,
    origin,
  }) => {
    await composition(page, origin, 'tree-view');
    await item(page, 'Project brief').focus();
    await pressKeys(page, 'Control+Space', 'ArrowDown', 'ArrowDown', 'ArrowRight');
    const archive = page.locator('[data-unica-tree-key="research"]');
    assert.match(await archive.evaluate((el) => getComputedStyle(el, '::after').content), /After/);
    await page.keyboard.press('Escape');
  },
  'Windowed collections follow accepted tree moves beyond the starting viewport': async ({
    page,
    origin,
  }) => {
    await composition(page, origin, 'tree-view');
    await page.getByRole('button', { name: 'Latest interview', exact: true }).click();
    await page.keyboard.press('Tab');
    const selected = item(page, 'Interview 10000');
    await assertFocused(selected);
    await pressKeys(page, 'Control+Space', ...Array(24).fill('ArrowUp'), 'Enter');
    await settle(page);
    await assertFocused(selected);
    assert.equal(await selected.getAttribute('aria-posinset'), '9976');
    assert.ok(
      await page
        .getByText('Interview 10000 moved to Research archive, position 9976', { exact: true })
        .count(),
    );
    const tree = await getBox(page.getByRole('tree'));
    const rect = await getBox(selected);
    assert.ok(rect.y >= tree.y - 1 && rect.y + rect.height <= tree.y + tree.height + 1);
  },
  'Windowed collections keep placement independent of disclosure dividers and refresh permissions':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const list = page.getByRole('list', { name: 'Sets' });
      const button = list.getByRole('button', { name: 'Move Note 2' });
      await button.focus();
      await pressKeys(page, 'Space', 'ArrowUp');
      const slot = list.locator('.unica-list-slot');
      assert.equal(
        (await getBox(slot)).height,
        (await getBox(list.locator('li').nth(2).locator('.unica-record-frame-header'))).height,
      );
      await page.keyboard.press('Escape');
      const from = await getBox(button);
      const to = await getBox(list.getByRole('button', { name: 'Move Note 1' }));
      await page.mouse.move(from.x + 8, from.y + 8);
      await page.mouse.down();
      await page.mouse.move(to.x + 8, to.y + 2, { steps: 5 });
      await settle(page);
      const preview = page.locator('.unica-drag-preview');
      assert.equal(await preview.textContent(), 'Note 2');
      await page.getByRole('button', { name: 'Revoke' }).evaluate((el) => el.click());
      await settle(page);
      assert.equal(await preview.textContent(), 'Note 2');
      assert.equal(await preview.getAttribute('data-unica-drag-blocked'), '');
      assert.equal(await list.locator('[data-unica-drag-zone]').count(), 0);
      await page.mouse.up();
      assert.deepEqual(await requests(page), []);
    },
  'Windowed collections keep one full slot when scrolling a lifted row through the window': async ({
    page,
    origin,
  }) => {
    await composition(page, origin, 'list');
    const list = page.getByRole('list', { name: 'Reading queue' });
    const viewport = list.locator('..');
    const source = list.getByRole('listitem').first();
    const before = await getBox(source);
    const frame = await getBox(viewport);
    const x = before.x + 82;
    const y = frame.y + frame.height / 2;
    await page.mouse.move(x, before.y + 14);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 4 });
    const slot = list.locator('.unica-list-slot');
    await slot.waitFor();
    await viewport.evaluate((el) => {
      el.scrollTop = 3200;
    });
    await settle(page);
    await settle(page);
    const placed = await getBox(slot);
    assert.equal(placed.height, before.height);
    assert.ok(placed.y < frame.y + frame.height && placed.y + placed.height > frame.y);
    assert.equal(await list.locator('.unica-list-preview').count(), 1);
    assert.equal(await list.getByText('Getting started', { exact: true }).count(), 1);
    assert.ok((await list.getByRole('listitem').count()) < 50);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await slot.count(), 0);
    assert.equal(await list.locator('.unica-list-preview').count(), 0);
    await viewport.evaluate((el) => {
      el.scrollTop = 0;
    });
    await settle(page);
    assert.deepEqual(await getBox(source), before);
  },
  'Windowed collections place against logical neighbours across a sparse window': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Unbuffered' });
    const output = page.getByTestId('unbuffered-before');
    for (const [source, row, offset, expected] of [
      [0, 40, 8, '40'],
      [99, 42, 40, '43'],
    ]) {
      const grip = list.getByRole('button', { name: 'Move Note ' + source, exact: true });
      await grip.focus();
      await settle(page);
      await page.keyboard.press('Space');
      await list.evaluate((el) => {
        el.parentElement.scrollTop = 40 * 48;
      });
      await settle(page);
      const target = await getBox(list.locator('[data-unica-virtual-key="' + row + '"]'));
      await page.mouse.click(target.x + 15, target.y + offset);
      assert.equal(await output.textContent(), expected);
      assert.ok((await list.getByRole('listitem').count()) < 20);
    }
  },
  'Windowed collections ignore empty space in a fixed step when dragging': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Spaced' });
    await list.locator('..').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page);
    const row = list.locator('[data-unica-virtual-key="2"]');
    const content = row.locator('.unica-list-item-content');
    const box = await getBox(content);
    const x = box.x + 40;
    const y = box.y + 16;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 32);
    await settle(page);
    const marker = list.locator('.unica-list-slot');
    assert.equal((await getBox(marker)).y, box.y);
    assert.equal((await getBox(content)).y, box.y - 32);
    assert.equal((await getBox(marker)).height, box.height);
    await page.mouse.move(x, y - 96);
    await settle(page);
    assert.equal((await getBox(marker)).y, box.y - 96);
    await page.mouse.move(x, y);
    await settle(page);
    assert.equal((await getBox(marker)).y, box.y);
    await page.mouse.up();
    assert.equal(await page.getByTestId('spaced-before').textContent(), '');
    const grip = list.getByRole('button', { name: 'Move Note 0', exact: true });
    await grip.focus();
    await page.keyboard.press('Space');
    // Both halves of the visible record must work on a second click.
    await page.mouse.move(x, box.y + 8);
    await settle(page);
    assert.equal((await getBox(marker)).y, box.y - 96);
    await page.mouse.move(x, box.y + 32);
    await settle(page);
    assert.equal((await getBox(marker)).y, box.y);
    assert.equal((await getBox(marker)).height, box.height);
    await page.mouse.click(x, box.y + 32);
    assert.equal(await page.getByTestId('spaced-before').textContent(), '3');
    // A custom renderItem also has a surface independent of the fixed step.
    const custom = await getBox(list.getByRole('button', { name: 'Note 0', exact: true }));
    await row.getByRole('button', { name: 'Move Note 2' }).focus();
    await page.keyboard.press('Space');
    await page.mouse.click(custom.x + 12, custom.y + 32);
    assert.equal(await page.getByTestId('spaced-before').textContent(), '1');
  },
  'Windowed collections reveal an unmounted keyboard destination without overscan': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Unbuffered' });
    const grip = list.getByRole('button', { name: 'Move Note 99' });
    await grip.focus();
    await settle(page);
    await page.keyboard.press('Space');
    for (let i = 1; i <= 5; i++) {
      await page.keyboard.press('ArrowUp');
      await settle(page);
      const viewport = await getBox(list.locator('..'));
      const slot = await getBox(list.locator('.unica-list-slot'));
      assert.ok(slot.y >= viewport.y && slot.y + slot.height <= viewport.y + viewport.height);
      assert.equal(
        await list.locator('[data-unica-drag-zone=before]').getAttribute('aria-posinset'),
        String(100 - i),
      );
      await assertFocused(grip);
    }
    await page.keyboard.press('Enter');
    assert.equal(await page.getByTestId('unbuffered-before').textContent(), '94');
  },
  'Windowed collections keep the original list record active past the overscan buffer': async ({
    page,
    origin,
  }) => {
    await composition(page, origin, 'list');
    const list = page.getByRole('list', { name: 'Reading queue' });
    const button = list.getByRole('button', { name: 'Move Getting started', exact: true });
    await button.focus();
    await page.keyboard.press('Space');
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press('ArrowDown');
    }
    await settle(page);
    assert.ok((await list.evaluate((el) => el.parentElement.scrollTop)) > 300);
    await assertFocused(button);
    assert.equal(await list.locator('[data-unica-drag-zone="after"]').count(), 1);
    await page.keyboard.press('Enter');
    await settle(page);
    assert.equal(
      await button.evaluate((el) => el.closest('li').getAttribute('aria-posinset')),
      '25',
    );
    await assertFocused(button);
    const item = await getBox(button);
    const rect = await getBox(list.locator('..'));
    assert.ok(item.y >= rect.y - 1 && item.y + item.height <= rect.y + rect.height + 1);
  },
  'Windowed collections render the accepted branch and reveal a distant selection in the workbench':
    async ({ page, origin }) => {
      await composition(page, origin, 'tree-view');
      const brief = item(page, 'Project brief');
      await brief.focus();
      await pressKeys(page, 'Control+Space', 'ArrowDown', 'Enter');
      await settle(page);
      assert.equal(await brief.getAttribute('aria-level'), '2');
      await assertFocused(brief);
      const latest = page.getByRole('button', { name: 'Latest interview', exact: true });
      await latest.click();
      const selected = item(page, 'Interview 10000');
      await selected.waitFor();
      await assertFocused(page.getByRole('button', { name: 'Project brief', exact: true }));
      assert.equal(await selected.getAttribute('aria-selected'), 'true');
      assert.ok((await page.getByRole('treeitem').count()) < 32);
    },

  'Windowed collections compensate a measured change above the scroll anchor': async ({
    page,
    mount,
  }) => {
    await mount('windowed-collections');
    const list = page.getByRole('list', { name: 'Results' });
    await settle(page);
    await list.evaluate((el) => {
      el.parentElement.scrollTop = 232;
    });
    await settle(page);
    const anchor = list.locator('[aria-posinset="7"]');
    const before = await getBox(anchor);
    await page.getByRole('button', { name: 'Resize' }).evaluate((el) => el.click());
    await page.waitForFunction(
      () => document.querySelector('[data-unica-virtual-key="0"]').offsetHeight >= 136,
    );
    await settle(page);
    assert.ok(Math.abs((await getBox(anchor)).y - before.y) < 2);
    assert.ok((await list.evaluate((el) => el.parentElement.scrollTop)) > 300);
  },
  'Windowed collections pick up a tree row, expand temporarily and place at root without dragging':
    async ({ page, mount }) => {
      await mount('windowed-collections', {
        direction: 'rtl',
        textScale: 120,
        forcedColors: 'active',
        reducedMotion: 'reduce',
      });
      const folder = item(page, 'Library');
      const inbox = item(page, 'Inbox');
      await inbox.focus();
      await pressKeys(page, 'Control+Space', 'ArrowUp');
      await page.waitForFunction(
        () =>
          document.querySelector('[aria-label="Library"]').getAttribute('aria-expanded') === 'true',
      );
      await pressKeys(page, 'Escape');
      await assertFocused(inbox);
      assert.equal(await folder.getAttribute('aria-expanded'), 'false');
      await folder.focus();
      await pressKeys(page, 'ArrowLeft', 'ArrowLeft');
      const first = item(page, 'Note 0');
      await assertFocused(first);
      await first.press('Control+Space');
      await pressKeys(page, 'ArrowUp', 'ArrowUp');
      assert.equal(
        await page.getByRole('tree', { name: 'Explorer' }).getAttribute('data-unica-drag-zone'),
        'inside',
      );
      await page.keyboard.press('Enter');
      assert.deepEqual(await requests(page), [{ id: '0', parentId: null, beforeId: null }]);
    },
  'Windowed collections drag to a real sibling, reject cycles and keep authority with the application':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const folder = item(page, 'Library');
      await folder.focus();
      await pressKeys(page, 'ArrowRight', 'ArrowRight');
      const first = item(page, 'Note 0');
      const second = item(page, 'Note 1');
      const from = await getBox(first.locator('.unica-navigation-label'));
      const to = await getBox(second);
      await page.mouse.move(from.x + 8, from.y + 10);
      await page.mouse.down();
      await page.mouse.move(to.x + 90, to.y + to.height - 4, { steps: 5 });
      await settle(page);
      assert.equal(await second.locator('..').getAttribute('data-unica-drag-zone'), 'after');
      await page.mouse.up();
      assert.deepEqual(await requests(page), [{ id: '0', parentId: 'folder', beforeId: '2' }]);
      await folder.focus();
      await pressKeys(page, 'Control+Space', 'ArrowDown', 'Enter');
      assert.equal((await requests(page)).length, 1);
      assert.equal(await page.locator('.unica-drag-preview').count(), 0);
    },

  'Windowed collections reveal and navigate 10,000 logical tree rows independently of selection':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const reveal = page.getByRole('button', { name: 'Reveal' });
      const tree = page.getByRole('tree', { name: 'Explorer' });
      await reveal.click();
      const selected = item(page, 'Note 9999');
      await selected.waitFor();
      await assertFocused(reveal);
      assert.equal(await selected.getAttribute('aria-posinset'), '10000');
      assert.equal(await selected.getAttribute('aria-setsize'), '10000');
      assert.equal(await selected.getAttribute('aria-level'), '2');
      const bounds = await getBox(tree);
      const target = await getBox(selected);
      assert.ok(target.y >= bounds.y && target.y + target.height <= bounds.y + bounds.height + 1);
      assert.ok((await tree.getByRole('treeitem').count()) < 32);
      assert.equal(await tree.locator('[tabindex="0"]').count(), 1);
      await page.keyboard.press('Tab');
      await assertFocused(selected);
      await pressKeys(page, 'Home', 'ArrowLeft', 'ArrowRight');
      await settle(page);
      assert.equal(await tree.evaluate((el) => el.scrollTop), 0);
      await page.keyboard.press('ArrowRight');
      const first = await getBox(item(page, 'Note 0'));
      const second = await getBox(item(page, 'Note 1'));
      assert.ok(first.y + first.height <= second.y);
      await assertFocused(item(page, 'Note 0'));
      await pressKeys(page, 'End');
      await assertFocused(item(page, 'Locked'));
      await tree.evaluate((el) => {
        el.scrollTop = 0;
      });
      await settle(page);
      await page.keyboard.press('End');
      assert.ok(await tree.evaluate((el) => el.scrollTop > 100000));
      await page.keyboard.press('Home');
      await tree.evaluate((el) => {
        el.scrollTop = 100000;
      });
      await settle(page);
      await page.keyboard.press('Home');
      assert.equal(await tree.evaluate((el) => el.scrollTop), 0);
      await pressKeys(page, 'Home', 'z');
      await assertFocused(item(page, 'Zebra'));
      await tree.evaluate((el) => {
        el.scrollTop = 0;
      });
      await settle(page);
      await assertFocused(item(page, 'Zebra'));
      await pressKeys(page, 'ArrowLeft', 'ArrowLeft');
      await assertFocused(item(page, 'Library'));
      assert.equal(await item(page, 'Library').getAttribute('aria-expanded'), 'false');
    },
  'Windowed collections retain native Tab neighbors across static rows and a distant viewport':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const list = page.getByRole('list', { name: 'Results' });
      const row = (number) => list.getByRole('button', { name: 'Note ' + number, exact: true });
      await page.getByRole('button', { name: 'Resize' }).focus();
      await pressKeys(page, 'Tab', 'Tab');
      await assertFocused(row(3));
      const hasVisibleRow = await list.evaluate(async (el) => {
        const viewport = el.parentElement;
        await new Promise(requestAnimationFrame);
        viewport.scrollTop = 220000;
        await new Promise(requestAnimationFrame);
        const box = viewport.getBoundingClientRect();
        return Array.from(el.children).some((item) => {
          const rect = item.getBoundingClientRect();
          return rect.top < box.bottom && rect.bottom > box.top;
        });
      });
      assert.ok(hasVisibleRow, 'a scrollbar jump must paint rows in the next frame');
      await settle(page);
      assert.ok((await list.getByRole('listitem').count()) < 32);
      await pressKeys(page, 'Tab');
      await assertFocused(row(6));
      await pressKeys(page, 'Shift+Tab');
      await assertFocused(row(3));
      const after = page.getByRole('button', { name: 'After' });
      await after.focus();
      await pressKeys(page, 'Shift+Tab');
      await assertFocused(row(9999));
      await settle(page);
      const last = await getBox(row(9999));
      const box = await getBox(list.locator('..'));
      assert.ok(last.y >= box.y && last.y + last.height <= box.y + box.height + 1);
      await pressKeys(page, 'Tab');
      await assertFocused(after);
    },
  'Windowed collections keep a disclosure draft and focus through reorder and cancellation':
    async ({ page, mount }) => {
      await mount('windowed-collections');
      const list = page.getByRole('list', { name: 'Sets' });
      await list.getByRole('button', { name: 'Note 0', exact: true }).click();
      const draft = page.getByLabel('Draft 0');
      await draft.fill('Keep me');
      const grip = list.getByRole('button', { name: 'Move Note 0' });
      await grip.focus();
      await pressKeys(page, 'Space', 'ArrowDown', 'Enter');
      assert.deepEqual(await requests(page), [{ id: '0', beforeId: '2' }]);
      await assertFocused(grip);
      assert.equal(await draft.inputValue(), 'Keep me');
      await pressKeys(page, 'Enter', 'ArrowDown', 'Escape');
      assert.equal((await requests(page)).length, 1);
    },
};
