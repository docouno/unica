import assert from 'node:assert/strict';

export default {
  'Table paints one rule between visible records and keeps selection above stripes and context':
    async ({ page, mount }) => {
      await mount('table-material');
      const table = page.getByRole('table', { name: 'Canvas', exact: true });
      for (const family of ['soft', 'frost', 'pixel']) {
        for (const scheme of ['dark', 'light']) {
          await page.evaluate(
            (theme) => {
              document.documentElement.dataset.theme = theme;
            },
            family + '-' + scheme,
          );
          const paints = await table.evaluate((table) => {
            const [plain, stripe, point, selected] = table.tBodies[0].rows;
            const bg = (row) => getComputedStyle(row).backgroundColor;
            const style = (cell) => getComputedStyle(cell);
            const initial = [plain, stripe, point, selected].map(bg);
            plain.hidden = true;
            const afterHide = bg(stripe);
            selected.setAttribute('data-unica-context-menu-anchor', 'point');
            const selectedPoint = bg(selected);
            selected.removeAttribute('data-unica-context-menu-anchor');
            plain.hidden = false;
            const next = table.tBodies[3].rows[0].cells[0];
            const between = style(selected.cells[0]);
            const foot = style(table.tFoot.rows[0].cells[0]);
            return {
              initial,
              afterHide,
              selectedPoint,
              seam: [
                between.borderBottomWidth,
                style(next).borderTopColor,
                style(next).borderTopWidth,
              ],
              last: style(next).borderBottomWidth,
              footer: [foot.borderTopWidth, foot.borderTopColor],
            };
          });
          const [plain, stripe, point, selected] = paints.initial;
          assert.notEqual(stripe, plain);
          assert.notEqual(point, stripe);
          assert.notEqual(selected, point);
          assert.equal(paints.afterHide, plain);
          assert.equal(paints.selectedPoint, selected);
          assert.equal(paints.seam[0], '0px');
          assert.notEqual(paints.seam[1], plain);
          assert.equal(paints.seam[2], '1px');
          assert.equal(paints.last, '0px');
          assert.equal(paints.footer[0], '1px');
          assert.notEqual(paints.footer[1], plain);
        }
      }
    },

  'Table sticky paint covers actual scrolled cells in both Frost schemes on Base and Overlay':
    async ({ page, mount }) => {
      await mount('table-material');
      const port = page.getByRole('region', { name: 'Scrolled values' });
      const header = port.locator('thead');
      await port.scrollIntoViewIfNeeded();
      for (const scheme of ['dark', 'light']) {
        for (const surface of ['base', 'overlay']) {
          await port.evaluate(
            (node, { scheme, surface }) => {
              document.documentElement.dataset.theme = 'frost-' + scheme;
              node.dataset.surface = surface;
              node.scrollTop = 55;
            },
            { scheme, surface },
          );
          const cell = port.locator('tbody tr:nth-child(1) td');
          assert.ok(
            await cell.evaluate((td) => {
              const r = td.getBoundingClientRect();
              const h = td.closest('table').tHead.getBoundingClientRect();
              return r.top < h.bottom && r.bottom > h.top;
            }),
          );
          await cell.evaluate((td) => {
            td.style.backgroundColor = 'black';
          });
          const first = await header.screenshot({ animations: 'disabled' });
          await cell.evaluate((td) => {
            td.style.backgroundColor = 'white';
          });
          const second = await header.screenshot({ animations: 'disabled' });
          assert.ok(
            first.equals(second),
            scheme + ' ' + surface + ' let body paint through the header',
          );
        }
      }
    },

  'Table retains system outlines, separators and sort direction in forced colors': async ({
    page,
    mount,
  }) => {
    await mount('table-material', { forcedColors: 'active', reducedMotion: 'reduce' });
    const table = page.getByRole('table', { name: 'Canvas', exact: true });
    const signals = await table.evaluate((table) => {
      const selected = table.tBodies[0].rows[3];
      const resolve = (name) => {
        const probe = table.ownerDocument.createElement('span');
        probe.style.color = name;
        table.parentElement.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      };
      return {
        selected: getComputedStyle(selected).outlineColor,
        outline: getComputedStyle(selected).outlineStyle,
        line: getComputedStyle(selected.cells[0]).borderTopColor,
        systemHighlight: resolve('Highlight'),
        systemText: resolve('CanvasText'),
      };
    });
    assert.equal(signals.outline, 'solid');
    assert.equal(signals.selected, signals.systemHighlight);
    assert.equal(signals.line, signals.systemText);
    const sorted = page.getByTestId('m').getByRole('columnheader', { name: 'Count' });
    assert.equal(await sorted.getAttribute('aria-sort'), 'ascending');
    assert.equal(await sorted.locator('svg').isVisible(), true);
    const sort = sorted.getByRole('button');
    await sort.focus();
    await sort.press('Tab');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await sort.evaluate((node) => getComputedStyle(node).outlineStyle), 'solid');
  },
};
