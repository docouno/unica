import assert from 'node:assert/strict';
import { assertBox, getBox, textContrast } from '../helpers.mjs';

const presets = [
  'soft-dark',
  'soft-light',
  'frost-dark',
  'frost-light',
  'pixel-dark',
  'pixel-light',
];

async function sample(page, screenshot, points) {
  return page.evaluate(
    async ({ image, points }) => {
      const bitmap = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${image}`)).blob(),
      );
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d', {
        willReadFrequently: true,
      });
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      return points.map(([x, y]) => Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3)));
    },
    { image: screenshot.toString('base64'), points },
  );
}

export default {
  'Table material keeps neutral ghost fields borderless at rest and frames them on focus across all six presets':
    async ({ page, mount }) => {
      await mount('table-material', { reducedMotion: 'reduce' });
      const input = page.getByTestId('m').getByRole('textbox', { name: 'Path' });
      const invalid = page.getByTestId('m').getByRole('textbox', { name: 'Invalid' });
      for (const theme of presets) {
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, theme);
        await page.mouse.move(0, 0);
        await input.blur();
        const resting = await input.evaluate((node) => {
          const shell = node.parentElement;
          const style = getComputedStyle(shell);
          return {
            bg: style.backgroundColor,
            border: style.borderTopColor,
            after: getComputedStyle(shell, '::after').content,
          };
        });
        assert.equal(resting.bg, 'rgba(0, 0, 0, 0)', theme);
        assert.equal(resting.border, 'rgba(0, 0, 0, 0)', theme);
        assert.equal(resting.after, 'none', theme);

        const invalidBorder = await invalid.evaluate(
          (node) => getComputedStyle(node.parentElement).borderTopColor,
        );
        assert.notEqual(invalidBorder, 'rgba(0, 0, 0, 0)', theme);

        await input.focus();
        const focused = await input.evaluate((node) => {
          const style = getComputedStyle(node.parentElement);
          return { bg: style.backgroundColor, border: style.borderTopColor };
        });
        assert.notEqual(focused.bg, 'rgba(0, 0, 0, 0)', theme);
        assert.notEqual(focused.border, 'rgba(0, 0, 0, 0)', theme);
      }
    },

  'Table material keeps one header and footer seam with empty or hidden records': async ({
    page,
    mount,
  }) => {
    await mount('table-material', { theme: 'pixel-light' });
    const table = page.getByRole('table', { name: 'Storage tiers' });
    await table.scrollIntoViewIfNeeded();
    for (const body of ['empty', 'hidden-group', 'hidden-rows']) {
      for (const head of ['visible', 'empty', 'hidden']) {
        const points = await table.evaluate(
          (node, { body, head }) => {
            node.tHead.innerHTML = head === 'empty' ? '' : '<tr><th>Group</th><th>Tier</th></tr>';
            node.tHead.hidden = head === 'hidden';
            node.tBodies[0].innerHTML =
              body === 'empty' ? '' : '<tr><td>Cold</td><td>Frozen</td></tr>';
            node.tBodies[0].hidden = body === 'hidden-group';
            if (body === 'hidden-rows') {
              node.tBodies[0].rows[0].hidden = true;
            }
            const rect = node.tFoot.getBoundingClientRect();
            return [-2, -1, 0, 1, 2].map((dy) => [
              Math.floor(rect.x + rect.width * 0.8),
              Math.round(rect.top) + dy,
            ]);
          },
          { body, head },
        );
        const pixels = await sample(page, await page.screenshot({ scale: 'css' }), points);
        const [above, headerLine, footerLine, below] = pixels;
        if (head === 'visible') {
          assert.notDeepEqual(headerLine, above);
          assert.deepEqual(footerLine, below);
        } else {
          assert.notDeepEqual(footerLine, below);
          assert.deepEqual(below, pixels[4]);
        }
      }
    }
  },

  'Table material draws a single body seam where a native row span actually ends': async ({
    page,
    mount,
  }) => {
    await mount('table-material', { theme: 'pixel-light' });
    const table = page.getByRole('table', { name: 'Storage tiers' });
    for (const footer of [true, false]) {
      await table.evaluate((node, visible) => {
        node.tFoot.hidden = !visible;
      }, footer);
      const points = await table.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const body = node.tBodies[0];
        const columns = [...body.rows[0].cells].map((cell) => {
          const r = cell.getBoundingClientRect();
          return Math.floor(r.x + 0.8 * r.width - box.x);
        });
        // At row 2 the span continues; at row 3 it ends. The final rowspan=0
        // ends at the body boundary whether or not a footer follows it.
        const seams = [
          body.rows[1].getBoundingClientRect().top,
          body.rows[2].getBoundingClientRect().top,
          body.getBoundingClientRect().bottom,
        ].map((edge) => Math.round(edge - box.y));
        return seams.flatMap((y) =>
          columns.flatMap((x) => [-2, -1, 0, 1].map((offset) => [x, y + offset])),
        );
      });
      const pixels = await sample(page, await table.screenshot({ scale: 'css' }), points);
      // A single leading line at y=0, with normal surface immediately before and after.
      const oneLine = (index) => {
        assert.deepEqual(pixels[index], pixels[index + 1]);
        assert.notDeepEqual(pixels[index + 1], pixels[index + 2]);
        assert.deepEqual(pixels[index], pixels[index + 3]);
      };
      assert.deepEqual(pixels.slice(0, 4), Array(4).fill(pixels[0]));
      oneLine(4);
      oneLine(8);
      oneLine(12);
      for (const index of [16, 20]) {
        assert.deepEqual(pixels[index], pixels[index + 1]);
        if (footer) {
          oneLine(index);
        }
      }
    }
  },

  'Table material fits native controls at every density, with larger coarse targets': async ({
    page,
    mount,
  }) => {
    await mount('table-material');
    const cdp = await page.context().newCDPSession(page);
    for (const coarse of [false, true]) {
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: coarse, maxTouchPoints: 1 });
      for (const [size, height] of [
        ['s', 32],
        ['m', 44],
        ['l', 56],
      ]) {
        const table = page.getByTestId(size);
        const row = table.getByRole('row').nth(1);
        const rowHeight = coarse ? Math.max(48, height) : height;
        const controlHeight = coarse ? Math.max(46, height - 7) : height - 7;
        await assertBox(row, { height: controlHeight + 7 });
        await assertBox(table.getByRole('row').nth(2), { height: rowHeight });
        await assertBox(table.getByRole('textbox', { name: 'Path' }).locator('..'), {
          height: controlHeight,
        });
        await assertBox(table.getByRole('button', { name: 'Policy' }), { height: controlHeight });
        await assertBox(table.getByRole('button', { name: 'Actions' }), {
          width: controlHeight,
          height: controlHeight,
        });
        if (coarse) {
          const target = await getBox(table.getByRole('checkbox').locator('xpath=ancestor::label'));
          assert.ok(Math.min(target.width, target.height) >= 44);
          assert.ok((await getBox(table.getByRole('button', { name: 'Count' }))).height >= 44);
        }
      }
    }
    await cdp.detach();
  },

  'Table material aligns native values in RTL and preserves focus and field status': async ({
    page,
    mount,
  }) => {
    await mount('table-material', { direction: 'rtl', textScale: 120, theme: 'pixel-light' });
    const table = page.getByTestId('m');
    const count = table.getByRole('button', { name: 'Count' });
    const cell = table.getByRole('cell', { name: '28' });
    const label = await getBox(count.locator('span'));
    const number = await cell.evaluate((td) => {
      const range = new Range();
      range.selectNodeContents(td);
      return range.getBoundingClientRect().x;
    });
    assert.ok(Math.abs(label.x - number) < 1);
    const input = table.getByRole('textbox', { name: 'Path' });
    assert.equal(await input.evaluate((node) => getComputedStyle(node).textAlign), 'right');
    const inputBox = await getBox(input);
    const heading = await getBox(table.getByRole('button', { name: 'Path' }).locator('span'));
    assert.ok(Math.abs(inputBox.x + inputBox.width - (heading.x + heading.width)) < 1);

    await count.focus();
    await count.press('Tab');
    const invalid = table.getByRole('textbox', { name: 'Invalid' });
    const edge = await invalid.evaluate((node) => {
      const shell = node.parentElement;
      const probe = document.createElement('span');
      shell.append(probe);
      probe.style.color = 'var(--status-danger-border)';
      const expected = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(shell).borderBlockEndColor, expected];
    });
    assert.equal(edge[0], edge[1]);
    assert.equal(await table.getByRole('button', { name: 'Locked' }).isDisabled(), true);
    assert.deepEqual(
      await input.evaluate((node) => {
        const style = getComputedStyle(node.parentElement);
        return [node === document.activeElement, style.outlineWidth, style.outlineOffset];
      }),
      [true, '2px', '-2px'],
    );
  },

  'Table material matches neutral ghost menu and picker feedback on base and overlay': async ({
    page,
    mount,
  }) => {
    for (const [theme, surface] of [
      ['soft-light', 'base'],
      ['frost-dark', 'overlay'],
    ]) {
      await mount('table-material', { theme, surface, reducedMotion: 'reduce' });
      const table = page.getByTestId('s');
      const picker = table.getByRole('button', { name: 'Policy' });
      const menu = table.getByRole('button', { name: 'Actions' });
      const outside = page.getByRole('button', { name: 'Outside policy' });
      const paint = (node) =>
        getComputedStyle(node.querySelector('.unica-button-face') ?? node).backgroundColor;
      const fills = [];
      for (const control of [picker, menu, outside]) {
        await control.hover();
        const hover = await control.evaluate(paint);
        await page.mouse.move(0, 0);
        await control.press('Enter');
        await control.and(page.locator('[aria-expanded="true"]')).waitFor();
        const open = await control.evaluate(paint);
        await control.hover();
        const openHover = await control.evaluate(paint);
        await page.keyboard.press('Escape');
        fills.push({ hover, open, openHover });
      }
      const [inline, action, standalone] = fills;
      assert.deepEqual(inline, action);
      assert.notEqual(inline.hover, 'rgba(0, 0, 0, 0)');
      assert.equal(standalone.hover, inline.hover);
      assert.notEqual(standalone.open, inline.open);
      assert.equal(standalone.openHover, standalone.open);
    }
  },

  'Table compensates only the trailing ghost in a forward responsive Flex row': async ({
    page,
    mount,
  }) => {
    await mount('table-material');
    const group = page
      .getByTestId('trailing-actions')
      .getByRole('row', { name: /Responsive actions/ });
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      for (const [width, direction] of [
        [360, 'column'],
        [768, 'row'],
        [1024, 'row-reverse'],
        [1440, 'column-reverse'],
      ]) {
        await page.setViewportSize({ width, height: 640 });
        const [flow, first, last] = await group.evaluate((row) => {
          const [first, last] = row.querySelectorAll('button');
          return [
            getComputedStyle(last.parentElement).flexDirection,
            parseFloat(getComputedStyle(first).marginInlineEnd),
            parseFloat(getComputedStyle(last).marginInlineEnd),
          ];
        });
        assert.equal(flow, direction);
        assert.equal(first, 0);
        if (direction === 'row') {
          assert.ok(last < 0, `${dir}/${width}: forward row margin ${last}`);
        } else {
          assert.equal(last, 0, `${dir}/${width}: ${direction} margin`);
        }
      }
    }
  },

  'Table sticky paint follows the nearest status Card and covers scrolling rows on overlays':
    async ({ page, mount }) => {
      await mount('table-material', { reducedMotion: 'reduce' });
      for (const theme of presets) {
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, theme);
        for (const label of [
          'Status default in overlay',
          'Status subtle in overlay',
          'Status outline in overlay',
          'Overlay in status Card',
        ]) {
          const port = page.getByRole('region', { name: label, exact: true });
          await port.scrollIntoViewIfNeeded();
          const header = port.locator('thead');
          const expected = await port.evaluate((node) => {
            node.scrollTop = 55;
            const header = node.querySelector('thead');
            const cell = node.querySelector('tbody td');
            cell.style.backgroundColor = 'magenta';
            const a = cell.getBoundingClientRect();
            const b = header.getBoundingClientRect();
            if (
              getComputedStyle(header).position !== 'sticky' ||
              a.top >= b.bottom ||
              a.bottom <= b.top
            ) {
              throw new Error('Expected the colored row beneath a stuck header');
            }
            const surface = node.closest('[data-surface="overlay"]');
            const card = node.closest('.unica-card');
            const ctx = new OffscreenCanvas(1, 1).getContext('2d');
            ctx.fillStyle = getComputedStyle(surface).getPropertyValue(
              '--_table-overlay-header-bg',
            );
            ctx.fillRect(0, 0, 1, 1);
            if (surface.contains(card)) {
              ctx.fillStyle = getComputedStyle(card).backgroundColor;
              ctx.fillRect(0, 0, 1, 1);
            }
            return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
          });
          const [actual] = await sample(page, await header.screenshot({ scale: 'css' }), [[4, 8]]);
          assert.ok(
            actual.every((channel, i) => Math.abs(channel - expected[i]) <= 1),
            `${theme}/${label}: expected ${expected}, painted ${actual}`,
          );
        }
      }
    },

  'Table sticky paint and label contrast follow a local theme or Base inside a status Card':
    async ({ page, mount }) => {
      await mount('table-material', { reducedMotion: 'reduce' });
      const boundary = page.getByTestId('local-table-surface');
      const port = page.getByRole('region', { name: 'Local table surface' });
      const head = port.locator('thead');
      const scopes = presets.map((theme) => ({
        outer: theme.endsWith('dark') ? 'pixel-light' : 'pixel-dark',
        theme,
        base: true,
      }));
      scopes.push(
        { outer: 'pixel-light', theme: 'pixel-dark', base: false },
        { outer: 'pixel-light', theme: null, base: true },
      );

      for (const scope of scopes) {
        const expected = await boundary.evaluate((node, { outer, theme, base }) => {
          document.documentElement.dataset.theme = outer;
          if (theme) {
            node.dataset.theme = theme;
          } else {
            delete node.dataset.theme;
          }
          if (base) {
            node.dataset.surface = 'base';
          } else {
            delete node.dataset.surface;
          }
          const ctx = new OffscreenCanvas(1, 1).getContext('2d');
          const token = base ? '--bg-canvas' : '--card-bg';
          ctx.fillStyle = getComputedStyle(node).getPropertyValue(token);
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        }, scope);
        await port.evaluate((node) => {
          node.scrollTop = 55;
          node.querySelector('tbody td').style.background = 'magenta';
        });
        const [paint] = await sample(page, await head.screenshot({ scale: 'css' }), [[4, 8]]);
        assert.deepEqual(paint, expected, JSON.stringify(scope));
        const contrast = await textContrast(head.getByText('Value', { exact: true }));
        assert.ok(contrast >= 4.5, `${JSON.stringify(scope)}: label contrast ${contrast}`);
      }
    },

  'Table optically aligns trailing ghost buttons and icon buttons with end-aligned column headings in LTR and RTL':
    async ({ page, mount }) => {
      for (const direction of ['ltr', 'rtl']) {
        await mount('table-material', { direction, theme: 'soft-dark' });
        const table = page.getByTestId('trailing-actions');
        const geometry = await table.evaluate((node) => {
          const isRtl = getComputedStyle(node).direction === 'rtl';
          const endEdge = (rect) => (isRtl ? rect.left : rect.right);
          const heading = node.querySelector('thead th[data-unica-table-align="end"]');
          const headingRange = new Range();
          headingRange.selectNodeContents(heading);
          const headingEnd = endEdge(headingRange.getBoundingClientRect());

          const textBtn = node.querySelector('tbody tr:nth-child(1) button');
          const textRange = new Range();
          textRange.selectNodeContents(textBtn.querySelector('.unica-button-label'));
          const textEnd = endEdge(textRange.getBoundingClientRect());

          const iconBtn = node.querySelector('tbody tr:nth-child(2) button');
          const iconEnd = endEdge(iconBtn.querySelector('svg').getBoundingClientRect());

          const tableBox = node.getBoundingClientRect();
          const textBtnBox = textBtn.getBoundingClientRect();
          const iconBtnBox = iconBtn.getBoundingClientRect();
          const clearance = (box) =>
            isRtl ? box.left - tableBox.left : tableBox.right - box.right;
          return {
            textDelta: Math.abs(textEnd - headingEnd),
            iconDelta: Math.abs(iconEnd - headingEnd),
            textClearance: clearance(textBtnBox),
            iconClearance: clearance(iconBtnBox),
          };
        });
        assert.ok(
          geometry.textDelta <= 1.5,
          `${direction}: ghost button label drifted ${geometry.textDelta}px from heading`,
        );
        assert.ok(
          geometry.iconDelta <= 1.5,
          `${direction}: ghost icon button drifted ${geometry.iconDelta}px from heading`,
        );
        assert.ok(
          geometry.textClearance >= 3.5 && geometry.iconClearance >= 3.5,
          `${direction}: insufficient focus-ring clearance (${geometry.textClearance}, ${geometry.iconClearance})`,
        );
      }
    },
};
