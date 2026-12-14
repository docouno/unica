import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

function nativeParts(locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const thumb = getComputedStyle(element, '::-webkit-scrollbar-thumb');
    return {
      blockGutter:
        element.offsetHeight -
        element.clientHeight -
        parseFloat(style.borderTopWidth) -
        parseFloat(style.borderBottomWidth),
      inlineGutter:
        element.offsetWidth -
        element.clientWidth -
        parseFloat(style.borderLeftWidth) -
        parseFloat(style.borderRightWidth),
      thumb: {
        border: thumb.borderLeftWidth,
        clip: thumb.backgroundClip,
        cursor: thumb.cursor,
        minimum: thumb.minHeight,
        radius: thumb.borderTopLeftRadius,
      },
    };
  });
}

async function scrollByKeyboard(page, locator, key) {
  await locator.focus();
  await assertFocused(locator);
  await page.keyboard.press(key);
  const element = await locator.elementHandle();
  await page.waitForFunction((node) => node.scrollTop > 0, element);
}

async function assertToastGeometry(page, gutter, overflow, forcedColors = false) {
  const list = page.locator('.unica-toast-list');
  const dimensions = await list.evaluate((node) => {
    const viewport = node.closest('.unica-toast-viewport');
    const card = node.querySelector('.unica-toast');
    const dock = viewport.querySelector('.unica-toast-dock');
    const toastRect = viewport.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const listRect = node.getBoundingClientRect();
    const dockRect = dock.getBoundingClientRect();
    const hostRect = viewport.parentElement.getBoundingClientRect();
    return {
      outer: listRect.width,
      client: node.clientWidth,
      reserved: node.offsetWidth - node.clientWidth,
      scrolls: node.scrollHeight > node.clientHeight,
      inlineOverflow: node.scrollWidth - node.clientWidth,
      inlineClip: listRect.left < hostRect.left - 0.5 || listRect.right > hostRect.right + 0.5,
      toastWidth: toastRect.width,
      cardWidth: cardRect.width,
      cardOffset: cardRect.left - toastRect.left,
      startOverhang:
        getComputedStyle(viewport).direction === 'rtl'
          ? listRect.right - toastRect.right
          : toastRect.left - listRect.left,
      dockGap: viewport.dataset.unicaToastPlacement.startsWith('top')
        ? listRect.top - dockRect.bottom
        : dockRect.top - listRect.bottom,
    };
  });
  assert.equal(dimensions.reserved, gutter);
  assert.equal(dimensions.scrolls, overflow);
  assert.equal(dimensions.inlineOverflow, 0);
  assert.equal(dimensions.inlineClip, false);
  assert.equal(dimensions.cardOffset, 0);
  assert.equal(dimensions.cardWidth, dimensions.toastWidth);
  assert.equal(dimensions.startOverhang, 12);
  assert.equal(dimensions.dockGap, 4);
  const endPadding = forcedColors ? Math.min(12, Math.max(0, 24 - gutter)) : 12;
  assert.equal(dimensions.client, Math.round(dimensions.toastWidth) + 12 + endPadding);
  assert.equal(dimensions.outer, dimensions.toastWidth + 12 + endPadding + gutter);
}

// Read the alpha that Chromium paints for its native thumb, including the CSS cascade.
async function waitForThumb(page, owner, visible) {
  await page.waitForFunction(
    ({ node, expected }) => {
      const color = getComputedStyle(node, '::-webkit-scrollbar-thumb').backgroundColor;
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return ctx.getImageData(0, 0, 1, 1).data[3] > 0 === expected;
    },
    { node: await owner.elementHandle(), expected: visible },
  );
}

async function checkAxisBands(page, owner, vertical, horizontal, viewport) {
  const { x, y, width, height } = viewport ?? (await owner.boundingBox());
  for (const [px, py, active] of [
    [x + width - 13, y + height / 2, vertical],
    [x + width / 2, y + height - 13, horizontal],
  ]) {
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.clock.runFor(1750);
    await waitForThumb(page, owner, false);
    await page.mouse.move(px, py);
    await page.clock.runFor(60);
    await waitForThumb(page, owner, active);
  }
}

// Exercise the real scrolling element under an auto-hide boundary, even with short fixtures.
async function checkChoices(page, owner, row, clearance) {
  await owner.waitFor();
  assert.equal(await owner.getAttribute('data-unica-scrollbar'), 'always');
  await owner.evaluate((node) => {
    node.parentElement.setAttribute('data-unica-scrollbars', 'auto-hide');
    node.style.maxBlockSize = '48px';
  });
  await waitForThumb(page, owner, true);
  assert.equal((await nativeParts(owner)).inlineGutter, 10);
  const gaps = await owner.evaluate((node, selector) => {
    const panel = node.parentElement;
    const frame = panel.getBoundingClientRect();
    const port = node.getBoundingClientRect();
    const item = node.querySelector(selector).getBoundingClientRect();
    const border = parseFloat(getComputedStyle(panel).borderInlineEndWidth);
    const gutter = node.offsetWidth - node.clientWidth;
    return getComputedStyle(node).direction === 'rtl'
      ? [port.left - frame.left - border, item.left - port.left - gutter]
      : [frame.right - port.right - border, port.right - item.right - gutter];
  }, row);
  for (const gap of gaps) {
    assert.ok(Math.abs(gap - clearance) < 1, `${row}: ${JSON.stringify(gaps)}`);
  }
}

export default {
  'Choice lists keep native overflow visible with equal clearances inside auto-hide scopes':
    async ({ page, mount }) => {
      for (const direction of ['ltr', 'rtl']) {
        await mount('overlay-material-consumers', { direction });
        await page.getByRole('button', { name: 'Workspace role', exact: true }).press('ArrowDown');
        await checkChoices(page, page.locator('.unica-select-list:visible'), '[role="option"]', 4);
        await page.keyboard.press('Escape');
        await page.getByRole('combobox', { name: 'Assigned role', exact: true }).press('ArrowDown');
        await checkChoices(
          page,
          page.locator('.unica-editable-picker-rail:visible'),
          '[role="option"]',
          4,
        );

        await mount('document-tabs', { direction });
        const strip = page.getByRole('navigation', { name: 'Addressed files' });
        await strip.getByRole('button', { name: 'All open documents' }).click();
        await checkChoices(page, strip.locator('.unica-document-tabs-choices'), 'li', 2);

        await mount('scrollbar-owners', { direction });
        await page.getByRole('button', { name: 'Documents' }).click();
        await checkChoices(
          page,
          page.locator('.unica-menu-scroll:visible'),
          '[role="menuitem"]',
          2,
        );

        await mount('command-palette', { direction });
        await page.getByTestId('trigger-s').press('Enter');
        await checkChoices(page, page.locator('.unica-command-list:visible'), '[role="option"]', 4);
      }
    },

  'Auto-hide honors nearest DOM scope, owner overrides, keyboard focus and live preferences':
    async ({ page, mount }) => {
      await mount('scrollbar-visibility');
      const logs = page.getByRole('region', { name: 'Logs', exact: true });
      const sibling = page.getByRole('region', { name: 'Sibling' });
      await waitForThumb(page, sibling, true);
      await waitForThumb(page, logs, false);
      for (const name of ['Visible owner', 'Visible subtree', 'Hidden owner', 'Nested logs']) {
        await waitForThumb(page, page.getByRole('region', { name }), name.startsWith('Visible'));
      }

      await logs.evaluate((node) => node.scrollBy(0, 20));
      await waitForThumb(page, logs, true);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForFunction(
        (node) => !node.style.getPropertyValue('--_scrollbar-activity'),
        await logs.elementHandle(),
      );
      await waitForThumb(page, logs, true);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await waitForThumb(page, logs, false);
      await logs.evaluate((node) => node.scrollBy(0, 20));
      await waitForThumb(page, logs, true);

      await sibling.focus();
      await page.keyboard.press('Tab');
      await assertFocused(logs);
      // A focused region keeps the same material throughout the idle hold and fade.
      const focusedColor = await logs.evaluate(
        (node) => getComputedStyle(node, '::-webkit-scrollbar-thumb').backgroundColor,
      );
      await page.waitForFunction(
        (node) => !node.style.getPropertyValue('--_scrollbar-activity'),
        await logs.elementHandle(),
      );
      assert.equal(
        await logs.evaluate(
          (node) => getComputedStyle(node, '::-webkit-scrollbar-thumb').backgroundColor,
        ),
        focusedColor,
      );
      await waitForThumb(page, logs, true);
      await page.keyboard.press('Tab');
      await waitForThumb(page, logs, false);
    },

  'Stopping at the gutter reveals the native thumb on the last pointer move': async ({
    page,
    mount,
  }) => {
    await mount('scrollbar-visibility');
    const logs = page.getByRole('region', { name: 'Logs', exact: true });
    const { x, y, width } = await logs.boundingBox();
    await waitForThumb(page, logs, false);
    const start = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({ time: start });
    await page.clock.pauseAt(new Date(start.getTime() + 1000));
    // Both trusted pointer moves arrive in the same sampling interval.
    await page.mouse.move(x + width - 25, y + 24);
    await page.mouse.move(x + width - 13, y + 24);
    await page.clock.runFor(60);
    await waitForThumb(page, logs, true);

    // Reversing the motion before the next sample leaves a resting thumb transparent.
    await page.clock.runFor(1750);
    await waitForThumb(page, logs, false);
    await page.mouse.move(x + width - 25, y + 24);
    await page.mouse.move(x + width - 13, y + 24);
    await page.mouse.move(x + width - 30, y + 24);
    await page.clock.runFor(60);
    await waitForThumb(page, logs, false);
  },

  'Native element tracks follow the physical gutters across CSS direction overrides': async ({
    page,
    mount,
  }) => {
    await mount('scrollbar-visibility');
    const logs = page.getByRole('region', { name: 'Logs', exact: true });
    await page.clock.install();
    for (const rtl of [true, false]) {
      const points = await logs.evaluate((el, rtl) => {
        el.parentElement.dir = rtl ? 'ltr' : 'rtl';
        Object.assign(el.style, {
          direction: rtl ? 'rtl' : 'ltr',
          width: '320px',
          height: '100px',
          marginLeft: '32px',
          borderStyle: 'solid',
          borderWidth: '9px 5px 13px 24px',
        });
        el.firstElementChild.style.width = '600px';
        const rect = el.getBoundingClientRect();
        const left = rect.left + 24;
        const right = rect.right - 5;
        const top = rect.top + 9;
        const bottom = rect.bottom - 13;
        const width = el.offsetWidth - el.clientWidth - 29;
        const height = el.offsetHeight - el.clientHeight - 22;
        return { left, right, top, bottom, width, height, leading: el.clientLeft - 24 };
      }, rtl);
      assert.equal(points.width, 10);
      assert.equal(points.height, 10);
      assert.equal(points.leading, rtl ? 10 : 0);
      const x = (points.left + points.right) / 2;
      const y = (points.top + points.bottom) / 2;
      const track = rtl ? points.left + 5 : points.right - 5;
      const opposite = rtl ? points.right - 5 : points.left + 5;
      for (const [targetX, targetY, otherX, otherY] of [
        [track, y, opposite, y],
        [x, points.bottom - 5, x, points.top + 5],
      ]) {
        await page.mouse.move(x, y);
        await page.clock.runFor(1750);
        await waitForThumb(page, logs, false);
        await page.mouse.move(otherX, otherY);
        await page.clock.runFor(60);
        await waitForThumb(page, logs, false);
        await page.mouse.move(targetX, targetY);
        await page.clock.runFor(60);
        await waitForThumb(page, logs, true);
      }
    }
  },

  'Element reveal bands follow each overflow axis and distinguish a reserved gutter from a track':
    async ({ page, mount }) => {
      await mount('scrollbar-visibility');
      const logs = page.getByRole('region', { name: 'Logs', exact: true });
      await page.clock.install();
      for (const [overflow, overflowing, vertical, horizontal] of [
        ['', true, true, false], // The menu scrollport uses hidden auto.
        ['auto hidden', true, false, true],
        ['auto', false, false, false],
        ['scroll', false, true, true],
      ]) {
        const parts = await logs.evaluate(
          (el, { overflow, overflowing }) => {
            el.classList.add('unica-menu-scroll');
            Object.assign(el.style, {
              overflow,
              width: '300px',
              height: '100px',
              scrollbarGutter: 'stable',
            });
            Object.assign(el.firstElementChild.style, {
              width: overflowing ? '600px' : '30px',
              height: overflowing ? '240px' : '24px',
            });
            return {
              overflow: getComputedStyle(el).overflow,
              gutter: el.offsetWidth - el.clientWidth,
            };
          },
          { overflow, overflowing },
        );
        assert.equal(parts.overflow, overflow || 'hidden auto');
        assert.equal(parts.gutter, 10);
        await checkAxisBands(page, logs, vertical, horizontal);
      }
    },

  'Viewport reveal respects root and propagated body overflow on each axis': async ({
    page,
    mount,
  }) => {
    await mount('scrollbar-visibility');
    const root = page.locator('html');
    await page.clock.install();
    for (const [rootOverflow, bodyOverflow, overflowing, vertical, horizontal] of [
      ['visible', 'hidden auto', true, true, false],
      ['visible', 'auto hidden', true, false, true],
      ['auto', 'hidden', true, true, true],
      ['clip', 'scroll', true, false, false],
      ['hidden auto', 'visible', 'wide', false, false],
      ['visible', 'hidden auto', 'wide', false, false],
      ['auto', 'visible', false, false, false],
      ['visible', 'scroll', false, true, true],
    ]) {
      const gutters = await root.evaluate(
        (el, { rootOverflow, bodyOverflow, overflowing }) => {
          el.classList.add('unica-scrollbar');
          el.dataset.unicaScrollbars = 'auto-hide';
          Object.assign(el.style, { overflow: rootOverflow, scrollbarGutter: 'stable both-edges' });
          Object.assign(document.body.style, {
            overflow: bodyOverflow,
            minWidth: overflowing ? '200vw' : '0',
            minHeight: overflowing === true ? '200vh' : '0',
          });
          return [innerWidth - el.clientWidth, innerHeight - el.clientHeight];
        },
        { rootOverflow, bodyOverflow, overflowing },
      );
      assert.deepEqual(gutters, [vertical ? 10 : 0, horizontal ? 10 : 0]);
      await checkAxisBands(page, root, vertical, horizontal, {
        x: 0,
        y: 0,
        ...page.viewportSize(),
      });
    }
    // A height-constrained body has scroll range even when its track belongs to the viewport.
    const body = page.locator('body');
    for (const [rootOverflow, contain, independent] of [
      ['visible', 'none', false],
      ['auto', 'none', true],
      ['visible', 'layout', true],
    ]) {
      const parts = await body.evaluate(
        (el, { rootOverflow, contain }) => {
          el.classList.add('unica-scrollbar');
          Object.assign(el.style, {
            width: '320px',
            height: '100px',
            overflow: 'auto',
            margin: 0,
            contain,
          });
          Object.assign(document.documentElement.style, {
            overflow: rootOverflow,
            scrollbarGutter: 'auto',
          });
          return {
            range: el.scrollHeight - el.clientHeight,
            gutter: el.offsetWidth - el.clientWidth,
          };
        },
        { rootOverflow, contain },
      );
      assert.ok(parts.range > 0);
      assert.equal(parts.gutter, independent ? 10 : 0);
      await checkAxisBands(page, body, independent, false);
    }
    await page.emulateMedia({ forcedColors: 'active' });
    await page.mouse.move(160, 50);
    await page.mouse.move(307, 50);
    await page.clock.runFor(60);
    assert.equal(
      await body.evaluate((el) => el.style.getPropertyValue('--_scrollbar-activity')),
      '',
    );
  },

  'Native viewport tracks reveal the document thumb on direct arrival in LTR and RTL': async ({
    page,
    mount,
  }) => {
    for (const direction of ['ltr', 'rtl']) {
      await mount('scrollbar-visibility', { direction });
      const root = page.locator('html');
      const [width, height, clientWidth, clientHeight] = await root.evaluate((el, dir) => {
        el.dir = dir;
        el.classList.add('unica-scrollbar');
        el.dataset.unicaScrollbars = 'auto-hide';
        document.body.style.minWidth = '200vw';
        document.body.style.minHeight = '200vh';
        return [innerWidth, innerHeight, el.clientWidth, el.clientHeight];
      }, direction);
      assert.equal(width - clientWidth, 10);
      assert.equal(height - clientHeight, 10);
      assert.equal(
        await page.evaluate(() => document.elementFromPoint(innerWidth - 5, innerHeight / 2)),
        null,
      );
      await page.clock.install();
      for (const [x, y, otherX, otherY] of [
        [width - 5, height / 2, 5, height / 2],
        [width / 2, height - 5, width / 2, 5],
      ]) {
        await page.mouse.move(width / 2, height / 2);
        await page.clock.runFor(1750);
        await waitForThumb(page, root, false);
        await page.mouse.move(otherX, otherY);
        await page.clock.runFor(60);
        await waitForThumb(page, root, false);
        await page.mouse.move(x, y);
        await page.clock.runFor(60);
        await waitForThumb(page, root, true);
      }
    }
  },

  'The document scroll owner reveals and fades its native thumb on page scroll': async ({
    page,
    mount,
  }) => {
    await mount('scrollbar-visibility');
    const owner = page.locator('html');
    await owner.evaluate((node) => {
      node.classList.add('unica-scrollbar');
      node.dataset.unicaScrollbars = 'auto-hide';
      document.body.style.minHeight = '200vh';
    });
    await waitForThumb(page, owner, false);
    await page.evaluate(() => window.scrollBy(0, 100));
    await waitForThumb(page, owner, true);
    await waitForThumb(page, owner, false);
  },

  'Migrated scroll owners retain independent density, axes and native interaction': async ({
    page,
    mount,
  }) => {
    for (const [theme, surface, direction, radius] of [
      ['frost-dark', 'overlay', 'rtl', '9999px'],
      ['pixel-light', 'base', 'ltr', '0px'],
    ]) {
      await mount('scrollbar-owners', { theme, surface, direction, reducedMotion: 'reduce' });
      const code = page.getByRole('region', { name: 'Query log' });
      const codeParts = await nativeParts(code);
      assert.equal(codeParts.inlineGutter, 10);
      assert.equal(codeParts.blockGutter, 10);
      assert.deepEqual(codeParts.thumb, {
        border: '3px',
        clip: 'padding-box',
        cursor: 'default',
        minimum: '24px',
        radius,
      });
      assert.equal(await code.evaluate((node) => getComputedStyle(node).direction), 'ltr');

      await page.getByRole('button', { name: 'Open reference' }).click();
      const panel = page.locator('[popover]:popover-open').getByRole('region', {
        name: 'Reference entries',
      });
      for (const scroller of [
        page.getByTestId('nested-compact'),
        page.getByRole('textbox', { name: 'Document list' }),
        panel,
      ]) {
        assert.equal((await nativeParts(scroller)).inlineGutter, 10);
      }
      const table = page.getByRole('region', { name: 'Document grid' });
      const tableParts = await nativeParts(table);
      assert.equal(tableParts.inlineGutter, 10);
      assert.equal(tableParts.blockGutter, 10);
      const fits = page.getByRole('region', { name: 'A single entry' });
      assert.equal((await nativeParts(fits)).inlineGutter, 0);
      assert.equal((await nativeParts(fits)).blockGutter, 0);

      const header = page.getByTestId('popover-header');
      const footer = page.getByTestId('popover-footer');
      await page.locator('[popover]:popover-open[data-side]').waitFor();
      const before = [await header.boundingBox(), await footer.boundingBox()];
      await scrollByKeyboard(page, panel, 'PageDown');
      assert.deepEqual([await header.boundingBox(), await footer.boundingBox()], before);
      await page.getByRole('button', { name: 'Close popover' }).click();
      await page.getByRole('button', { name: 'Documents' }).click();
      const menu = page.getByRole('menu', { name: 'Documents' });
      await menu.waitFor();
      assert.equal((await nativeParts(menu.locator('.unica-menu-scroll'))).inlineGutter, 10);
      await page.keyboard.press('End');
      await page.keyboard.press('Escape');
    }
    const code = page.getByRole('region', { name: 'Query log' });
    await code.scrollIntoViewIfNeeded();
    const rect = await code.boundingBox();
    assert.ok(rect);
    const track = rect.x + rect.width - 7;
    await page.mouse.move(track, rect.y + 12);
    await page.mouse.down();
    await page.mouse.move(track, rect.y + 54, { steps: 8 });
    await page.mouse.up();
    assert.ok(await code.evaluate((node) => node.scrollTop > 0), 'Native thumb dragged');
  },

  'Dialog transfers its compact scrollbar between the body and short-window panel': async ({
    page,
    mount,
  }) => {
    await mount('scrollbar-dialog', {
      theme: 'frost-light',
      direction: 'rtl',
      reducedMotion: 'reduce',
    });
    const panel = page.getByRole('dialog', { name: 'Document history' });
    const surface = panel.locator('.unica-dialog-surface');
    const body = panel.locator('.unica-dialog-body');
    const header = panel.locator('.unica-dialog-header');
    const footer = panel.locator('.unica-dialog-footer');
    assert.equal((await nativeParts(surface)).inlineGutter, 0);
    assert.equal((await nativeParts(body)).inlineGutter, 10);
    const before = [await header.boundingBox(), await footer.boundingBox()];
    await scrollByKeyboard(page, body, 'PageDown');
    assert.deepEqual([await header.boundingBox(), await footer.boundingBox()], before);

    await page.setViewportSize({ width: 360, height: 180 });
    await panel.locator('.unica-dialog-surface[data-unica-dialog-whole-scroll]').waitFor();
    assert.equal((await nativeParts(surface)).inlineGutter, 10);
    assert.equal((await nativeParts(body)).inlineGutter, 0);
    assert.equal(await panel.getAttribute('tabindex'), null);
    assert.equal(await surface.getAttribute('tabindex'), '0');
    assert.equal(await body.getAttribute('tabindex'), '-1');
    await scrollByKeyboard(page, surface, 'PageDown');
  },

  'Expanded Toast preserves card width, shadows and dock while scrolling': async ({
    page,
    mount,
  }) => {
    for (const [width, height, textScale] of [
      [1200, 720, 100],
      [360, 440, 120],
    ]) {
      await page.setViewportSize({ width, height });
      for (const direction of ['ltr', 'rtl']) {
        await mount('scrollbar-toast', { direction, textScale, reducedMotion: 'reduce' });
        await page.getByRole('button', { name: 'Expand 12 notifications' }).press('Enter');
        for (const placement of ['top-start', 'top-end', 'bottom-start', 'bottom-end']) {
          await page.getByLabel('Placement').selectOption(placement);
          await assertToastGeometry(page, 10, true);
        }
      }
    }
    const list = page.getByRole('group', { name: 'Notification list' });
    await list.focus();
    await assertFocused(list);
    await page.keyboard.press('Home');
    const element = await list.elementHandle();
    await page.waitForFunction((node) => node.scrollTop === 0, element);
    const last = list.getByRole('button', { name: 'Dismiss: Activity update 12' });
    await last.focus();
    await assertFocused(last);
    await page.keyboard.press('Enter');
    await last.waitFor({ state: 'detached' });

    await page.setViewportSize({ width: 1200, height: 720 });
    await page.getByLabel('Messages').selectOption('2');
    await page.getByRole('button', { name: 'Expand 2 notifications' }).press('Enter');
    await assertToastGeometry(page, 0, false);

    await page.getByRole('button', { name: 'Collapse 2 notifications' }).click();
    const stack = page.locator('.unica-toast-stack');
    assert.equal(await stack.evaluate((node) => getComputedStyle(node).overflowY), 'visible');
    assert.equal(await stack.evaluate((node) => node.classList.contains('unica-scrollbar')), false);
    await page.getByLabel('Messages').selectOption('1');
    assert.equal(await stack.evaluate((node) => getComputedStyle(node).overflowY), 'visible');
    assert.equal(await stack.evaluate((node) => node.classList.contains('unica-scrollbar')), false);

    // A short viewport that cannot fit the single toast enables overflow scrolling and the scrollbar.
    await page.setViewportSize({ width: 1200, height: 110 });
    await page.waitForFunction(() =>
      document.querySelector('.unica-toast-stack')?.hasAttribute('data-unica-toast-oversized'),
    );
    assert.equal(await stack.evaluate((node) => getComputedStyle(node).overflowY), 'auto');
    assert.equal(await stack.evaluate((node) => node.classList.contains('unica-scrollbar')), true);
  },

  'Toast accommodates the scrollbar geometry in forced colors and touch-primary contexts': async ({
    page,
    mount,
  }) => {
    await mount('styles', { forcedColors: 'active' });
    const nativeGutter = (await nativeParts(page.getByTestId('native'))).inlineGutter;
    await page.setViewportSize({ width: 360, height: 440 });
    await mount('scrollbar-toast', { direction: 'rtl', forcedColors: 'active', textScale: 120 });
    await page.getByRole('button', { name: 'Expand 12 notifications' }).press('Enter');
    await assertToastGeometry(page, nativeGutter, true, true);

    const touch = await page
      .context()
      .browser()
      .newContext({
        viewport: { width: 360, height: 440 },
        hasTouch: true,
        reducedMotion: 'reduce',
      });
    try {
      const touchPage = await touch.newPage();
      await touchPage.goto(page.url());
      await touchPage.locator('[data-browser-ready]').waitFor();
      assert.equal(await touchPage.evaluate(() => matchMedia('(pointer: coarse)').matches), true);
      await touchPage.getByRole('button', { name: 'Expand 12 notifications' }).press('Enter');
      const list = touchPage.locator('.unica-toast-list');
      assert.equal(
        await list.evaluate((element) => getComputedStyle(element).scrollbarWidth),
        'thin',
      );
      await assertToastGeometry(touchPage, (await nativeParts(list)).inlineGutter, true);
    } finally {
      await touch.close();
    }
  },

  'Expanded Toast settles gutter changes in the same scrollport without observer errors': async ({
    page,
    mount,
  }) => {
    await mount('styles', { forcedColors: 'active' });
    const systemGutter = (await nativeParts(page.getByTestId('native'))).inlineGutter;
    await page.setViewportSize({ width: 1200, height: 720 });
    await mount('scrollbar-toast', { reducedMotion: 'reduce' });
    await page.getByLabel('Messages').selectOption('2');
    await page.getByRole('button', { name: 'Expand 2 notifications' }).press('Enter');
    const list = await page.locator('.unica-toast-list').elementHandle();
    await page.evaluate(() => {
      window.toastWindowErrors = [];
      window.addEventListener('error', ({ message }) => window.toastWindowErrors.push(message));
    });
    const settle = async (gutter, overflow, forcedColors = false) => {
      await page.waitForFunction(
        ({ element, expectedGutter }) =>
          element.isConnected &&
          element.offsetWidth - element.clientWidth === expectedGutter &&
          getComputedStyle(element).getPropertyValue('--_toast-scrollbar-gutter') ===
            `${expectedGutter}px`,
        { element: list, expectedGutter: gutter },
      );
      await assertToastGeometry(page, gutter, overflow, forcedColors);
    };

    await settle(0, false);
    await page.setViewportSize({ width: 1200, height: 230 });
    await settle(10, true);
    await page.emulateMedia({ forcedColors: 'active' });
    await settle(systemGutter, true, true);
    const widerTrack = await page.addStyleTag({
      content: '.unica-toast-list::-webkit-scrollbar { width: 30px; }',
    });
    await settle(30, true, true);
    await widerTrack.evaluate((style) => style.remove());
    await settle(systemGutter, true, true);
    await page.emulateMedia({ forcedColors: 'none' });
    await settle(10, true);
    await page.setViewportSize({ width: 1200, height: 720 });
    await settle(0, false);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    assert.deepEqual(await page.evaluate(() => window.toastWindowErrors), []);
  },
};
