import assert from 'node:assert/strict';
import { assertFocused, getBox } from '../helpers.mjs';

const queue = (page) => page.getByRole('group', { name: 'Queue' });
const target = (page, name) => page.getByRole('heading', { name });
const requests = async (page) => JSON.parse(await page.getByTestId('requests').textContent());

async function lift(page, name = 'Review') {
  const from = await getBox(page.getByRole('button', { name: 'Open record' }));
  const to = await getBox(target(page, new RegExp(name)));
  await page.mouse.move(from.x + 8, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(to.x + 32, to.y + 12, { steps: 6 });
}
export default {
  'Board keeps pointer feedback inert, rejects blocked drops and distinguishes exact insertion from a sorted move':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('board', { surface: 'overlay', theme: 'frost-dark' });
      const board = queue(page);
      const ghost = page.locator('[popover="manual"]:popover-open[aria-hidden="true"]');
      assert.equal(await board.evaluate((el) => el.tabIndex), -1);
      await lift(page);
      assert.equal(await ghost.count(), 1);
      assert.equal(await ghost.evaluate((el) => el.inert), true);
      assert.equal(await page.locator('#unique').count(), 1);
      assert.deepEqual(
        await page
          .locator('form')
          .evaluate((form) => [form.checkValidity(), [...new FormData(form)]]),
        [true, [['outside', 'only']]],
      );
      assert.equal(await board.locator('[data-unica-board-insert-before]').textContent(), 'Last');
      await page.mouse.up();
      assert.equal(await ghost.count(), 0);
      const moves = [{ cardId: 'a', columnId: 'three', beforeId: 'c' }];
      assert.deepEqual(await requests(page), moves);
      await lift(page, 'Done');
      assert.match(await ghost.textContent(), /Locked/);
      await page.mouse.up();
      await lift(page, 'Working');
      await page.mouse.up();
      await lift(page);
      await page.keyboard.press('Escape');
      await page.mouse.up();
      assert.deepEqual(await requests(page), moves);
      await lift(page, 'Ready');
      await page.mouse.up();
      moves.push({ cardId: 'a', columnId: 'one', beforeId: null });
      await page.getByRole('button', { name: 'Change order' }).click();
      await lift(page);
      await page.mouse.up();
      moves.push({ cardId: 'a', columnId: 'three' });
      assert.deepEqual(await requests(page), moves);
      assert.equal(await page.getByTestId('opened').textContent(), '0');
      await page.getByRole('button', { name: 'Open record' }).click();
      assert.equal(await page.getByTestId('opened').textContent(), '1');
    },
  'Board ignores capture transfer from the title and cancels stale or lost targets': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const board = queue(page);
    const moving = () => board.evaluate((el) => el.hasAttribute('data-unica-board-moving'));
    await page.getByRole('button', { name: 'Open record' }).evaluate((el) =>
      el.addEventListener('pointerdown', (event) => {
        el.setPointerCapture(event.pointerId);
        el.dataset.pointer = String(event.pointerId);
      }),
    );
    await lift(page);
    assert.equal(await moving(), true);
    await board.evaluate((el) =>
      el.releasePointerCapture(Number(el.querySelector('[data-pointer]').dataset.pointer)),
    );
    await page.mouse.move(600, 180);
    await page.mouse.up();
    assert.equal(await moving(), false);
    await lift(page);
    await page.locator('fieldset').evaluate((el) => {
      el.disabled = true;
    });
    await page.mouse.up();
    await page.locator('fieldset').evaluate((el) => {
      el.disabled = false;
    });
    await lift(page);
    await board
      .locator('[data-unica-board-card="c"]')
      .evaluate((el) => el.removeAttribute('data-unica-board-card'));
    await page.mouse.up();
    await lift(page);
    assert.equal(await moving(), false);
    await page.mouse.up();
    assert.deepEqual(await requests(page), []);
  },
  'Board scrolls freely from the first occupied group and removes the gap when all columns fit':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 360, height: 720 });
      await mount('board', {
        theme: 'pixel-light',
        direction: 'rtl',
        textScale: 120,
        forcedColors: 'active',
        reducedMotion: 'reduce',
      });
      const board = queue(page);
      await page.getByRole('button', { name: 'Change order' }).focus();
      await page.keyboard.press('Tab');
      await assertFocused(board);
      const initial = await board.evaluate((el) => el.scrollLeft);
      assert.ok(initial < -100);
      assert.equal(await board.evaluate((el) => getComputedStyle(el).paddingBlockEnd), '8px');
      await board.evaluate((el) => {
        el.scrollLeft = -48;
      });
      await page.waitForTimeout(250);
      assert.equal(await board.evaluate((el) => el.scrollLeft), -48);
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(
        (x) => document.querySelector('[aria-label="Queue"]').scrollLeft < x,
        -48,
      );
      await page.setViewportSize({ width: 1440, height: 720 });
      await page.waitForFunction(
        () => document.querySelector('[aria-label="Queue"]').tabIndex === -1,
      );
      assert.equal(await board.evaluate((el) => getComputedStyle(el).paddingBlockEnd), '0px');
    },
  'Board keeps a linked title clickable and drags its surrounding content with the local direction':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('board');
      const board = queue(page);
      await board.evaluate((el) => {
        el.dir = 'rtl';
      });
      const link = page.getByRole('link', { name: 'Second' });
      assert.equal(await link.evaluate((el) => getComputedStyle(el).cursor), 'pointer');
      await link.click();
      assert.equal(new URL(page.url()).hash, '#details');
      const from = await getBox(page.getByText('Context', { exact: true }));
      const to = await getBox(target(page, /Ready/));
      await page.mouse.move(from.x + 8, from.y + 5);
      await page.mouse.down();
      await page.mouse.move(to.x + 24, to.y + 10, { steps: 5 });
      const ghost = page.locator('[popover="manual"]:popover-open[aria-hidden="true"]');
      assert.equal(await ghost.evaluate((el) => getComputedStyle(el).direction), 'rtl');
      await page.mouse.up();
      assert.deepEqual(await requests(page), [{ cardId: 'b', columnId: 'one', beforeId: null }]);
    },
  'Board prevents a cancelled press or keyboard activation from opening a dragged card': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const title = page.getByRole('button', { name: 'Open record' });
    const from = await getBox(title);
    await page.mouse.move(from.x + 8, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(from.x + 18, from.y + 8);
    assert.equal(await queue(page).getAttribute('data-unica-board-moving'), '');
    await page.getByRole('button', { name: 'Change order' }).evaluate((el) => el.click());
    await page.mouse.up();
    assert.equal(await page.getByTestId('opened').textContent(), '0');
    await lift(page);
    await assertFocused(title);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    assert.equal(await page.getByTestId('opened').textContent(), '0');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.keyboard.press('Enter');
    assert.equal(await page.getByTestId('opened').textContent(), '1');
    assert.deepEqual(await requests(page), []);
  },
  'Board pans the document past an ancestor with no vertical scroll range': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 480 });
    await mount('board');
    await page.locator('form').evaluate((el) => {
      el.style.overflowX = 'auto';
    });
    await page.getByText('Last', { exact: true }).evaluate((el) => {
      el.closest('article').style.height = '1300px';
    });
    await lift(page);
    const to = await getBox(target(page, /Review/));
    await page.mouse.move(to.x + 32, 475);
    await page.waitForFunction(() => window.scrollY > 20, undefined, { timeout: 3000 });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.deepEqual(await requests(page), []);
  },
};
