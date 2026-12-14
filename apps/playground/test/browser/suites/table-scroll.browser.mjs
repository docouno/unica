import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const port = (page) => page.locator('#records');
const settle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
const offsets = (node) => node.evaluate((el) => [el.scrollLeft, el.scrollTop]);
const style = (node, values) =>
  node.evaluate((el, props) => {
    Object.assign(el.style, props);
  }, values);

async function checkRegion(page, expected) {
  await settle(page);
  const node = port(page);
  assert.deepEqual(
    await node.evaluate((el) => ({
      x: el.scrollWidth > el.clientWidth,
      y: el.scrollHeight > el.clientHeight,
      role: el.getAttribute('role'),
      tab: el.getAttribute('tabindex'),
      label: el.getAttribute('aria-label'),
      labelledBy: el.getAttribute('aria-labelledby'),
    })),
    {
      ...expected,
      role: expected.x || expected.y ? 'region' : null,
      tab: expected.x || expected.y ? '0' : null,
      label: expected.x || expected.y ? 'Records fallback' : null,
      labelledBy: expected.x || expected.y ? 'records-label' : null,
    },
  );
  if (expected.x || expected.y) {
    assert.equal(await page.getByRole('region', { name: 'Record history' }).count(), 1);
  }
}

async function openPanel(page, name, role) {
  const trigger = button(page, name);
  await trigger.focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole(role);
  await panel.waitFor();
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
  assert.equal(
    await panel.evaluate((node) =>
      Boolean(node.closest(':popover-open')?.contains(document.activeElement)),
    ),
    true,
  );
  return panel;
}

async function coveredByHeader(page, trigger, remainder) {
  // Leave precisely this much of the anchor below the sticky edge.
  const top = await trigger.evaluate((node, visible) => {
    const container = document.getElementById('records');
    const thead = container.querySelector('thead');
    const stickyEdge =
      container.getBoundingClientRect().top +
      container.clientTop +
      thead.getBoundingClientRect().height;
    container.scrollTop += node.getBoundingClientRect().bottom - stickyEdge - visible;
    return container.scrollTop;
  }, remainder);
  await settle(page);
  const edge = await trigger.evaluate(
    (node) =>
      node.getBoundingClientRect().bottom -
      document.querySelector('#records thead').getBoundingClientRect().bottom,
  );
  assert.ok(
    Math.abs(edge - remainder) <= 1,
    `Expected ${remainder}px of anchor below header, got ${edge}px`,
  );
  return top;
}

async function checkVisibleFocus(page, target) {
  await settle(page);
  await assertFocused(target);
  const geometry = await target.evaluate((node) => {
    const container = document.getElementById('records');
    const header = container.querySelector('thead');
    const box = container.getBoundingClientRect();
    const scale = box.width / container.offsetWidth;
    const x = box.left + container.clientLeft * scale;
    const y = box.top + container.clientTop * scale;
    const frame = node.matches('input') ? node.parentElement : node;
    const rect = frame.getBoundingClientRect();
    const paint = getComputedStyle(frame);
    const ring =
      Math.max(0, Number.parseFloat(paint.outlineWidth) + Number.parseFloat(paint.outlineOffset)) *
      scale;
    const headerEdge =
      getComputedStyle(header).position === 'sticky' && !header.contains(node)
        ? header.getBoundingClientRect().bottom
        : y;
    return {
      left: rect.left - ring - x,
      right: x + container.clientWidth * scale - rect.right - ring,
      top: rect.top - ring - Math.max(y, headerEdge),
      bottom: y + container.clientHeight * scale - rect.bottom - ring,
    };
  });
  for (const [edge, gap] of Object.entries(geometry)) {
    assert.ok(gap >= -1, `${edge} side of ${target} is clipped by ${-gap}px`);
  }
}

export default {
  'Table column headings stay on one line and overflow only their local viewport': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await mount('table-scroll-layout', { textScale: 120 });
    for (const [lang, heading] of [
      ['en', 'Last modified'],
      ['ru', 'Последнее изменение'],
    ]) {
      const port = page.getByTestId(`records-${lang}`);
      const geometry = await port.evaluate((node) => {
        function lines(element) {
          const text = document.createRange();
          text.selectNodeContents(element);
          return new Set([...text.getClientRects()].map((rect) => rect.y)).size;
        }
        return {
          headings: [...node.querySelectorAll('thead th')].map((cell) =>
            lines(cell.querySelector('button > span') ?? cell),
          ),
          row: lines(node.querySelector('th[scope="row"]')),
          cell: lines(node.querySelector('tbody td')),
          overflows: node.scrollWidth > node.clientWidth,
          pageOverflows: document.scrollingElement.scrollWidth > innerWidth,
        };
      });
      assert.equal(geometry.overflows, true);
      assert.equal(geometry.pageOverflows, false);
      assert.ok(
        geometry.headings.every((count) => count === 1),
        lang,
      );
      assert.ok(geometry.row > 1 && geometry.cell > 1, lang);
      await port.getByRole('button', { name: heading, exact: true }).press('Enter');
      assert.equal(
        await port
          .getByRole('columnheader', { name: heading, exact: true })
          .getAttribute('aria-sort'),
        'descending',
      );
      assert.equal(await port.getAttribute('role'), 'region');
      assert.equal(await port.getAttribute('tabindex'), '0');
      if (lang === 'ru') {
        assert.ok(
          await port.evaluate((node) => {
            const header = node.querySelector('thead');
            const top = header.getBoundingClientRect().top;
            node.scrollTop = node.scrollHeight;
            return node.scrollTop > 0 && Math.abs(header.getBoundingClientRect().top - top) < 1;
          }),
        );
      }
      const farEdgeVisible = await port.evaluate((node) => {
        node.scrollLeft = node.scrollWidth;
        const last = node.querySelector('thead tr:last-child th:last-child');
        return last.getBoundingClientRect().right <= node.getBoundingClientRect().right + 1;
      });
      assert.ok(farEdgeVisible);
    }

    await page.setViewportSize({ width: 1560, height: 750 });
    const port = page.getByTestId('records-en');
    await port.evaluate((node) => {
      node.style.inlineSize = 'min(100%, 1500px)';
    });
    await page.waitForFunction(() => {
      const node = document.querySelector('[data-testid="records-en"]');
      return node && !node.hasAttribute('tabindex');
    });
    assert.equal(await port.getAttribute('role'), null);
  },

  'TableContainer measures the hydrated DOM and releases its tab stop on both axes': async ({
    page,
    mount,
    renderFixture,
  }) => {
    const html = await renderFixture('table-scroll');
    await mount('table-scroll-hydration');
    await page.locator('#server-html').evaluate((node, markup) => {
      node.innerHTML = markup;
    }, html);
    const container = port(page);
    const identity = await container.elementHandle();
    assert.ok(identity);
    for (const attr of ['role', 'tabindex', 'aria-label', 'aria-labelledby']) {
      assert.equal(await container.getAttribute(attr), null);
    }
    await button(page, 'Hydrate records').click();
    await checkRegion(page, { x: false, y: true });
    await style(container, { height: 'auto' });
    await checkRegion(page, { x: false, y: false });
    await style(container.locator('table'), { minWidth: '700px' });
    await checkRegion(page, { x: true, y: false });
    const field = page.getByRole('textbox', { name: 'Edit record' });
    await field.focus();
    await style(container.locator('table'), { minWidth: '' });
    await checkRegion(page, { x: false, y: false });
    await assertFocused(field);
    assert.equal(
      await identity.evaluate((node) => node === document.getElementById('records')),
      true,
    );
  },

  'TableContainer measures intrinsic image overflow when neither observed box resizes': async ({
    page,
    mount,
  }) => {
    await mount('table-scroll-layout');
    const chart = page.locator('#chart');
    const container = page.getByRole('table').first().locator('..');
    const dimensions = () =>
      container.evaluate((port) => {
        const table = port.querySelector('table');
        return [port.clientWidth, port.clientHeight, table.offsetWidth, table.offsetHeight];
      });
    await settle(page);
    const original = await dimensions();
    assert.equal(await container.getAttribute('role'), null);
    await chart.evaluate(async (image) => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="10"/>';
      image.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
      await image.decode();
    });
    await settle(page);
    assert.deepEqual(await dimensions(), original);
    assert.ok(await container.evaluate((port) => port.scrollWidth > port.clientWidth));
    assert.equal(await container.getAttribute('tabindex'), '0');
    assert.equal(await page.getByRole('region', { name: 'Chart' }).count(), 1);
    await chart.evaluate(
      (image) =>
        new Promise((resolve) => {
          image.addEventListener('error', () => resolve(), { once: true });
          image.src = 'data:image/png;base64,YnJva2Vu';
        }),
    );
    await settle(page);
    assert.deepEqual(await dimensions(), original);
    assert.equal(await container.evaluate((port) => port.scrollWidth), original[0]);
    for (const attr of ['role', 'tabindex', 'aria-label']) {
      assert.equal(await container.getAttribute(attr), null);
    }
  },

  'TableContainer follows resized images and dynamically inserted chart content': async ({
    page,
    mount,
  }) => {
    await mount('table-scroll-layout');
    const chart = page.locator('#chart');
    const container = page.getByRole('table').first().locator('..');
    const layout = page.locator('#layout');
    const setChartWidth = (width) =>
      layout.evaluate((node, value) => {
        node.style.setProperty('--chart-width', `${value}px`);
      }, width);
    const check = async (overflow) => {
      await settle(page);
      assert.deepEqual(
        await container.evaluate((port) => [
          port.scrollWidth > port.clientWidth,
          port.getAttribute('role'),
          port.getAttribute('tabindex'),
          port.getAttribute('aria-label'),
        ]),
        [overflow, overflow ? 'region' : null, overflow ? '0' : null, overflow ? 'Chart' : null],
      );
    };
    await chart.evaluate(async (image) => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="10"/>';
      image.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
      await image.decode();
    });
    await check(false);
    await chart.evaluate((image) => {
      image.width = 1200;
    });
    await check(true);
    await chart.evaluate((image) => {
      image.width = 100;
    });
    await check(false);
    await style(chart, { width: 'var(--chart-width, 100px)' });
    await settle(page);
    await setChartWidth(1200);
    await check(true);
    await setChartWidth(100);
    await check(false);
    await chart.evaluate((image) => {
      const figure = document.createElement('figure');
      const canvas = document.createElement('canvas');
      canvas.style.width = 'var(--chart-width)';
      canvas.style.height = '10px';
      figure.append(canvas);
      image.replaceWith(figure);
    });
    await check(false);
    await setChartWidth(1200);
    await check(true);
    await container.locator('figure').evaluate((node) => node.remove());
    await check(false);
  },

  'TableContainer reveals a focused control moved by an inherited column width': async ({
    page,
    mount,
  }) => {
    await mount('table-scroll-layout');
    const container = page.getByRole('region', { name: 'Comparison' });
    const action = button(page, 'Compare');
    await style(container, { zoom: '2' });
    await action.focus();
    await settle(page);
    const original = await container.evaluate((port) => [
      port.clientWidth,
      port.scrollWidth,
      port.querySelector('table').offsetWidth,
    ]);
    assert.equal((await offsets(container))[0], 0);
    await page
      .locator('#layout')
      .evaluate((node) => node.style.setProperty('--leading-column', '540px'));
    await settle(page);
    assert.deepEqual(
      await container.evaluate((port) => [
        port.clientWidth,
        port.scrollWidth,
        port.querySelector('table').offsetWidth,
      ]),
      original,
    );
    await assertFocused(action);
    const visible = await action.evaluate((el) => {
      const port = el.closest('[role="region"]');
      const box = port.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const scale = box.width / port.offsetWidth;
      const left = box.left + port.clientLeft * scale;
      return rect.left >= left + 3 * scale && rect.right <= left + (port.clientWidth - 3) * scale;
    });
    assert.equal(visible, true);
    assert.ok((await offsets(container))[0] > 0);
    await page
      .locator('#layout')
      .evaluate((node) => node.style.setProperty('--leading-column', '520px'));
    await settle(page);
    await container.evaluate((port) => {
      port.scrollLeft = 0;
    });
    await settle(page);
    assert.equal((await offsets(container))[0], 0);
  },

  'TableContainer remeasures the current table and header at the exact one-row threshold': async ({
    page,
    mount,
  }) => {
    await mount('table-scroll');
    const container = port(page);
    const header = container.locator('thead');
    const field = page.getByRole('textbox', { name: 'Edit record' });
    const mode = async (sticky) => {
      await settle(page);
      assert.equal(
        await header.evaluate((node) => getComputedStyle(node).position === 'sticky'),
        sticky,
      );
    };
    await style(header.locator('tr'), { height: '120px' });
    assert.equal(await header.evaluate((node) => node.getBoundingClientRect().height), 120);
    await style(container, { height: '91px' });
    await mode(false);
    await button(page, 'Name').focus();
    await page.keyboard.press('Tab');
    await checkVisibleFocus(page, field);
    await page.keyboard.press('Shift+Tab');
    await assertFocused(button(page, 'Name'));
    await page.keyboard.press('Tab');
    for (const [height, sticky] of [
      [163, false],
      [164, true],
      [165, true],
      [91, false],
    ]) {
      await style(container, { height: `${height}px` });
      await mode(sticky);
      await checkVisibleFocus(page, field);
    }
    await button(page, 'Replace header').click();
    await mode(true);
    await style(header.locator('th').nth(1), { fontSize: '56px', lineHeight: '2' });
    await mode(false);
    await button(page, 'Replace table').click();
    await mode(true);
    await button(page, 'Toggle sticky').click();
    await mode(false);
    await button(page, 'Toggle sticky').click();
    await mode(true);
  },

  'Table headers scroll with the page or an indirect scroll owner': async ({ page, mount }) => {
    await mount('table-scroll');
    for (const owner of ['custom', 'wrapper', 'page']) {
      await page.getByLabel('Scroll owner').selectOption(owner);
      await settle(page);
      const head = page.getByRole('table', { name: 'Records' }).locator('thead');
      const start = await head.boundingBox();
      assert.ok(start);
      const delta = await page.evaluate((isPage) => {
        const node = isPage ? document.scrollingElement : document.getElementById('records');
        const before = node.scrollTop;
        node.scrollTop += 80;
        return node.scrollTop - before;
      }, owner === 'page');
      assert.ok(delta > 0);
      const end = await head.boundingBox();
      assert.ok(end);
      assert.equal(Math.round(start.y - end.y), delta);
    }
  },

  'TableContainer reveals keyboard targets on both axes at zoom in RTL': async ({
    page,
    mount,
  }) => {
    await mount('table-scroll', { direction: 'rtl', textScale: 120 });
    const container = port(page);
    await style(container, { width: '265px', height: '165px', zoom: '0.5', border: '2px solid' });
    await style(container.locator('table'), { width: '600px', tableLayout: 'fixed' });
    const field = page.getByRole('textbox', { name: 'Edit record' });
    const targets = [button(page, 'Name'), field, button(page, 'Policy'), button(page, 'Actions')];
    await container.focus();
    for (const target of targets) {
      await page.keyboard.press('Tab');
      await checkVisibleFocus(page, target);
    }
    assert.notEqual((await offsets(container))[0], 0);
    for (const target of targets.slice(0, -1).reverse()) {
      await page.keyboard.press('Shift+Tab');
      await checkVisibleFocus(page, target);
    }
    await container.evaluate((el) => {
      el.scrollTop = 180;
    });
    await settle(page);
    const bounds = await container.evaluate((el) => {
      const top = el.getBoundingClientRect().top + el.clientTop * 0.5;
      return {
        top,
        header: el.querySelector('thead').getBoundingClientRect().top,
        caption: el.querySelector('caption').getBoundingClientRect().bottom,
        footer: el.querySelector('tfoot').getBoundingClientRect().top,
        bottom: el.getBoundingClientRect().bottom,
      };
    });
    assert.ok(Math.abs(bounds.header - bounds.top) <= 1);
    assert.ok(bounds.caption < bounds.top && bounds.footer > bounds.bottom);
  },

  'TableContainer dismisses Menu and Select only after the sticky header fully covers their anchor':
    async ({ page, mount }) => {
      await mount('table-scroll');
      const container = port(page);
      await style(container, { height: '91px' });
      for (const [name, role, log] of [
        ['Actions', 'menu', 'menu'],
        ['Policy', 'listbox', 'select'],
      ]) {
        const trigger = button(page, name);
        const panel = await openPanel(page, name, role);
        await coveredByHeader(page, trigger, 5);
        assert.equal(await panel.isVisible(), true);
        await page.locator('#neighbor').evaluate((el) => {
          el.scrollTop = 16;
        });
        await settle(page);
        assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
        const top = await coveredByHeader(page, trigger, -1);
        await panel.waitFor({ state: 'hidden' });
        await assertFocused(container);
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        assert.equal((await offsets(container))[1], top);
        assert.equal(
          (await page.locator('#events').textContent())
            .split(' ')
            .filter((entry) => entry === `${log}:false`).length,
          1,
        );
        await openPanel(page, name, role);
        await page.keyboard.press('Escape');
        await panel.waitFor({ state: 'hidden' });
        await assertFocused(trigger);
      }
      await page.getByRole('checkbox', { name: 'Keep picker open' }).check();
      const picker = await openPanel(page, 'Policy', 'listbox');
      await coveredByHeader(page, button(page, 'Policy'), -1);
      await picker.waitFor({ state: 'hidden' });
      await container.evaluate((el) => {
        el.scrollTop = 0;
      });
      await settle(page);
      assert.equal(await button(page, 'Policy').getAttribute('aria-expanded'), 'false');
      assert.equal(
        (await page.locator('#events').textContent())
          .split(' ')
          .filter((entry) => entry === 'select:false').length,
        3,
      );
    },

  'TableContainer closes editable picker results when the sticky header fully covers their field':
    async ({ page, mount }) => {
      await mount('table-scroll');
      const container = port(page);
      // Isolate anchor clipping from native scroll anchoring when draft help moves into the row.
      await style(container, { height: '120px', overflowAnchor: 'none' });
      await style(container.locator('table'), { width: '100%', tableLayout: 'fixed' });
      for (const name of ['Catalog policy', 'Suggested policy']) {
        const editor = page.getByRole('combobox', { name, exact: true });
        const frame = editor.locator('xpath=..');
        const list = page.getByRole('listbox');
        await editor.fill('Policy 1');
        await list.waitFor();
        await editor.press('ArrowDown');
        assert.ok(await editor.getAttribute('aria-activedescendant'));
        await coveredByHeader(page, frame, 5);
        assert.equal(await list.isVisible(), true);

        const offset = await coveredByHeader(page, frame, -1);
        assert.equal(await editor.getAttribute('aria-expanded'), 'false');
        assert.equal(await list.isVisible(), false);
        assert.equal(await editor.getAttribute('aria-activedescendant'), null);
        assert.equal(await editor.inputValue(), 'Policy 1');
        await assertFocused(editor);
        assert.equal((await offsets(container))[1], offset);

        await page.keyboard.press('ArrowDown');
        await settle(page);
        assert.equal(await editor.getAttribute('aria-expanded'), 'false');
        assert.equal((await offsets(container))[1], offset);
        await coveredByHeader(page, frame, 12);
        await page.keyboard.press('ArrowDown');
        await list.waitFor();
        await page.keyboard.press('Escape');
        await list.waitFor({ state: 'hidden' });
      }
    },

  'TableContainer preserves foreign focus and handles point and horizontal anchor loss': async ({
    page,
    mount,
  }) => {
    await mount('table-scroll');
    const container = port(page);
    const trigger = button(page, 'Actions');
    await openPanel(page, 'Actions', 'menu');
    const outside = page.getByRole('textbox', { name: 'Edit record' });
    await outside.focus();
    const userPosition = await container.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    await settle(page);
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
    await assertFocused(outside);
    assert.equal((await offsets(container))[1], userPosition);
    await container.getByText('End of records').evaluate((cell) => {
      cell.textContent = 'Up to date';
    });
    await settle(page);
    assert.equal((await offsets(container))[1], userPosition);
    await container.evaluate((el) => {
      el.scrollTop = 0;
    });
    const cell = trigger.locator('..');
    await cell.click({ button: 'right', position: { x: 2, y: 2 } });
    const command = page.getByRole('menuitem', { name: 'Inspect record' });
    await command.waitFor();
    await command.focus();
    const bottom = await container.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    await command.waitFor({ state: 'hidden' });
    await settle(page);
    await assertFocused(container);
    assert.equal((await offsets(container))[1], bottom);

    await style(container, { width: '200px' });
    await style(container.locator('table'), { width: '750px', tableLayout: 'fixed' });
    const panel = await openPanel(page, 'Actions', 'menu');
    await container.evaluate((el) => {
      el.scrollLeft = 0;
    });
    await panel.waitFor({ state: 'hidden' });
    await assertFocused(container);
    assert.equal((await offsets(container))[0], 0);
  },

  'TableContainer stops at the nested Popover and owns the row picker inside a Drawer': async ({
    page,
    mount,
  }) => {
    await mount('table-scroll');
    const container = port(page);
    await style(container, { height: '110px' });
    const details = button(page, 'Details');
    await details.focus();
    await page.keyboard.press('Enter');
    const inner = button(page, 'Detail policy');
    await inner.waitFor();
    const bounds = await inner.boundingBox();
    const clip = await container.boundingBox();
    assert.ok(bounds && clip && bounds.y >= clip.y + clip.height);
    const list = await openPanel(page, 'Detail policy', 'listbox');
    const before = await offsets(container);
    await page.keyboard.press('End');
    await settle(page);
    assert.deepEqual(await offsets(container), before);
    await container.evaluate((el) => {
      el.scrollTop += 1;
    });
    await settle(page);
    assert.equal(await inner.getAttribute('aria-expanded'), 'true');
    assert.equal(await list.evaluate((node) => node.contains(document.activeElement)), true);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await button(page, 'Use drawer').click();
    const drawerButton = button(page, 'Open records');
    await drawerButton.click();
    const dialog = page.getByRole('dialog', { name: 'Record details' });
    await dialog.waitFor();
    const picker = await openPanel(page, 'Policy', 'listbox');
    await container.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await picker.waitFor({ state: 'hidden' });
    await assertFocused(container);
    assert.equal(await dialog.evaluate((node) => node.matches(':modal')), true);
    assert.equal(await page.locator('#events').textContent(), 'select:true select:false');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await assertFocused(drawerButton);
  },
};
