import assert from 'node:assert/strict';

async function sample(locator) {
  return locator.evaluate((node) => ({
    series: [...node.querySelectorAll('[data-series]')].map(
      (swatch) => getComputedStyle(swatch).backgroundColor,
    ),
    shadows: [...node.querySelectorAll('[data-elevation]')].map(
      (surface) => getComputedStyle(surface).boxShadow,
    ),
  }));
}

export default {
  'Theme series and elevation tokens resolve through nested and changing DOM presets': async ({
    page,
    mount,
  }) => {
    await mount('theme-tokens');
    const presets = [
      'soft-dark',
      'soft-light',
      'frost-dark',
      'frost-light',
      'pixel-dark',
      'pixel-light',
    ];
    const nested = new Map();
    for (const preset of presets) {
      const tokens = await sample(page.getByRole('region', { name: preset }));
      assert.equal(new Set(tokens.series).size, 6, preset);
      assert.ok(
        tokens.series.every((color) => color.startsWith('rgb(')),
        preset,
      );
      const outerShadows = tokens.shadows.map((shadow) => {
        const layers = [...shadow.matchAll(/\) (\d+)px (\d+)px (\d+)px 0px/g)];
        assert.equal(layers.length, preset.startsWith('frost') ? 2 : 1, `${preset} ${shadow}`);
        return layers.at(-1).slice(1).map(Number);
      });
      for (const [index, [x, y, blur]] of outerShadows.entries()) {
        assert.ok(y > (outerShadows[index - 1]?.[1] ?? 0), preset);
        if (preset.startsWith('pixel')) {
          assert.equal(x, y, preset);
          assert.equal(blur, 0, preset);
        } else {
          assert.equal(x, 0, preset);
          assert.ok(blur > (outerShadows[index - 1]?.[2] ?? 0), preset);
        }
      }
      nested.set(preset, tokens);
    }
    assert.equal(new Set([...nested.values()].map((tokens) => JSON.stringify(tokens))).size, 6);

    const inherited = page.locator('#inherited-tokens');
    assert.deepEqual(await sample(inherited), nested.get('soft-dark'));
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'pixel-light';
    });
    assert.deepEqual(await sample(inherited), nested.get('pixel-light'));
    for (const preset of presets) {
      assert.deepEqual(
        await sample(page.getByRole('region', { name: preset })),
        nested.get(preset),
      );
    }
  },
};
