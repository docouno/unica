import assert from 'node:assert/strict';
import { assertFocused, getBox, pressKeys, textContrast } from '../helpers.mjs';

const THEMES = [
  'soft-dark',
  'soft-light',
  'frost-dark',
  'frost-light',
  'pixel-dark',
  'pixel-light',
];

async function checkTriggerInsets(page, coarse = false) {
  for (const testId of [
    'trigger-s',
    'trigger-m',
    'trigger-l',
    'custom-trigger-s',
    'custom-trigger-m',
    'custom-trigger-l',
  ]) {
    const trigger = page.getByTestId(testId);
    const metrics = await trigger.evaluate((button) => {
      const shortcut = button.querySelector('.unica-command-trigger-shortcut');
      const keycap = (
        shortcut.querySelector('.unica-kbd-group') ?? shortcut.querySelector('kbd')
      ).getBoundingClientRect();
      const bounds = button.getBoundingClientRect();
      const style = getComputedStyle(button);
      const end =
        style.direction === 'rtl' ? keycap.left - bounds.left : bounds.right - keycap.right;
      return {
        top: keycap.top - bounds.top - parseFloat(style.borderBlockStartWidth),
        bottom: bounds.bottom - keycap.bottom - parseFloat(style.borderBlockEndWidth),
        end: end - parseFloat(style.borderInlineEndWidth),
        hidden: shortcut.getAttribute('aria-hidden'),
        height: bounds.height,
        width: bounds.width,
      };
    });
    assert.equal(metrics.hidden, 'true');
    if (coarse) {
      assert.ok(metrics.height >= 44 && metrics.width >= 44, JSON.stringify(metrics));
    }
    assert.ok(Math.abs(metrics.top - metrics.bottom) <= 1.5, JSON.stringify(metrics));
    assert.ok(Math.abs(metrics.end - metrics.top) <= 2, JSON.stringify(metrics));
  }
}

const themeCases = {};
for (const [index, theme] of THEMES.entries()) {
  themeCases[`CommandPalette distinguishes an active text-only option in ${theme}`] = async ({
    page,
    mount,
  }) => {
    await mount('command-palette', { theme, direction: 'rtl', reducedMotion: 'reduce' });
    await page.getByTestId('trigger-s').press('Enter');
    const input = page.getByRole('combobox');
    await input.press('ArrowDown');
    const active = page.getByRole('option', { name: /Workspace settings/ });
    assert.equal(
      await input.getAttribute('aria-activedescendant'),
      await active.getAttribute('id'),
    );
    assert.equal(await active.locator('.unica-command-item-icon').count(), 0);
    for (const part of ['title', 'description', 'meta']) {
      const ratio = await textContrast(active.locator(`.unica-command-item-${part}`));
      assert.ok(ratio >= 4.5, `${theme} ${part}: ${ratio.toFixed(2)}:1`);
    }

    const separators = active.locator('.unica-kbd-separator');
    assert.equal(await separators.count(), 2);
    for (const separator of await separators.all()) {
      const ratio = await textContrast(separator);
      assert.ok(ratio >= 4.5, `${theme} key separator: ${ratio.toFixed(2)}:1`);
    }

    const title = active.locator('.unica-command-item-title');
    const titleContrast = await textContrast(title);
    assert.ok(titleContrast >= 4.5, `${theme} active title: ${titleContrast.toFixed(2)}:1`);
    const appearance = () =>
      active.evaluate((row) => {
        const style = getComputedStyle(row);
        return {
          fill: style.backgroundColor,
          weight: Number(
            getComputedStyle(row.querySelector('.unica-command-item-title')).fontWeight,
          ),
          uniform: [style.borderTopColor, style.borderRightColor, style.borderBottomColor].every(
            (ink) => ink === style.borderLeftColor,
          ),
          leading: getComputedStyle(row, '::before').content,
        };
      });
    const highlighted = await appearance();
    await input.press('ArrowDown');
    const idle = await appearance();
    assert.ok(highlighted.uniform);
    assert.equal(highlighted.leading, 'none');
    assert.notEqual(highlighted.fill, idle.fill);
    assert.ok(highlighted.weight > idle.weight);

    const dividers = await page.locator('dialog.unica-command-palette:modal').evaluate((node) => {
      const header = getComputedStyle(node.querySelector('.unica-command-input-bar'));
      const footer = getComputedStyle(node.querySelector('.unica-command-footer'));
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.fillStyle = header.borderBlockEndColor;
      ctx.fillRect(0, 0, 1, 1);
      return {
        widths: [header.borderBlockEndWidth, footer.borderBlockStartWidth],
        match: header.borderBlockEndColor === footer.borderBlockStartColor,
        alpha: ctx.getImageData(0, 0, 1, 1).data[3] / 255,
      };
    });
    assert.deepEqual(dividers.widths, ['1px', '1px']);
    assert.ok(dividers.match && dividers.alpha > 0.1 && dividers.alpha < 0.2);
  };
  const direction = index % 2 ? 'rtl' : 'ltr';
  themeCases[`CommandTrigger aligns shortcut concentrically in ${theme} ${direction}`] = async ({
    page,
    mount,
  }) => {
    await mount('command-palette', { theme, direction, textScale: index % 3 === 2 ? 120 : 100 });
    await checkTriggerInsets(page);
  };
}

export default {
  ...themeCases,
  'CommandTrigger aligns shortcut concentrically on coarse pointers': async ({
    page,
    mount,
    watchPage,
  }) => {
    await mount('command-palette', { theme: 'pixel-light', direction: 'rtl', textScale: 120 });
    const touch = watchPage(await page.context().browser().newPage({ hasTouch: true }));
    try {
      await touch.goto(page.url());
      assert.ok(await touch.evaluate(() => matchMedia('(pointer: coarse)').matches));
      await checkTriggerInsets(touch, true);
    } finally {
      await touch.close();
    }
  },

  'CommandPalette clear action reflects the native query after external form reset': async ({
    page,
    mount,
  }) => {
    await mount('command-palette-reset');
    const input = page.getByRole('combobox');
    const clear = page.getByRole('button', { name: 'Clear search' });
    await clear.click();
    assert.equal(await input.inputValue(), '');
    await clear.waitFor({ state: 'hidden' });
    await input.evaluate((node) => node.form.reset());
    await clear.waitFor({ state: 'visible' });
    assert.equal(await input.inputValue(), 'Initial query');
    await clear.click();
    await assertFocused(input);
    assert.equal(await input.inputValue(), '');
  },

  'CommandPalette consumes repeated Enter with a native form owner': async ({ page, mount }) => {
    await mount('command-palette-reset');
    const input = page.getByRole('combobox');
    await input.evaluate((node) => {
      node.form.addEventListener('submit', (event) => {
        event.preventDefault();
        node.form.dataset.submitted = 'true';
      });
    });
    await input.focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await page.getByTestId('selections').textContent(), '1');
    assert.equal(await input.evaluate((node) => node.form.dataset.submitted), undefined);
  },

  'CommandPalette keeps a held selection key from reopening its launcher': async ({
    page,
    mount,
  }) => {
    await mount('command-palette');
    const trigger = page.getByTestId('trigger-s');
    const dialog = page.getByRole('dialog');
    await trigger.click();
    await assertFocused(page.getByRole('combobox'));
    await page.keyboard.down('Enter');
    await dialog.waitFor({ state: 'detached' });
    await assertFocused(trigger);
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await dialog.count(), 0);
    assert.equal(await page.getByTestId('last-select').textContent(), 'new-page');
    await trigger.press('Enter');
    await dialog.waitFor();
    await assertFocused(page.getByRole('combobox'));
  },

  'CommandPalette honors native hidden hosts and fragment reveal': async ({ page, mount }) => {
    await mount('command-palette');
    await page.keyboard.press('Tab');
    const trigger = page.getByTestId('trigger-s');
    await assertFocused(trigger); // The preceding hidden CommandTrigger is skipped.
    await trigger.click();
    const dialog = page.getByRole('dialog');
    const empty = dialog.locator('.unica-command-empty');
    assert.equal(await dialog.getByRole('option').count(), 4);
    assert.equal(await empty.evaluate((node) => getComputedStyle(node).display), 'none');
    for (const part of ['input-bar', 'list', 'group', 'item', 'footer', 'hint']) {
      const host = dialog.locator(`.unica-command-${part}`).first();
      const concealed = await host.evaluate((node) => {
        node.hidden = true;
        const display = getComputedStyle(node).display;
        node.hidden = false;
        return display;
      });
      assert.equal(concealed, 'none', part);
    }

    const hint = dialog.locator('.unica-command-hint').first();
    await hint.evaluate((node) => {
      node.id = 'command-key-help';
      node.setAttribute('hidden', 'until-found');
    });
    assert.equal(await hint.evaluate((node) => getComputedStyle(node).contentVisibility), 'hidden');
    await page.evaluate(() => {
      location.hash = 'command-key-help';
    });
    await page.waitForFunction(
      () => !document.getElementById('command-key-help').hasAttribute('hidden'),
    );
    assert.equal(
      await hint.evaluate((node) => getComputedStyle(node).contentVisibility),
      'visible',
    );
  },

  'CommandPalette emphasizes plain children when navigating without titles': async ({
    page,
    mount,
  }) => {
    await mount('command-palette-ranking', { theme: 'soft-light' });
    const input = page.getByRole('combobox');
    const active = page.locator('[role="option"][aria-selected="true"]');
    await active.waitFor();
    const weight = (name) =>
      page
        .getByRole('option', { name })
        .locator('.unica-command-item-body')
        .evaluate((body) => Number(getComputedStyle(body).fontWeight));
    assert.ok((await weight('Alpha')) > (await weight('Beta')));
    await input.press('ArrowDown');
    assert.equal(await active.textContent(), 'Beta');
    assert.ok((await weight('Beta')) > (await weight('Alpha')));
    await page.emulateMedia({ contrast: 'more' });
    assert.equal(await active.evaluate((node) => getComputedStyle(node).outlineStyle), 'solid');
  },

  'CommandPalette follows staged rankings until the user chooses a result': async ({
    page,
    mount,
  }) => {
    await mount('command-palette-ranking');
    const start = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({ time: start });
    await page.clock.pauseAt(new Date(start.getTime() + 1000));
    const input = page.getByRole('combobox');
    const options = page.getByRole('option');
    const active = page.locator('[role="option"][aria-selected="true"]');
    const selected = page.getByTestId('selection');

    async function startQuery(query) {
      await input.fill(query);
      assert.deepEqual(await options.allTextContents(), ['Beta', 'Gamma', 'Alpha']);
      assert.equal(await active.textContent(), 'Beta');
    }

    async function checkFinalSelection(expected) {
      await page.clock.runFor(350);
      assert.deepEqual(await options.allTextContents(), ['Gamma', 'Beta', 'Alpha']);
      const activeLabel = await active.textContent();
      assert.equal(
        await input.getAttribute('aria-activedescendant'),
        await active.getAttribute('id'),
      );
      await assertFocused(input);
      await input.press('Enter');
      assert.equal(await selected.textContent(), expected);
      assert.equal(activeLabel, expected);
    }

    await startQuery('first');
    await checkFinalSelection('Gamma');

    await startQuery('second');
    await input.press('ArrowUp');
    assert.equal(await active.textContent(), 'Alpha');
    await checkFinalSelection('Alpha');

    await startQuery('third');
    // Keep the pointer over the first row as the selected command moves to second place.
    const beta = await getBox(options.first());
    await page.mouse.move(beta.x + beta.width / 2, beta.y + beta.height / 2);
    await checkFinalSelection('Beta');

    await startQuery('fourth');
    await checkFinalSelection('Gamma');
  },

  'CommandPalette reveals the active result after query reset and availability changes': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 768, height: 360 });
    await mount('command-palette');
    await page.getByTestId('trigger-s').click();
    const dialog = page.getByRole('dialog');
    const input = dialog.getByRole('combobox');
    const list = dialog.getByRole('listbox');
    const active = list.locator('[aria-selected="true"]');
    const documentTop = await page.evaluate(() => window.scrollY);

    async function assertVisibleResult(title) {
      assert.equal(await active.locator('.unica-command-item-title').textContent(), title);
      assert.equal(
        await active.getAttribute('id'),
        await input.getAttribute('aria-activedescendant'),
      );
      const box = await active.evaluate((row) => {
        const owner = row.closest('[role="listbox"]');
        const top = owner.getBoundingClientRect().top + owner.clientTop;
        const bounds = row.getBoundingClientRect();
        return { top: bounds.top - top, bottom: bounds.bottom - top, height: owner.clientHeight };
      });
      assert.ok(box.top >= -1 && box.bottom <= box.height + 1, JSON.stringify(box));
      await assertFocused(input);
      assert.equal(await page.evaluate(() => window.scrollY), documentTop);
    }

    const first = 'Create a new workspace architecture specification document';
    await input.press('End');
    await assertVisibleResult('Q4 Release Notes');
    await input.fill('a');
    await assertVisibleResult(first);

    // Repeated query with the same result order and the same active id.
    await list.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });
    assert.ok(await list.evaluate((node) => node.scrollTop > 0));
    await input.fill('a ');
    await assertVisibleResult(first);

    // A scroll caused by a query must not transfer the highlight to a stationary pointer.
    await list.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });
    const tail = list.getByRole('option').last();
    await tail.hover();
    const box = await getBox(tail);
    await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2);
    await input.fill('a  ');
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await assertVisibleResult(first);

    await input.fill('');
    await input.press('End');
    await assertVisibleResult('Q4 Release Notes');
    await active.evaluate((row) => {
      row.inert = true;
    });
    await page.waitForFunction(() => {
      const current = document.querySelector('[aria-selected="true"]');
      return current && !current.inert;
    });
    await assertVisibleResult(first);
    await input.press('Enter');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await page.getByTestId('last-select').textContent(), 'new-page');
  },

  'CommandPalette keyboard navigation skips disabled rows, reports modifiers, and returns focus':
    async ({ page, mount }) => {
      await mount('command-palette', { theme: 'soft-dark' });
      const trigger = page.getByTestId('trigger-s');
      await trigger.click();

      const dialog = page.locator('dialog.unica-command-palette:modal');
      await dialog.waitFor();

      const input = dialog.getByRole('combobox');
      await assertFocused(input);
      assert.equal(await input.getAttribute('aria-expanded'), 'true');
      const controlsId = await input.getAttribute('aria-controls');
      assert.ok(controlsId, 'combobox should point aria-controls at mounted listbox');

      const options = dialog.getByRole('option');
      const firstId = await options.nth(0).getAttribute('id');
      const thirdId = await options.nth(2).getAttribute('id');
      const fourthId = await options.nth(3).getAttribute('id');

      // First enabled option is active on open.
      assert.equal(await input.getAttribute('aria-activedescendant'), firstId);
      assert.equal(await options.nth(1).getAttribute('aria-disabled'), 'true');

      // ArrowDown skips disabled second item and activates third item.
      await pressKeys(page, 'ArrowDown');
      assert.equal(await input.getAttribute('aria-activedescendant'), thirdId);

      // End jumps to last enabled item when query is empty; Home returns to first.
      await pressKeys(page, 'End');
      assert.equal(await input.getAttribute('aria-activedescendant'), fourthId);
      await pressKeys(page, 'Home');
      assert.equal(await input.getAttribute('aria-activedescendant'), firstId);

      // Filter and clear keeps focus in input and resets active item.
      await input.fill('release');
      await page.waitForFunction(
        () =>
          document.querySelectorAll('dialog.unica-command-palette [role="option"]').length === 1,
      );
      await dialog.getByRole('button', { name: 'Clear search' }).click();
      await assertFocused(input);
      assert.equal(await input.inputValue(), '');
      const restoredFirstId = await options.nth(0).getAttribute('id');
      assert.equal(await input.getAttribute('aria-activedescendant'), restoredFirstId);

      // Shift+Enter delivers exact modifier snapshot and returns focus to trigger.
      await pressKeys(page, 'ArrowDown', 'Shift+Enter');
      await dialog.waitFor({ state: 'detached' });
      assert.equal(await page.getByTestId('last-select').textContent(), 'settings:shift');
      await assertFocused(trigger);

      // Reopen and dismiss via Escape returns focus cleanly.
      await trigger.click();
      await dialog.waitFor();
      await assertFocused(input);
      await pressKeys(page, 'Escape');
      await dialog.waitFor({ state: 'detached' });
      await assertFocused(trigger);
    },

  'CommandPalette keeps top-aligned icons, non-overlapping meta, and AA contrast across themes and RTL':
    async ({ page, mount }) => {
      for (const config of [
        { theme: 'soft-dark', direction: 'ltr', textScale: '100' },
        { theme: 'frost-light', direction: 'ltr', textScale: '100' },
        { theme: 'pixel-dark', direction: 'rtl', textScale: '120' },
      ]) {
        await mount('command-palette', config);
        await page.getByTestId('trigger-s').click();
        const dialog = page.locator('dialog.unica-command-palette:modal');
        await dialog.waitFor();

        // Top placement: modal starts well above vertical midpoint.
        const dialogBox = await getBox(dialog);
        const viewport = page.viewportSize();
        assert.ok(
          dialogBox.y < viewport.height * 0.25,
          `${config.theme} palette should sit near top of viewport, got y=${dialogBox.y}`,
        );

        // First row: icon aligns near title top, title and right-aligned meta never collide.
        const firstOption = dialog.getByRole('option').first();
        const geometry = await firstOption.evaluate((row) => {
          const icon = row.querySelector('.unica-command-item-icon').getBoundingClientRect();
          const title = row.querySelector('.unica-command-item-title').getBoundingClientRect();
          const meta = row.querySelector('.unica-command-item-meta').getBoundingClientRect();
          return {
            iconTopDelta: Math.abs(icon.top - title.top),
            overlapX: Math.min(title.right, meta.right) - Math.max(title.left, meta.left),
          };
        });
        assert.ok(
          geometry.iconTopDelta <= 6,
          `${config.theme} icon should align with title top, delta=${geometry.iconTopDelta}`,
        );
        assert.ok(
          geometry.overlapX <= 0.5,
          `${config.theme} title and meta must not overlap, overlap=${geometry.overlapX}`,
        );

        // Active row title maintains WCAG AA contrast (>= 4.5).
        const titleContrast = await textContrast(firstOption.locator('.unica-command-item-title'));
        assert.ok(
          titleContrast >= 4.5,
          `${config.theme} active title contrast ${titleContrast.toFixed(2)} < 4.5`,
        );

        // Group heading is wired via aria-labelledby.
        const group = dialog.getByRole('group').first();
        const labelledBy = await group.getAttribute('aria-labelledby');
        assert.ok(labelledBy, `${config.theme} group should declare aria-labelledby`);
      }
    },

  'CommandPalette reserves metadata and badges beside long results on narrow screens': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const direction of ['ltr', 'rtl']) {
      await mount('command-palette', { theme: 'frost-dark', direction, textScale: 120 });
      await page.getByTestId('trigger-s').click();
      const dialog = page.locator('dialog.unica-command-palette:modal');
      await dialog.waitFor();
      await assertFocused(page.getByRole('combobox'));
      const rules = await dialog.evaluate((node) => [
        getComputedStyle(node.querySelector('.unica-command-input-bar')).borderBlockEndColor,
        getComputedStyle(node.querySelector('.unica-command-footer')).borderBlockStartColor,
      ]);
      assert.equal(rules[0], rules[1]);
      for (const name of [/Create a new workspace/, /Q4 Release Notes/, /Archive workspace/]) {
        const option = dialog.getByRole('option', { name });
        const layout = await option.evaluate((row) => {
          const part = (slot) => row.querySelector('.unica-command-item-' + slot);
          const body = part('body').getBoundingClientRect();
          const aside = part('aside').getBoundingClientRect();
          const trailing = part('trailing').getBoundingClientRect();
          const meta = part('meta').getBoundingClientRect();
          const box = row.getBoundingClientRect();
          const gap = (a, b) => Math.max(a.left, b.left) - Math.min(a.right, b.right);
          return {
            separated: gap(body, aside) >= 8 || aside.top - body.bottom >= 3,
            keys: [...part('trailing').querySelectorAll('kbd')].map((key) => {
              const cap = key.getBoundingClientRect();
              return cap.left >= box.left && cap.right <= box.right && cap.bottom <= box.bottom;
            }),
            innerGap: gap(meta, trailing),
            metaWidth: meta.width,
            inside: trailing.left > box.left && trailing.right < box.right,
            intact: part('trailing').scrollWidth <= part('trailing').clientWidth,
            clipped: part('description').scrollWidth > part('description').clientWidth,
          };
        });
        assert.ok(
          layout.separated && layout.innerGap >= 4 && layout.metaWidth >= 24,
          JSON.stringify(layout),
        );
        assert.ok(layout.inside && layout.intact, JSON.stringify(layout));
        if (name.test('Archive workspace')) {
          assert.deepEqual(layout.keys, [true, true, true]);
        } else {
          assert.ok(layout.clipped, JSON.stringify(layout));
        }
      }
    }
  },

  'CommandPalette honors forced-colors and reduced-motion': async ({ page, mount }) => {
    await mount('command-palette', {
      theme: 'soft-dark',
      forcedColors: 'active',
      reducedMotion: 'reduce',
    });
    await page.getByTestId('trigger-s').click();
    const dialog = page.locator('dialog.unica-command-palette:modal');
    await dialog.waitFor();
    const active = dialog.locator('[data-unica-command-active]');
    const style = await active.evaluate((row) => {
      const css = getComputedStyle(row);
      return {
        duration: css.transitionDuration,
        visibleEdge: css.borderInlineStartColor !== css.backgroundColor,
        adjustment: css.forcedColorAdjust,
      };
    });
    assert.deepEqual(style, { duration: '0s', visibleEdge: true, adjustment: 'none' });

    // A Canvas backplate can cover the system highlight even when computed colors differ.
    await page.getByRole('combobox').press('ArrowDown');
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme, forcedColors: 'active', reducedMotion: 'reduce' });
      for (const part of [
        '.unica-command-item-title',
        '.unica-command-item-meta',
        '.unica-kbd-separator',
      ]) {
        const label = active.locator(part).first();
        const pixels = await label.screenshot();
        const visible = await label.evaluate(async (_, png) => {
          const image = await createImageBitmap(
            await (await fetch(`data:image/png;base64,${png}`)).blob(),
          );
          const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
          context.drawImage(image, 0, 0);
          const { data } = context.getImageData(0, 0, image.width, image.height);
          // A solid backplate has just two edges. Look for glyphs within a scanline.
          const rgba = new Uint32Array(data.buffer);
          for (let y = 0; y < image.height; y++) {
            let edges = 0;
            for (let x = 1; x < image.width; x++) {
              const i = y * image.width + x;
              if (rgba[i] !== rgba[i - 1]) {
                edges++;
              }
            }
            if (edges > 4) {
              return true;
            }
          }
          return false;
        }, pixels.toString('base64'));
        assert.ok(visible, `${colorScheme} ${part} must paint visible text`);
      }
    }
  },
};
