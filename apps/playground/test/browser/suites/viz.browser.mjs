import assert from 'node:assert/strict';
import { assertFocused, textContrast } from '../helpers.mjs';

const activate = (locator) => locator.evaluate((element) => element.click());

export default {
  'AllocationBar keeps localized limits and wrapping legends inside narrow panels': async ({
    page,
    mount,
  }) => {
    await mount('viz', { theme: 'pixel-light', textScale: 120 });
    const summary = page.getByRole('group', { name: 'Summary' });
    await summary.getByText('Token-Limit überschritten um 20.01').waitFor();
    for (const dir of ['ltr', 'rtl']) {
      const fits = await summary.evaluate((node, direction) => {
        node.dir = direction;
        node.style.inlineSize = '254px';
        const warning = node.querySelector('.unica-allocation-bar-over');
        const range = document.createRange();
        range.selectNodeContents(warning);
        const box = node.getBoundingClientRect();
        return (
          node.scrollWidth <= node.clientWidth &&
          [...range.getClientRects()].every((r) => r.left >= box.left && r.right <= box.right)
        );
      }, dir);
      assert.ok(fits, dir);
    }
  },
  'CalendarHeatmap keeps keyboard hints through scrolling and resets focus after data or availability changes':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 360, height: 320 });
      await mount('viz');
      const filter = page.locator('fieldset');
      const last = filter.getByRole('button', { name: /Text/ });
      const grid = page.getByRole('grid');
      const leap = grid.getByRole('button', { name: /February 29/ });
      const hint = page.locator('.unica-tooltip:popover-open');
      await last.focus();
      await page.keyboard.press('Tab');
      await assertFocused(leap);
      const hovered = grid.getByRole('button', { name: /February 16/ });
      await hovered.hover();
      await page.waitForFunction(() =>
        document.querySelector('.unica-tooltip:popover-open')?.textContent.includes('February 16'),
      );
      await page.keyboard.press('ArrowDown');
      await assertFocused(grid.getByRole('button', { name: /March 1,/ }));
      assert.match(await hint.textContent(), /March 1,/);
      const box = await hovered.boundingBox();
      await page.mouse.move(box.x + box.width / 2 + 1, box.y + box.height / 2);
      await page.waitForFunction(() =>
        document.querySelector('.unica-tooltip:popover-open')?.textContent.includes('February 16'),
      );
      await page.keyboard.press('End');
      await assertFocused(grid.getByRole('button', { name: /December 30/ }));
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert.match(await hint.textContent(), /December 30/);
      for (const action of ['Toggle data', 'Toggle disabled']) {
        const trigger = page.getByText(action);
        await page.keyboard.press('Escape');
        await hint.waitFor({ state: 'hidden' });
        await activate(trigger);
        await activate(trigger);
        assert.equal(await leap.getAttribute('tabindex'), '0');
        await last.focus();
        await page.keyboard.press('Shift+Tab');
        await activate(trigger);
        await activate(trigger);
        assert.equal(await filter.locator('[data-unica-allocation-bar-focus]').count(), 0);
        await last.focus();
        await page.keyboard.press('Tab');
        await assertFocused(leap);
        await page.keyboard.press('ArrowDown');
      }
      await activate(page.getByText('Toggle disabled'));
      await activate(filter.getByText('Images'));
      assert.equal(await page.locator('output').textContent(), '||');
      assert.equal(await leap.evaluate((node) => getComputedStyle(node).cursor), 'default');
    },
  'AllocationBar keeps fills distinct and selected details readable': async ({ page, mount }) => {
    await mount('viz', { theme: 'soft-light', reducedMotion: 'reduce' });
    await page.addStyleTag({ content: 'body { background: var(--bg-canvas); }' });
    const groups = page.locator('fieldset .unica-allocation-bar-choice');
    await groups.first().click();
    await groups.nth(1).hover();
    const figures = groups.locator('.unica-allocation-bar-value');
    for (const theme of ['soft-light', 'frost-light', 'pixel-light']) {
      await page.evaluate((id) => {
        document.documentElement.dataset.theme = id;
      }, theme);
      // The figures share the same ink, so their contrast ratios isolate the fills.
      const selected = await textContrast(figures.first());
      const hovered = await textContrast(figures.nth(1));
      const idle = await textContrast(figures.nth(2));
      assert.ok(idle / hovered > 1.1, `${theme} hover blends into the surface`);
      assert.ok(hovered / selected > 1.08, `${theme} selection blends into hover`);
    }
    await mount('viz', { theme: 'soft-dark', surface: 'overlay', reducedMotion: 'reduce' });
    await page.addStyleTag({ content: 'body { background: var(--bg-overlay); }' });
    await groups.first().click();
    assert.ok((await textContrast(groups.first().getByText('12 files'))) >= 4.5);
  },
  'AllocationBar keeps hover consistent and points only at selectable groups': async ({
    page,
    mount,
  }) => {
    await mount('viz');
    const filter = page.locator('fieldset');
    const summary = page.getByRole('group', { name: 'Summary' });
    const group = filter.getByRole('button', { name: /Audio/ });
    const first = filter.getByRole('button', { name: /Images/ });
    const cursor = (target) => target.evaluate((node) => getComputedStyle(node).cursor);
    const color = (target) => target.evaluate((node) => getComputedStyle(node).color);
    const background = (target) =>
      target.evaluate((node) => getComputedStyle(node).backgroundColor);
    const transition = (target) =>
      target.evaluate((node) => {
        const style = getComputedStyle(node);
        return [style.transitionProperty, style.transitionDuration, style.transitionTimingFunction];
      });
    const name = group.getByText('Audio');
    assert.deepEqual(await transition(group), ['background-color', '0.12s', 'ease']);
    assert.deepEqual(await transition(name), ['color', '0.12s', 'ease']);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal((await transition(name))[1], '0s');
    const idle = await background(group);
    const labelColor = await color(name);
    const detail = first.getByText('12 files');
    const detailColor = await color(detail);
    await group.hover();
    const hover = await background(group);
    assert.notEqual(hover, idle);
    assert.equal(await color(name), labelColor);
    assert.equal(await cursor(group), 'pointer');
    await first.hover();
    assert.equal(await color(detail), detailColor);
    await first.click();
    const selected = await background(first);
    assert.notEqual(selected, hover);
    await group.hover();
    assert.equal(await background(group), hover);
    assert.equal(await color(name), labelColor);
    assert.equal(await background(first), selected);
    assert.equal(await color(first.getByText('Images')), await color(first.getByText('20')));
    assert.equal(await color(detail), labelColor);
    const segment = filter.locator('.unica-allocation-bar-part').nth(1);
    await segment.hover();
    assert.equal(await cursor(segment), 'pointer');
    assert.equal(await background(group), hover);
    await segment.click();
    assert.equal(await background(group), selected);
    await segment.click();
    assert.equal(await background(group), hover);
    assert.equal(await color(name), labelColor);
    await first.hover();
    assert.equal(await background(first), selected);
    await first.click();
    assert.equal(await background(first), hover);
    assert.equal(await color(detail), detailColor);
    const passive = summary.getByRole('listitem').filter({ hasText: 'Audio' });
    const label = passive.getByText('Audio');
    await label.hover();
    assert.equal(await cursor(label), 'default');
    assert.equal(await cursor(summary.locator('.unica-allocation-bar-part').first()), 'default');
    assert.equal(await background(passive), hover);
    await filter.evaluate((node) => {
      node.disabled = true;
    });
    assert.equal(await cursor(group), 'default');
    assert.equal(await cursor(segment), 'default');
  },
  'AllocationBar crosses legend gaps without flashing or activating a divider': async ({
    page,
    mount,
  }) => {
    await mount('viz', { reducedMotion: 'reduce' });
    const legend = page.locator('fieldset .unica-allocation-bar-key');
    const linked = () => legend.locator('[data-unica-allocation-bar-linked]').allTextContents();
    const start = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({ time: start });
    await page.clock.pauseAt(new Date(start.getTime() + 1000));
    for (const dir of ['ltr', 'rtl']) {
      const [a, b] = await legend.evaluate((node, direction) => {
        node.dir = direction;
        return [...node.children].map((choice) => choice.getBoundingClientRect());
      }, dir);
      const y = a.top + a.height / 2;
      const middle = dir === 'ltr' ? (a.right + b.left) / 2 : (a.left + b.right) / 2;
      const step = dir === 'ltr' ? 1 : -1;
      await page.mouse.move(a.x + a.width / 2, y);
      for (const offset of [-4, 0, 4]) {
        await page.mouse.move(middle + step * offset, y);
        await page.clock.runFor(90);
        assert.match((await linked()).join(), /Images/);
      }
      await page.mouse.move(b.x + b.width / 2, y);
      await page.clock.runFor(200);
      assert.match((await linked()).join(), /Video/);
      await page.mouse.move(middle, y);
      await page.clock.runFor(200);
      assert.deepEqual(await linked(), []);
      await page.mouse.click(middle, y);
      assert.equal(await page.locator('output').textContent(), '||');
      await page.mouse.move(a.x + a.width / 2, y);
      await page.mouse.move(a.x, a.top - 2);
      assert.deepEqual(await linked(), []);
    }
  },
  'AllocationBar clears the preview when a row gap scrolls under a still pointer': async ({
    page,
    mount,
  }) => {
    await mount('viz', { reducedMotion: 'reduce' });
    const legend = page.locator('fieldset .unica-allocation-bar-key');
    const [first, , third] = await legend.evaluate((node) => {
      node.parentElement.style.inlineSize = '280px';
      node.style.maxBlockSize = '74px';
      node.style.overflow = 'auto';
      return [...node.children].map((item) => item.getBoundingClientRect());
    });
    const x = first.left + 12;
    const y = first.top + 24;
    await page.mouse.move(x, y);
    await legend.locator('[data-unica-allocation-bar-linked]').waitFor();
    await page.mouse.wheel(0, Math.round((first.bottom + third.top) / 2 - y));
    await page.waitForFunction(
      ([x, y]) => document.elementFromPoint(x, y)?.matches('.unica-allocation-bar-key'),
      [x, y],
    );
    await legend.locator('[data-unica-allocation-bar-linked]').waitFor({ state: 'detached' });
  },
  'AllocationBar restores pointer feedback after keyboard navigation inside the same group':
    async ({ page, mount }) => {
      await mount('viz', { reducedMotion: 'reduce' });
      const group = page.locator('fieldset .unica-allocation-bar-choice').first();
      const segment = page.locator('fieldset .unica-allocation-bar-part').first();
      for (const target of [group, segment]) {
        await target.click();
        await page.keyboard.press('Tab');
        const box = await target.boundingBox();
        await page.mouse.move(box.x + box.width / 2 + 1, box.y + box.height / 2);
        assert.equal(
          await group.evaluate((node) => node.hasAttribute('data-unica-allocation-bar-linked')),
          true,
        );
        await page.mouse.down();
        await page.mouse.up();
        assert.equal(await group.getAttribute('aria-pressed'), 'false');
        assert.notEqual(
          await group.evaluate((node) => getComputedStyle(node).backgroundColor),
          'rgba(0, 0, 0, 0)',
        );
      }
    },
  'AllocationBar keeps a quiet multi-selection, keyboard focus and real segment widths': async ({
    page,
    mount,
  }) => {
    await mount('viz', { theme: 'frost-light', surface: 'overlay', reducedMotion: 'reduce' });
    const choices = page.locator('fieldset .unica-allocation-bar-choice');
    const parts = page.locator('fieldset .unica-allocation-bar-part');
    const result = page.locator('output');
    const first = choices.first();
    const appearance = () =>
      first.evaluate((button) => {
        const style = getComputedStyle(button);
        const marker = button.querySelector('.unica-allocation-bar-swatch');
        return {
          bg: style.backgroundColor,
          outline: style.outlineStyle,
          border: style.borderWidth,
          shadow: style.boxShadow,
          decoration: style.textDecorationLine,
          after: getComputedStyle(button, '::after').content,
          marker: marker.outerHTML,
          text: button.textContent,
          transition: style.transitionDuration,
        };
      });
    await page.getByText('19.99 available', { exact: true }).waitFor();
    const before = await appearance();
    assert.equal(await parts.count(), 3);
    const widths = await parts.evaluateAll((elements) =>
      elements.map((node) => node.getBoundingClientRect().width),
    );
    const track = await page.locator('fieldset .unica-allocation-bar-scale').boundingBox();
    assert.ok(Math.abs(widths[0] - track.width * 0.2) < 0.1);
    assert.ok(Math.abs(widths[1] - track.width * 0.6) < 0.1);
    assert.ok(widths[2] > 0 && widths[2] < 1);
    await parts.first().click();
    await assertFocused(first);
    const after = await appearance();
    assert.notEqual(after.bg, before.bg);
    assert.deepEqual(after, { ...before, bg: after.bg });
    assert.equal(after.outline, 'none');
    assert.equal(after.shadow, 'none');
    assert.equal(after.after, 'none');
    assert.equal(after.transition, '0s');
    await page.keyboard.press('Tab');
    await assertFocused(choices.nth(1));
    await page.keyboard.press('Space');
    assert.equal(await result.textContent(), 'a,b||');
    assert.equal(await choices.nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(
      await choices.nth(1).evaluate((node) => getComputedStyle(node).outlineStyle),
      'solid',
    );
    await page.keyboard.press('Escape');
    assert.equal(await result.textContent(), '||');
    await page.keyboard.press('Escape');
    assert.equal(await result.textContent(), '|escaped|');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    await activate(page.getByText('Shorten'));
    await assertFocused(choices.first());
    assert.match(await choices.first().textContent(), /Video/);
    await page.locator('fieldset').evaluate((el) => {
      el.disabled = true;
    });
    await parts.first().click();
    assert.equal(await result.textContent(), 'a|escaped|');
    assert.deepEqual(await page.locator('form').evaluate((form) => [...new FormData(form)]), []);
  },
  'CalendarHeatmap keeps one grid entry and an accurate hint across reflow, RTL and a changed period':
    async ({ page, mount }) => {
      await mount('viz', { theme: 'pixel-light', direction: 'rtl', textScale: 120 });
      const grid = page.getByRole('grid', { name: 'Activity' });
      const day = (name) => grid.getByRole('button', { name });
      const hint = page.locator('.unica-tooltip:popover-open');
      const feb = day(/February 29/);
      await page.getByRole('button', { name: /Text/ }).focus();
      await page.keyboard.press('Tab');
      await assertFocused(feb);
      assert.equal(await grid.locator('button[tabindex="0"]').count(), 1);
      await hint.waitFor();
      assert.match(await hint.textContent(), /February 29, 2024.*5 changes/);
      await activate(page.getByText('Refresh'));
      assert.match(await hint.textContent(), /6 changes/);
      await page.keyboard.press('Escape');
      await hint.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('output').textContent(), '||');
      const original = await feb.elementHandle();
      await page.setViewportSize({ width: 360, height: 800 });
      await page.waitForFunction(
        () => document.querySelectorAll('.unica-calendar-heatmap-label').length > 4,
      );
      assert.equal(await original.evaluate((node) => document.activeElement === node), true);
      assert.equal(await grid.evaluate((node) => node.scrollWidth <= node.clientWidth), true);
      await page.keyboard.press('ArrowDown');
      await assertFocused(day(/March 1,/));
      await page.keyboard.press('ArrowLeft');
      await assertFocused(day(/March 8,/));
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      assert.equal(await day(/March 1,/).getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Space');
      assert.equal(await grid.locator('[aria-selected=true]').count(), 0);
      await page.keyboard.press('End');
      await page.keyboard.press('ArrowDown');
      await assertFocused(day(/December 30,/));
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowUp');
      await assertFocused(day(/January 1,/));
      await activate(page.getByText('Shorten'));
      await assertFocused(day(/January 2,/));
      await hint.waitFor();
      assert.match(await hint.textContent(), /January 2, 2024/);
      await page.keyboard.press('Tab');
      await assertFocused(page.getByText('Shorten'));
      await hint.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('output').textContent(), '||');
    },
  'CalendarHeatmap keeps the hovered day hint when focus leaves another day': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 768, height: 960 });
    await mount('viz');
    const first = page.getByRole('button', { name: /February 16/ });
    const next = page.getByRole('button', { name: /March 1,/ });
    const hint = page.locator('.unica-tooltip:popover-open');
    await first.click();
    await next.hover();
    assert.match(await hint.textContent(), /March 1,/);
    await next.click();
    assert.match(await hint.textContent(), /March 1,/);
    await page.keyboard.press('Tab');
    await assertFocused(page.getByText('Shorten'));
    await hint.waitFor({ state: 'hidden' });
    const box = await next.boundingBox();
    await page.mouse.move(box.x + box.width / 2 + 1, box.y + box.height / 2);
    assert.match(await hint.textContent(), /March 1,/);
    await page.mouse.down();
    await page.mouse.up();
    await page.keyboard.press('Tab');
    await hint.waitFor({ state: 'hidden' });
    await page.mouse.down();
    await page.mouse.up();
    assert.match(await hint.textContent(), /March 1,/);
  },
  'CalendarHeatmap keeps the day just below a hint clickable': async ({ page, mount }) => {
    await page.setViewportSize({ width: 768, height: 960 });
    await mount('viz', { reducedMotion: 'reduce' });
    const previous = page.getByRole('button', { name: /May 18,/ });
    await previous.focus();
    await page.keyboard.press('ArrowDown');
    await assertFocused(page.getByRole('button', { name: /May 19,/ }));
    const hint = page.locator('.unica-tooltip:popover-open[data-side="top"]');
    await hint.waitFor();
    const day = await previous.boundingBox();
    const popup = await hint.boundingBox();
    const y = day.y + day.height - 2;
    assert.ok(y > popup.y + popup.height);
    await page.mouse.click(day.x + day.width / 2, y);
    assert.equal(await previous.getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('.unica-tooltip:popover-open').textContent(), /May 18,/);
  },
  'CalendarHeatmap uses the available month width and keeps summary markup independent': async ({
    page,
    mount,
  }) => {
    for (const direction of ['ltr', 'rtl']) {
      await mount('viz-months', { direction, textScale: 120 });
      const summary = page.getByText('Activity summary');
      assert.ok((await summary.boundingBox()).width > 32);
      for (const [grid, count] of [
        ['Activity', 2],
        ['Four weeks', 2],
        ['Fifteen weeks', 4],
        ['Two weeks', 1],
        ['Five months', 5],
      ]) {
        const labels = page
          .getByRole('grid', { name: grid })
          .locator('.unica-calendar-heatmap-month');
        assert.equal(await labels.count(), count);
        assert.ok(
          await labels.evaluateAll((nodes) =>
            nodes.every(
              (node) =>
                node.scrollWidth <= node.clientWidth &&
                getComputedStyle(node).visibility === 'visible' &&
                node.getBoundingClientRect().bottom <=
                  node.parentElement.getBoundingClientRect().bottom + 1,
            ),
          ),
          `${grid} clips a month in ${direction}`,
        );
      }
      const placements = await page.getByRole('grid', { name: 'Crowded year' }).evaluate((grid) => {
        const row = grid.querySelector('.unica-calendar-heatmap-months').getBoundingClientRect();
        const days = [...grid.querySelectorAll('button')];
        return [...grid.querySelectorAll('.unica-calendar-heatmap-month')].flatMap((node) => {
          const box = node.getBoundingClientRect();
          if (getComputedStyle(node).visibility === 'hidden' || box.bottom > row.bottom + 1) {
            return [];
          }
          const month = Number(node.textContent.slice(-2));
          const first = days.find(
            (day) =>
              day.getAttribute('aria-label') === '2026-' + node.textContent.slice(-2) + '-01',
          );
          const week = first.getBoundingClientRect();
          const center = week.x + week.width / 2;
          return [{ month, coversFirstWeek: box.left <= center && center <= box.right }];
        });
      });
      assert.ok(placements.length >= 6);
      assert.deepEqual(
        placements.filter((item) => !item.coversFirstWeek),
        [],
      );
    }
  },
  'Meter and both visual filters retain readings in forced colors': async ({ page, mount }) => {
    await mount('viz', { forcedColors: 'active', reducedMotion: 'reduce' });
    const meter = page.getByRole('meter', { name: 'Bandwidth' });
    assert.equal(await meter.getAttribute('aria-valuenow'), '100');
    assert.match(await meter.getAttribute('aria-valuetext'), /120 GB of 100 GB Over limit/);
    const first = page.locator('.unica-allocation-bar-choice').first();
    const color = (node) => node.evaluate((el) => getComputedStyle(el).backgroundColor);
    const base = await color(first);
    await first.click();
    assert.notEqual(await color(first), base);
    const signatures = (selector) =>
      page.locator(selector).evaluateAll((elements) =>
        elements.map((el) => {
          const style = getComputedStyle(el);
          return [style.backgroundColor, style.borderStyle, style.borderWidth].join('/');
        }),
      );
    const swatches = await signatures('.unica-calendar-heatmap-ranges i');
    assert.equal(new Set(swatches).size, 5);
    const days = await signatures('.unica-calendar-heatmap-day');
    const levels = await page
      .locator('.unica-calendar-heatmap-day')
      .evaluateAll((nodes) => nodes.map((node) => Number(node.dataset.unicaCalendarHeatmapLevel)));
    assert.equal(new Set(levels).size, 5);
    assert.deepEqual(
      days,
      levels.map((index) => swatches[index]),
    );
    const day = page.getByRole('button', { name: /February 16/ });
    const outline = () => day.evaluate((node) => getComputedStyle(node).outlineColor);
    await day.hover();
    const hover = await outline();
    assert.equal(hover, await day.evaluate((node) => getComputedStyle(node).borderColor));
    await day.click();
    const selected = await outline();
    assert.notEqual(selected, hover);
    await page.mouse.move(0, 0);
    assert.equal(await outline(), selected);
    assert.equal(
      await page
        .locator('.unica-meter-track > span')
        .evaluate((el) => getComputedStyle(el).forcedColorAdjust),
      'none',
    );
  },
};
