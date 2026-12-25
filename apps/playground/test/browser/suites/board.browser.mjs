import assert from 'node:assert/strict';
import { assertBox, assertFocused, getBox } from '../helpers.mjs';

const queue = (page) => page.getByRole('group', { name: 'Queue' });
const target = (page, name) => page.getByRole('heading', { name });
const requests = async (page) => JSON.parse(await page.getByTestId('requests').textContent());

const frame = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

async function lift(page, name = 'Review') {
  const from = await getBox(page.getByRole('button', { name: 'Open record' }));
  const to = await getBox(target(page, new RegExp(name)));
  await page.mouse.move(from.x + 8, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(to.x + 32, to.y + 12, { steps: 6 });
  await frame(page);
}
async function touch(page) {
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  return (type, x, y, second = false) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        x === undefined
          ? []
          : second
            ? [
                { x, y, id: 0 },
                { x: x + 50, y, id: 1 },
              ]
            : [{ x, y, id: 0 }],
    });
}

async function acceptFirst(page) {
  await page.locator('[data-unica-board-card="a"]').evaluate((card) => {
    const target = card
      .closest('.unica-board-strip')
      .querySelector('[data-unica-board-column="one"] .unica-board-stack');
    target.replaceChildren(card.cloneNode(true));
    card.remove();
  });
}
export default {
  'Board keeps keyboard focus opaque and distinguishes identical column names': async ({
    page,
    mount,
  }) => {
    await mount('board', { theme: 'pixel-light' });
    await page.getByRole('button', { name: 'Change order' }).click();
    await queue(page).evaluate((el) => {
      for (const label of el.querySelectorAll('.unica-board-column-name')) {
        label.textContent = 'Review';
      }
    });
    const card = page.locator('[data-unica-board-card="c"]');
    await card.focus();
    await page.keyboard.press('Space');
    assert.equal(await card.evaluate((el) => getComputedStyle(el).opacity), '1');
    assert.equal(await card.evaluate((el) => getComputedStyle(el).borderTopStyle), 'dashed');
    for (const index of [2, 1]) {
      await page.keyboard.press('ArrowLeft');
      assert.equal(
        await queue(page).evaluate((el) => el.nextElementSibling.textContent),
        'Review, column ' + index + ' of 4',
      );
    }
    await page.keyboard.press('Escape');
  },
  'Board cancels a held touch on a second contact and pans at the narrow edge': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await mount('board');
    const send = await touch(page);
    const board = queue(page);
    const card = page.locator('[data-unica-board-card="a"]');
    const ghost = page.locator('.unica-board-preview');
    const box = await getBox(card);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await send('touchStart', x, y);
    await ghost.waitFor();
    await send('touchStart', x, y, true);
    await ghost.waitFor({ state: 'detached' });
    await send('touchEnd');
    const before = await board.evaluate((el) => el.scrollLeft);
    await send('touchStart', x, y);
    await ghost.waitFor();
    const port = await getBox(board);
    await send('touchMove', port.x + port.width - 9, y);
    await page.waitForFunction(
      (left) => document.querySelector('.unica-board-strip').scrollLeft > left + 40,
      before,
    );
    await send('touchCancel');
    assert.deepEqual(await requests(page), []);
    assert.equal(await page.getByTestId('opened').textContent(), '0');
  },
  'Board leaves an early vertical swipe with the surrounding page': async ({ page, mount }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await mount('board');
    const send = await touch(page);
    await page.evaluate(() => {
      document.body.style.height = '200vh';
    });
    const box = await getBox(page.locator('[data-unica-board-card="a"]'));
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await send('touchStart', x, y);
    for (const dy of [10, 25, 40, 60]) {
      await send('touchMove', x, y - dy);
    }
    await send('touchEnd');
    await page.waitForFunction(() => window.scrollY > 10);
    assert.deepEqual(await requests(page), []);
    assert.equal(await page.locator('.unica-board-preview').count(), 0);
  },
  'Board keeps a delayed focus request through repeated confirmation': async ({ page, mount }) => {
    await mount('board');
    const title = page.getByRole('button', { name: 'Open record' });
    await title.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await acceptFirst(page);
    await frame(page);
    await assertFocused(title);
  },
  'Board consumes repeated confirmation until the next independent Enter': async ({
    page,
    mount,
  }) => {
    await mount('board');
    await page.getByRole('button', { name: 'Open record' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await page.getByTestId('opened').textContent(), '0');
    await page.keyboard.press('Enter');
    assert.equal(await page.getByTestId('opened').textContent(), '1');
  },
  'Board cancels a passive pickup when a containing fieldset is disabled briefly': async ({
    page,
    mount,
  }) => {
    await mount('board');
    await page.locator('[data-unica-board-card="c"]').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    const slot = page.locator('.unica-board-keyboard-slot');
    await slot.waitFor();
    await page.locator('fieldset').evaluate((el) => {
      el.disabled = true;
    });
    await frame(page);
    assert.equal(await slot.count(), 0);
    await page.locator('fieldset').evaluate((el) => {
      el.disabled = false;
    });
    await page.keyboard.press('Enter');
    assert.deepEqual(await requests(page), []);
  },
  'Board reveals an accepted reorder past a tall sibling': async ({ page, origin }) => {
    await page.setViewportSize({ width: 1440, height: 440 });
    await page.goto(
      origin + '/?item=board&tab=states&block=placement&family=soft&scheme=light&vp=1280&raw=1',
      { waitUntil: 'domcontentloaded', timeout: 20000 },
    );
    await page.locator('html[data-wb-ready="1"]').waitFor({ state: 'attached', timeout: 20000 });
    await page.addStyleTag({ content: '[data-unica-board-card="UX-51"]{height:680px}' });
    const card = page.locator('[data-unica-board-card="UX-36"]');
    await card.focus();
    for (const key of ['Space', 'ArrowDown', 'Enter']) {
      await page.keyboard.press(key);
    }
    await frame(page);
    await assertFocused(card);
    assert.equal(
      await card.evaluate((el) => el.previousElementSibling?.dataset.unicaBoardCard),
      'UX-51',
    );
    const box = await getBox(card);
    assert.ok(box.y >= -1 && box.y + box.height <= 441);
  },
  'Board respects locked origins and reveals the gap and the restored source': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 360, height: 440 });
    await mount('board');
    const title = page.getByRole('button', { name: 'Open record' });
    await title.focus();
    await title.evaluate(
      (el) => (el.closest('.unica-board-column').dataset.unicaBoardDropDisabled = 'Locked'),
    );
    for (const key of ['Space', 'ArrowDown', 'Enter']) {
      await page.keyboard.press(key);
    }
    assert.deepEqual(await requests(page), []);
    for (const finish of ['Escape', 'Enter']) {
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowLeft');
      const gap = await getBox(page.locator('.unica-board-keyboard-slot'));
      assert.ok(gap.x >= 0 && gap.x + gap.width <= 360);
      await page.keyboard.press(finish);
      await frame(page);
      const restored = await getBox(title);
      assert.ok(restored.x >= 0 && restored.x + restored.width <= 360);
      await assertFocused(title);
    }
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'one', beforeId: null }]);
  },
  'Board supports a bottom-edge touch grab past the final short card': async ({ page, mount }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const send = await touch(page);
    for (const zoom of [1, 0.4]) {
      await page.addStyleTag({
        content:
          'form{zoom:' +
          zoom +
          '}[data-unica-board-card="a"]{height:160px}[data-unica-board-card="b"]{height:40px;overflow:hidden}',
      });
      await frame(page);
      const card = await getBox(page.locator('[data-unica-board-card="a"]'));
      const column = await getBox(page.locator('[data-unica-board-column="two"]'));
      await send('touchStart', card.x + 12, card.y + card.height - 2);
      await page.locator('.unica-board-preview').waitFor();
      await send('touchMove', card.x + 12, column.y + column.height - 2);
      await frame(page);
      await send('touchEnd');
    }
    assert.deepEqual(
      await requests(page),
      Array(2).fill({ cardId: 'a', columnId: 'two', beforeId: null }),
    );
  },
  'Board leaves keyboard focus outside when a delayed request is accepted after Tab': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const title = page.getByRole('button', { name: 'Open record' });
    await title.focus();
    for (const key of ['Space', 'ArrowLeft', 'Enter', 'Tab', 'Tab']) {
      await page.keyboard.press(key);
    }
    const outside = page.getByRole('link', { name: 'Second' });
    await assertFocused(outside);
    await acceptFirst(page);
    await frame(page);
    await assertFocused(outside);
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'one', beforeId: null }]);
  },
  'Board ignores a blocked touch target and submits a sorted move without an insertion key':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('board');
      await page.getByRole('button', { name: 'Change order' }).click();
      const send = await touch(page);
      const title = page.getByRole('button', { name: 'Open record' });
      for (const name of [/Done/, /Ready/]) {
        const from = await getBox(title);
        const to = await getBox(target(page, name));
        await send('touchStart', from.x + 8, from.y + 12);
        await page.locator('.unica-board-preview').waitFor();
        await send('touchMove', to.x + 24, to.y + 10);
        await frame(page);
        await send('touchEnd');
      }
      assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'one' }]);
    },

  'Board keeps a tap, consumes a stationary hold and places a held card with one touch': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const send = await touch(page);
    const title = page.getByRole('button', { name: 'Open record' });
    const preview = page.locator('.unica-board-preview');
    const start = async () => {
      const from = await getBox(title);
      await send('touchStart', from.x + 8, from.y + 10);
    };
    await start();
    await send('touchEnd');
    assert.equal(await page.getByTestId('opened').textContent(), '1');
    await start();
    await preview.waitFor();
    await send('touchEnd');
    assert.deepEqual(await requests(page), []);
    assert.equal(await page.getByTestId('opened').textContent(), '1');
    await start();
    await preview.waitFor();
    const to = await getBox(target(page, /Review/));
    await send('touchMove', to.x + 40, to.y + 8);
    await frame(page);
    await send('touchEnd');
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'three', beforeId: 'c' }]);
    await start();
    await preview.waitFor();
    await send('touchCancel');
    assert.equal(await preview.count(), 0);
    await start();
    await send('touchEnd');
    assert.equal(await page.getByTestId('opened').textContent(), '2');
    assert.equal((await requests(page)).length, 1);
  },
  'Board hands an immediate touch swipe to the scroll owner': async ({ page, mount }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await mount('board');
    const send = await touch(page);
    const board = queue(page);
    await board.evaluate((el) => {
      el.scrollLeft = el.querySelector('[data-unica-board-column="two"]').offsetLeft - 24;
      el.ownerDocument.body.style.height = '200vh';
    });
    const from = await getBox(page.locator('[data-unica-board-card="a"]'));
    const x = from.x + from.width / 2;
    const y = from.y + from.height / 2;
    const before = await board.evaluate((el) => el.scrollLeft);
    await send('touchStart', x, y);
    for (const delta of [15, 30, 50, 80]) {
      await send('touchMove', x - delta, y);
    }
    await send('touchEnd');
    await frame(page);
    assert.ok((await board.evaluate((el) => el.scrollLeft)) > before);
    assert.deepEqual(await requests(page), []);
    assert.equal(await page.locator('.unica-board-preview').count(), 0);
  },
  'Board uses Space to pick up, arrows to choose and Enter to request exactly one move': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const title = page.getByRole('button', { name: 'Open record' });
    await title.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await assertFocused(title);
    assert.deepEqual(await requests(page), []);
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'three', beforeId: null }]);
    assert.equal(await page.getByTestId('opened').textContent(), '0');
    await page.keyboard.press('Enter');
    assert.equal(await page.getByTestId('opened').textContent(), '1');
  },
  'Board cancels a rejected or externally dismissed preview': async ({ page, mount }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    await page.evaluate(() =>
      document.addEventListener(
        'beforetoggle',
        (event) => {
          if (event.target.matches('.unica-board-preview')) {
            event.preventDefault();
          }
        },
        { capture: true, once: true },
      ),
    );
    await lift(page);
    assert.equal(await page.locator('.unica-board-preview').count(), 0);
    await page.mouse.up();
    await page.evaluate(() =>
      document.addEventListener('beforetoggle', () => window.dispatchEvent(new Event('blur')), {
        capture: true,
        once: true,
      }),
    );
    await lift(page);
    await page.mouse.up();
    assert.equal(
      await page
        .locator(
          '.unica-board-preview,[data-unica-board-moving],[data-unica-board-dragging],[data-unica-board-slot]',
        )
        .count(),
      0,
    );
    await lift(page);
    await page.locator('.unica-board-preview').evaluate((el) => el.hidePopover());
    await page.mouse.up();
    assert.equal(await queue(page).getAttribute('data-unica-board-moving'), null);
    assert.deepEqual(await requests(page), []);
  },
  'Board inside a native popover respects closed state and accepts drops while open': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const strip = page.locator('.unica-board-strip');
    await strip.evaluate((el) => {
      el.popover = 'manual';
      el.style.width = '1060px';
    });
    assert.equal(await strip.isVisible(), false);
    await strip.evaluate((el) => el.showPopover());
    await lift(page);
    await page.mouse.up();
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'three', beforeId: 'c' }]);
    await strip.evaluate((el) => el.hidePopover());
    assert.equal(await strip.isVisible(), false);
  },
  'Board keeps the original grab point if the page scrolls before pickup': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    await page.locator('form').evaluate((el) => {
      el.style.paddingBottom = '1100px';
      const card = el.querySelector('[data-unica-board-card="a"]');
      card.style.inlineSize = '90%';
      card.style.marginInlineStart = '12px';
    });
    const a = await getBox(page.locator('[data-unica-board-card="a"]'));
    const b = await getBox(page.locator('[data-unica-board-card="b"]'));
    const x = a.x + a.width / 2;
    const y = a.y + a.height - 6;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.evaluate((height) => window.scrollBy(0, height), b.height / 2 + 12);
    await page.mouse.move(x + 8, y);
    await assertBox(
      page.locator('.unica-board-preview .unica-board-card'),
      { ...a, x: a.x + 8 },
      { tolerance: 1 },
    );
    await page.mouse.up();
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'two', beforeId: null }]);
  },
  'Board restores the same placement hint when its slot scrolls out of sight again': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 720, height: 440 });
    await mount('board');
    await page.locator('[data-unica-board-card="c"]').evaluate((card) => {
      card.style.height = '1300px';
    });
    await lift(page, 'Ready');
    const ready = await getBox(target(page, /Ready/));
    await page.mouse.move(ready.x + 42, 166);
    await frame(page);
    const slot = await getBox(page.locator('[data-unica-board-slot]'));
    const hint = page.locator('.unica-board-placement');
    const top = slot.y + slot.height - 4;
    for (const offset of [top, top - 40, top]) {
      await page.evaluate((y) => window.scrollTo(0, y), offset);
      await frame(page);
      assert.deepEqual(await hint.allTextContents(), offset === top ? ['↑ Ready1 / 1'] : []);
    }
    await page.mouse.up();
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'one', beforeId: null }]);
  },
  'Board opens and moves a record in a form with a field named parentElement': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    // Role queries also walk parentElement, so resolve both controls before renaming the field.
    const from = await getBox(page.getByRole('button', { name: 'Open record' }));
    const to = await getBox(target(page, /Ready/));
    await page.locator('input[name="outside"]').evaluate((input) => {
      input.name = 'parentElement';
    });
    await page.mouse.click(from.x + 8, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(to.x + 32, to.y + 12, { steps: 6 });
    await page.mouse.up();
    assert.equal(await page.getByTestId('opened').textContent(), '1');
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'one', beforeId: null }]);
  },
  'Board keeps a grown drop area and leaves the application in control of sizing': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const board = queue(page);
    const review = page.locator('[data-unica-board-column="three"]');
    await review.locator('article').evaluate((card) => {
      card.style.height = '280px';
    });
    await board.evaluate((strip) => {
      strip.style.minBlockSize = '240px';
    });
    await page.locator('[data-unica-board-card="a"]').evaluate((card) => {
      card.style.marginBlockStart = '24px';
    });
    const old = await getBox(review);
    const ready = await getBox(target(page, /Ready/));
    await lift(page);
    const y = old.y + old.height + 16;
    await page.mouse.move(old.x + 40, y);
    await frame(page);
    const grown = await getBox(review);
    const source = await getBox(page.locator('.unica-board-preview .unica-board-card'));
    assert.equal(grown.height - old.height, source.height + 24 + 6);
    await page.mouse.move(ready.x + 40, y);
    await frame(page);
    assert.equal((await getBox(review)).height, grown.height);
    assert.equal(
      await board.locator('[data-unica-board-drop-target]').getAttribute('data-unica-board-column'),
      'one',
    );
    await board.evaluate((strip) => {
      strip.style.minBlockSize = '420px';
    });
    await page.mouse.up();
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'one', beforeId: null }]);
    assert.equal(await board.evaluate((strip) => strip.style.minBlockSize), '420px');
  },
  'Board pans the surrounding panel when the gap makes it scrollable': async ({ page, mount }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    await page.locator('[data-unica-board-card="c"]').evaluate((card) => {
      card.style.height = '280px';
      const panel = card.closest('fieldset');
      panel.style.overflowY = 'auto';
      panel.style.height = panel.offsetHeight + 'px';
    });
    const panel = page.locator('fieldset');
    assert.equal(await panel.evaluate((el) => el.scrollHeight - el.clientHeight), 0);
    const review = await getBox(page.locator('[data-unica-board-column="three"]'));
    await lift(page);
    await page.mouse.move(review.x + 40, review.y + review.height - 3);
    await page.waitForFunction(() => document.querySelector('fieldset').scrollTop > 5, undefined, {
      timeout: 3000,
    });
    await page.mouse.up();
    assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'three', beforeId: null }]);
  },
  'Board keeps a column under the pointer above a horizontal scrollbar when vertical panning ends':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 720, height: 360 });
      await mount('board');
      const working = page.locator('[data-unica-board-column="two"]');
      await page.locator('[data-unica-board-card="c"]').evaluate((card) => {
        card.style.height = '680px';
        card.closest('form').style.paddingBottom = '700px';
      });
      const head = await getBox(target(page, /Working/));
      await lift(page, 'Working');
      await page.mouse.move(head.x + 70, 355);
      await page.waitForFunction(
        () =>
          document.querySelector('[data-unica-board-column="two"]').getBoundingClientRect()
            .bottom <= 359,
      );
      await frame(page);
      const bounds = await getBox(working);
      assert.ok(bounds.y + bounds.height > 355);
      await page.mouse.up();
      assert.deepEqual(await requests(page), [{ cardId: 'a', columnId: 'two', beforeId: null }]);
    },
  'Board preserves local styles and icons and rejects drops on a nested panel outside its bounds':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('board');
      await page.locator('[data-unica-board-column="two"]').evaluate((el) => {
        el.style.setProperty('--text-size-body-s', '24px');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        const use = document.createElementNS(svg.namespaceURI, 'use');
        use.setAttribute('href', '#icon');
        svg.append(use);
        el.querySelector('.unica-board-footer').append(svg);
      });
      await page.locator('[data-unica-board-card="c"]').evaluate((card) => {
        const panel = document.createElement('div');
        panel.popover = 'manual';
        panel.style.cssText = 'position:fixed;inset:auto 0 0 auto;margin:0;width:180px;height:80px';
        card.append(panel);
        panel.showPopover();
      });
      await lift(page);
      const ghost = page.locator('.unica-board-preview');
      assert.equal(
        await ghost
          .locator('.unica-board-card-title')
          .evaluate((el) => getComputedStyle(el).fontSize),
        '24px',
      );
      assert.equal(await ghost.locator('use').getAttribute('href'), '#icon');
      await page.mouse.move(1210, 680);
      await page.mouse.up();
      assert.deepEqual(await requests(page), []);
    },
  'Board respects cancellation by the surrounding application before pickup': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const board = queue(page);
    await board.evaluate((strip) =>
      document.addEventListener(
        'pointerdown',
        (e) => {
          e.preventDefault();
          strip.dataset.pointer = String(e.pointerId);
          strip.setPointerCapture(e.pointerId);
        },
        { once: true },
      ),
    );
    await lift(page);
    assert.equal(await page.locator('.unica-board-preview').count(), 0);
    assert.equal(
      await board.evaluate((strip) => strip.hasPointerCapture(Number(strip.dataset.pointer))),
      true,
    );
    await page.mouse.up();
    assert.deepEqual(await requests(page), []);
  },
  'Board cancels when pending capture is revoked in the pickup event': async ({ page, mount }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board');
    const from = await getBox(page.getByRole('button', { name: 'Open record' }));
    const to = await getBox(target(page, /Review/));
    await page.mouse.move(from.x + 8, from.y + 8);
    await page.mouse.down();
    await queue(page).evaluate((strip) =>
      document.addEventListener(
        'pointermove',
        (event) => {
          strip.releasePointerCapture(event.pointerId);
        },
        { once: true },
      ),
    );
    await page.mouse.move(to.x + 24, to.y + 10);
    await page.mouse.up();
    assert.equal(await page.locator('.unica-board-preview').count(), 0);
    assert.deepEqual(await requests(page), []);
  },
  'Board keeps the task preview intact and places it by the leading edge in either direction':
    async ({ page, origin }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(
        origin + '/?item=board&tab=states&block=placement&family=frost&scheme=dark&vp=1280&raw=1',
        { waitUntil: 'domcontentloaded', timeout: 20000 },
      );
      await page.locator('html[data-wb-ready="1"]').waitFor({ state: 'attached', timeout: 20000 });
      const column = page.locator('[data-unica-board-column="active"]');
      const task = column.locator('[data-unica-board-card="UX-51"]');
      const peer = column.locator('[data-unica-board-card="UX-36"]');
      const preview = page.locator('.unica-board-preview .unica-board-card');
      const order = () =>
        column
          .locator('[data-unica-board-card]')
          .evaluateAll((cards) => cards.map((card) => card.dataset.unicaBoardCard));
      const rows = ['.unica-board-context', '.unica-board-card-title', '.unica-badge'];
      assert.equal(await task.locator('[popover]').count(), 0);
      assert.equal(await column.locator('[role="menuitem"]').count(), 0);
      const positions = await Promise.all(rows.map((row) => getBox(task.locator(row))));
      const source = await getBox(task);
      const above = await getBox(peer);
      const x = source.x + 40;
      const bottom = source.y + source.height - 6;
      await page.mouse.move(x, bottom);
      await page.mouse.down();
      const rise = Math.round(source.y - above.y - above.height * 0.4);
      await page.mouse.move(x, bottom - rise);
      await assertBox(preview, { ...source, y: source.y - rise }, { tolerance: 1 });
      for (const [i, row] of rows.entries()) {
        const box = positions[i];
        await assertBox(preview.locator(row), { ...box, y: box.y - rise }, { tolerance: 1 });
      }
      assert.equal(await preview.locator('[popover]').count(), 0);
      assert.ok(bottom - rise > above.y + above.height / 2);
      assert.ok((await getBox(peer)).y > above.y + source.height);
      await page.mouse.up();
      assert.deepEqual(await order(), ['UX-51', 'UX-36']);

      const first = await getBox(task);
      const below = await getBox(peer);
      const top = first.y + 6;
      await page.mouse.move(x, top);
      await page.mouse.down();
      const fall = Math.round(below.y + below.height * 0.6 - first.y - first.height);
      await page.mouse.move(x, top + fall);
      assert.ok(top + fall < below.y + below.height / 2);
      assert.ok((await getBox(peer)).y < below.y - first.height);
      await page.mouse.up();
      assert.deepEqual(await order(), ['UX-36', 'UX-51']);

      await task.focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      const moved = page.locator(
        '[data-unica-board-column="done"] [data-unica-board-card="UX-51"]',
      );
      await moved.waitFor();
      await frame(page);
      await assertFocused(moved);
      assert.deepEqual(await order(), ['UX-36']);
    },
  'Board resists small reversals at the swap boundary and returns to the original slot without a move':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('board', { textScale: 120, direction: 'rtl' });
      const a = page.locator('[data-unica-board-card="a"]');
      const b = page.locator('[data-unica-board-card="b"]');
      const source = await getBox(b);
      const neighbour = await getBox(a);
      const x = source.x + 20;
      const y = source.y + source.height - 5;
      const crossing = y - source.y + neighbour.y + neighbour.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, crossing + 5);
      await frame(page);
      assert.equal(await a.getAttribute('data-unica-board-insert-before'), null);
      await page.mouse.move(x, crossing - 2);
      await frame(page);
      assert.equal(await a.getAttribute('data-unica-board-insert-before'), '');
      await page.mouse.move(x, crossing + 2);
      await frame(page);
      assert.equal(await a.getAttribute('data-unica-board-insert-before'), '');
      await page.mouse.move(x, y);
      await frame(page);
      assert.equal(await a.getAttribute('data-unica-board-insert-before'), null);
      await page.mouse.up();
      assert.deepEqual(await requests(page), []);
    },
  'Board keeps the grab point on a scaled card with a left-hand viewport scrollbar': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('board', { direction: 'rtl' });
    await page.locator('form').evaluate((form) => {
      form.style.zoom = '0.8';
      document.documentElement.dir = 'rtl';
      document.documentElement.style.overflowY = 'scroll';
    });
    const card = page.locator('[data-unica-board-card="b"]');
    const box = await getBox(card);
    const x = box.x + 30;
    const y = box.y + box.height - 5;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 33, y - 25);
    await assertBox(
      page.locator('.unica-board-preview .unica-board-card'),
      { ...box, x: box.x + 33, y: box.y - 25 },
      { tolerance: 1 },
    );
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.deepEqual(await requests(page), []);
  },
  'Board keeps pointer feedback inert, rejects blocked drops and distinguishes exact insertion from a sorted move':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('board', { surface: 'overlay', theme: 'frost-dark' });
      const board = queue(page);
      const ghost = page.locator('[popover="manual"]:popover-open[aria-hidden="true"]');
      assert.equal(await board.evaluate((el) => el.tabIndex), -1);
      const last = board.locator('[data-unica-board-card="c"]');
      assert.equal(await last.evaluate((el) => getComputedStyle(el).display), 'flex');
      assert.equal(await last.locator(':scope > :visible').count(), 1);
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
    await page.getByText('Open record', { exact: true }).evaluate((span) => span.click());
    assert.equal(await page.getByTestId('opened').textContent(), '0');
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
      assert.equal(
        await link.evaluate((el) => getComputedStyle(el).textDecorationLine),
        'underline',
      );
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
