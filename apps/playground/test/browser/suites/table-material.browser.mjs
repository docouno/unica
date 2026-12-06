import assert from 'node:assert/strict';
import { assertBox, getBox } from '../helpers.mjs';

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

function contrast(first, second) {
  function luminance(rgb) {
    return rgb.reduce((sum, channel, index) => {
      const c = channel / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][index] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  }
  const [a, b] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (b + 0.05) / (a + 0.05);
}

async function inspectEmptyFields({ page, mount }, schemes) {
  await mount('table-material');
  await page.setViewportSize({ width: 1250, height: 940 });
  const selector = page.getByRole('combobox', { name: 'Outer row' });
  const weak = [];
  const overcorrected = [];
  for (const theme of schemes) {
    await page.evaluate((theme) => {
      document.documentElement.dataset.theme = theme;
    }, theme);
    for (const wash of ['plain', 'stripe', 'point', 'selected']) {
      await selector.selectOption(wash);
      await page.mouse.move(1249, 939);
      const points = await page
        .getByTestId('paints')
        .getByRole('textbox')
        .evaluateAll((fields) =>
          fields.map((field) => {
            const { x, bottom, width } = field.parentElement.getBoundingClientRect();
            const surface = field.closest('table').getAttribute('aria-label');
            return {
              x: Math.floor(x + width / 2),
              y: Math.round(bottom) - 1,
              surface,
              state: field.getAttribute('aria-label'),
            };
          }),
        );
      assert.equal(points.length, 40);
      const coordinates = points.flatMap(({ x, y }) => [
        [x, y],
        [x, y - 1],
      ]);
      const snapshot = async () =>
        sample(page, await page.screenshot({ scale: 'css' }), coordinates);
      const painted = await snapshot();
      const override = await page.addStyleTag({
        content:
          '[data-testid="paints"] .unica-input { --control-border: color-mix(in srgb, var(--fg-muted) 66%, transparent); }',
      });
      const baseline = await snapshot();
      await override.evaluate((style) => style.remove());
      const results = points.map(({ surface, state }, index) => {
        const key = surface.replace('Modal overlay', 'Overlay') + '/' + state;
        const i = index * 2;
        const ratio = contrast(painted[i], painted[i + 1]);
        const original = contrast(baseline[i], baseline[i + 1]);
        if (ratio < 3) {
          weak.push(`${theme}/${wash}/${surface}/${state}: ${ratio.toFixed(3)}`);
        }
        return { key, original, ink: painted[i], baseline: baseline[i] };
      });
      // A glass surface can stand above plain canvas or a modal scrim. Its weakest
      // sampled backing determines whether the original line can be retained.
      for (const result of results) {
        if (
          results.every((other) => other.key !== result.key || other.original >= 3) &&
          result.ink.some((v, i) => v !== result.baseline[i])
        ) {
          overcorrected.push(`${theme}/${wash}/${result.key} (${result.original.toFixed(3)})`);
        }
      }
    }
  }
  assert.deepEqual({ weak, overcorrected }, { weak: [], overcorrected: [] });
}

export default {
  ...Object.fromEntries(
    ['soft', 'frost', 'pixel'].map((family) => [
      'Table material keeps the original empty-field ink on passing ' + family + ' surfaces',
      (context) =>
        inspectEmptyFields(
          context,
          presets.filter((theme) => theme.startsWith(family)),
        ),
    ]),
  ),
  'Table material restarts the field contrast budget on a freshly painted surface': async ({
    page,
    mount,
  }) => {
    await mount('table-material', { theme: 'pixel-dark' });
    for (const surface of ['Card', 'Overlay']) {
      const field = page
        .getByRole('table', { name: surface, exact: true })
        .getByRole('textbox', { name: 'selected' });
      const edge = (input) => getComputedStyle(input.parentElement, '::after').borderBlockEndColor;
      const before = await field.evaluate(edge);
      await field.evaluate((input) => {
        const surface = input.closest('table').parentElement;
        const under = document.querySelector(
          'table[aria-label="Canvas groups"] tr[data-unica-table-selected] > td',
        );
        under.append(surface);
      });
      assert.equal(await field.evaluate(edge), before);
    }
  },

  'Table material uses the card ground when an overlay card remains opaque': async ({
    page,
    mount,
  }) => {
    await mount('table-material');
    await page.getByRole('combobox', { name: 'Outer row' }).selectOption('stripe');
    for (const [theme, wash] of [
      ['soft-dark', 'stripe'],
      ['pixel-dark', 'point'],
    ]) {
      await page.evaluate((theme) => {
        document.documentElement.dataset.theme = theme;
      }, theme);
      const shell = page
        .getByRole('table', { name: 'Card nested', exact: true })
        .getByRole('textbox', { name: wash })
        .locator('..');
      const cell = page.getByRole('table', { name: 'Card', exact: true });
      const before = await shell.screenshot({ scale: 'css' });
      const shellBox = await getBox(shell);
      const bottomY = Math.round(shellBox.height) - 1;
      await cell.evaluate((table) =>
        document.querySelector('table[aria-label="Overlay"]').before(table.parentElement),
      );
      const after = await shell.screenshot({ scale: 'css' });
      const rgb = async (png) =>
        sample(page, png, [
          [40, bottomY],
          [40, bottomY - 1],
        ]);
      const initial = await rgb(before);
      const moved = await rgb(after);
      assert.deepEqual(moved, initial, theme);
      await cell.evaluate((table) =>
        document.querySelector('[data-testid="paints"]').prepend(table.parentElement),
      );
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
      return [getComputedStyle(shell, '::after').borderBlockEndColor, expected];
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
      for (const control of [picker, menu]) {
        await control.hover();
        const hover = await control.evaluate(paint);
        await page.mouse.move(0, 0);
        await control.press('Enter');
        await control.and(page.locator('[aria-expanded="true"]')).waitFor();
        const open = await control.evaluate(paint);
        await control.hover();
        const openHover = await control.evaluate(paint);
        await page.keyboard.press('Escape');
        fills.push([hover, open, openHover]);
      }
      assert.deepEqual(fills[0], fills[1]);
      await outside.hover();
      assert.notEqual(await outside.evaluate(paint), fills[0][0]);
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
