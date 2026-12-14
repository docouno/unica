import assert from 'node:assert/strict';
import { assertBox, assertFocused, getBox } from '../helpers.mjs';

const themes = [
  'soft-light',
  'soft-dark',
  'frost-light',
  'frost-dark',
  'pixel-light',
  'pixel-dark',
];

async function resizeShell(page, width) {
  await page.getByTestId('shell').evaluate(async (node, width) => {
    node.style.inlineSize = width + 'px';
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, width);
}

async function assertElevations(page, theme) {
  const colors = await page.getByTestId('shell').evaluate((shell) => {
    function luminance(node) {
      const style = getComputedStyle(node);
      const context = new OffscreenCanvas(1, 1).getContext('2d');
      context.fillStyle = style.backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
      if (alpha !== 255 || style.backdropFilter !== 'none') {
        throw new Error('Stationary chrome must be opaque: ' + node.outerHTML.slice(0, 180));
      }
      const linear = (n) => ((n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
      return linear(red) * 0.2126 + linear(green) * 0.7152 + linear(blue) * 0.0722;
    }
    const aside = shell.querySelector('[data-testid="navigation"]');
    const canvas = shell.querySelector('[aria-label="Workspace canvas"]').parentElement;
    const card = shell.querySelector('[data-testid="card"]');
    return [shell, aside, canvas, card].map(luminance);
  });
  assert.ok(
    colors.every((val, idx) => idx === 0 || val > colors[idx - 1]),
    theme + ' ' + colors.join(' '),
  );
}

async function stageCorner(page, stage, direction) {
  const { x, y, width } = await getBox(stage);
  const start = direction === 'rtl' ? x + width - 3 : x + 2;
  const png = await page.screenshot({
    clip: { x: Math.floor(start), y: Math.floor(y + 2), width: 1, height: 1 },
  });
  return stage.evaluate(async (element, base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    context.drawImage(image, 0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return {
      painted: `rgb(${r}, ${g}, ${b})`,
      canvas: getComputedStyle(
        element.querySelector('[aria-label="Workspace canvas"]').parentElement,
      ).backgroundColor,
      aside: getComputedStyle(element.querySelector('[data-testid="navigation"]')).backgroundColor,
      shell: getComputedStyle(element.closest('[data-testid="shell"]')).backgroundColor,
    };
  }, png.toString('base64'));
}

async function assertServerSlots(archive) {
  const layouts = await archive.evaluate((shell) => {
    const sample = shell.cloneNode(true);
    shell.after(sample);
    const stage = sample.querySelector('.unica-app-shell-stage');
    const rail = sample.querySelector('nav');
    const top = sample.querySelector('header');
    const nav = sample.querySelector('[data-unica-app-shell-side="navigation"] aside');
    const inspector = sample.querySelector('[data-unica-app-shell-side="inspector"] aside');
    const canvas = sample.querySelector('.unica-app-shell-main');
    const layouts = [];
    function measure(width, parts) {
      sample.style.width = width + 'px';
      const buttons = Array.from(sample.querySelectorAll('[data-unica-app-shell-control]'))
        .filter((node) => node.getClientRects().length)
        .map((node) => node.getAttribute('aria-label') ?? node.textContent);
      const style = getComputedStyle(stage);
      layouts.push({
        width,
        parts,
        canvas: canvas.getBoundingClientRect().width,
        buttons,
        bar: sample.querySelector('.unica-app-shell-mobile-bar').getBoundingClientRect().height > 0,
        header:
          sample.querySelector('.unica-app-shell-controls-header').getBoundingClientRect().height >
          0,
        round: style.borderStartStartRadius,
        topSeam: style.borderBlockStartWidth,
      });
    }
    // A single server response adapts to its own width before React measures either shell.
    for (const width of [480, 768, 900, 1200]) {
      for (const parts of [
        [],
        ['top', 'nav'],
        ['top', 'inspector'],
        ['rail'],
        ['rail', 'top', 'nav', 'inspector'],
      ]) {
        rail.hidden = !parts.includes('rail');
        top.hidden = !parts.includes('top');
        nav.hidden = !parts.includes('nav');
        inspector.hidden = !parts.includes('inspector');
        measure(width, parts);
      }
    }
    const navHost = nav.parentElement;
    for (const node of [rail, top, nav, inspector]) {
      node.parentElement.replaceChildren();
    }
    measure(1200, []);
    navHost.textContent = 'Sections';
    measure(1200, ['nav']);
    sample.remove();
    return layouts;
  });
  for (const { width, parts, ...layout } of layouts) {
    const hasRail = parts.includes('rail');
    const hasTop = parts.includes('top');
    const hasNav = parts.includes('nav');
    const hasInspector = parts.includes('inspector');
    const rail = width >= 540 && hasRail;
    const nav = width >= 800 && hasNav;
    const inspector = width >= 1100 && hasInspector;
    const navTrigger = (width < 800 && hasNav) || (width < 540 && hasRail);
    const inspectorTrigger = width < 1100 && hasInspector;
    const buttons = [];
    if (navTrigger) {
      buttons.push('Navigation');
    }
    if (inspectorTrigger) {
      buttons.push('Inspector');
    }
    if (nav) {
      buttons.push('Hide navigation');
    }
    if (inspector) {
      buttons.push('Hide inspector');
    }
    assert.deepEqual(
      layout,
      {
        canvas: width - (rail ? 57 : 0) - (nav ? 243 : 0) - (inspector ? 296 : 0),
        buttons,
        bar: navTrigger || inspectorTrigger,
        header: nav,
        round: rail && hasTop ? '14px' : '0px',
        topSeam: hasRail && hasTop ? '1px' : '0px',
      },
      JSON.stringify({ width, parts }),
    );
  }
}

async function assertNativeDialogName(accessibility, name) {
  const { nodes } = await accessibility.send('Accessibility.getFullAXTree');
  const dialogs = nodes.filter(({ role, ignored }) => !ignored && role.value === 'dialog');
  assert.deepEqual(
    dialogs.map(({ name }) => name?.value),
    [name],
  );
}

export default {
  'Compact inspector restores its name when the title disappears at a viewport breakpoint': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 500, height: 720 });
    await mount('app-shell-inspector-header');
    await page.addStyleTag({
      content:
        '[data-title-hidden] [data-testid="inspector-heading"], [data-title-hidden][data-testid="inspector-heading"] {display:none} @media (max-width: 440px) { [data-testid="inspector-heading"] {display:none} }',
    });
    await page.getByRole('button', { name: 'Параметры инспектора', exact: true }).press('Enter');
    const heading = page.getByTestId('inspector-heading');
    await assertFocused(heading);
    const sheet = page.getByRole('dialog', { name: 'Параметры инспектора', exact: true });
    const aside = page.locator('dialog[open] aside').filter({ has: heading });
    await aside.evaluate((node) => {
      node.inert = true;
    });
    const close = sheet.getByRole('button', { name: 'Закрыть инспектор' });
    await close.waitFor();
    assert.ok((await getBox(close)).y < (await getBox(aside)).y);
    await aside.evaluate((node) => {
      node.inert = false;
    });
    await page.getByRole('dialog', { name: 'Filters', exact: true }).waitFor();
    await heading.focus();
    for (const target of [heading, page.getByTestId('shell')]) {
      await target.evaluate((node) => node.toggleAttribute('data-title-hidden', true));
      await sheet.waitFor();
      await assertFocused(sheet.locator(':scope > div'));
      await target.evaluate((node) => node.removeAttribute('data-title-hidden'));
      await page.getByRole('dialog', { name: 'Filters', exact: true }).waitFor();
      await heading.focus();
    }
    await page.setViewportSize({ width: 390, height: 720 });
    await sheet.waitFor();
    await page.keyboard.press('Tab');
    await assertFocused(sheet.getByRole('button', { name: 'Закрыть инспектор' }));
  },

  'Compact inspector names its own header and focuses it before any action or editor': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await mount('app-shell-inspector-header', { direction: 'rtl', textScale: 120 });
    const trigger = page.getByRole('button', { name: 'Параметры инспектора', exact: true });
    await trigger.evaluate((button) => {
      window.inspectorFocus = [];
      button.ownerDocument.addEventListener('focusin', (event) => {
        if (event.target.closest('dialog[open]')) {
          window.inspectorFocus.push(
            event.target.getAttribute('data-testid') ?? event.target.getAttribute('name'),
          );
        }
      });
    });
    await trigger.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
    const heading = sheet.getByRole('heading', { name: 'Filters', exact: true, level: 3 });
    const close = sheet.getByRole('button', { name: 'Закрыть инспектор', exact: true });
    await assertFocused(heading);
    assert.deepEqual(await page.evaluate(() => window.inspectorFocus), ['inspector-heading']);
    assert.equal(await close.count(), 1);
    assert.equal(await sheet.locator('.unica-app-shell-sheet-header:visible').count(), 0);
    assert.ok(
      await close.evaluate((node) =>
        node
          .closest('.unica-app-shell-aside-header')
          .contains(node.ownerDocument.querySelector('[data-testid="inspector-heading"]')),
      ),
    );
    await page.keyboard.press('Tab');
    await assertFocused(close);
    await page.keyboard.press('Tab');
    await assertFocused(sheet.getByRole('button', { name: 'Inspector help' }));
    await page.keyboard.press('Shift+Tab');
    await assertFocused(close);
    const draft = sheet.getByRole('textbox', { name: 'Draft' });
    await draft.fill('Correction');
    await page.getByTestId('translate-title').evaluate((node) => node.click());
    const translated = page.getByRole('dialog', {
      name: 'Параметры фильтрации документов',
      exact: true,
    });
    await translated.waitFor();
    const translatedDraft = translated.getByRole('textbox', { name: 'Draft' });
    await assertFocused(translatedDraft);
    assert.equal(await translatedDraft.inputValue(), 'Correction');
    await translated.getByRole('heading', { name: 'Параметры фильтрации документов' }).focus();
    await page.getByTestId('show-empty').evaluate((node) => node.click());
    const fallback = page.getByRole('dialog', { name: 'Параметры инспектора', exact: true });
    await assertFocused(fallback.locator(':scope > div'));
    await page.keyboard.press('Tab');
    await assertFocused(fallback.getByRole('button', { name: 'Закрыть инспектор' }));
    await page.keyboard.press('Escape');
    await assertFocused(trigger);
  },

  'Compact inspector retains interactive title controls and falls back for arbitrary or ambiguous slots':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 390, height: 720 });
      await mount('app-shell-inspector-header');
      const trigger = page.getByRole('button', { name: 'Параметры инспектора', exact: true });
      const sheet = page.getByRole('dialog', { name: 'Параметры инспектора', exact: true });
      const close = sheet.getByRole('button', { name: 'Закрыть инспектор', exact: true });
      await page.getByRole('button', { name: 'Show tabs' }).click();
      await trigger.press('Enter');
      await assertFocused(sheet.locator(':scope > div'));
      assert.equal(await close.count(), 1);
      assert.equal(await sheet.locator('.unica-app-shell-sheet-header:visible').count(), 0);
      await page.keyboard.press('Tab');
      await assertFocused(close);
      await page.keyboard.press('Tab');
      await assertFocused(sheet.getByRole('button', { name: 'Inspector help' }));
      await page.keyboard.press('Tab');
      await assertFocused(sheet.getByRole('tab', { name: 'Filters' }));
      await page.keyboard.press('ArrowRight');
      const results = sheet.getByRole('tab', { name: 'Results' });
      await assertFocused(results);
      const hint = page.locator('[role="tooltip"]:popover-open', { hasText: 'Results' });
      await hint.waitFor();
      await page.keyboard.press('Escape');
      await hint.waitFor({ state: 'hidden' });
      await assertFocused(results);
      await page.keyboard.press('Escape');
      await sheet.waitFor({ state: 'hidden' });
      await trigger.and(page.locator(':focus')).waitFor();
      await assertFocused(trigger);
      for (const kind of ['custom', 'multiple', 'disabled', 'collapsed']) {
        await page.getByRole('button', { name: `Show ${kind}` }).click();
        await trigger.press('Enter');
        await assertFocused(sheet.getByRole('heading', { name: 'Параметры инспектора' }));
        assert.equal(await close.count(), 1);
        assert.equal(await sheet.locator('.unica-app-shell-sheet-header:visible').count(), 1);
        await page.keyboard.press('Tab');
        await assertFocused(close);
        await close.press('Enter');
        await sheet.waitFor({ state: 'hidden' });
        await assertFocused(trigger);
      }
    },

  'Compact inspector keeps graphical titles visible and uses their native accessible names':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 390, height: 720 });
      await mount('app-shell-inspector-header');
      const localizedName = 'Параметры инспектора';
      const trigger = page.getByRole('button', { name: localizedName, exact: true });
      const accessibility = await page.context().newCDPSession(page);

      try {
        for (const kind of ['image', 'graphic', 'svg-title']) {
          await page.getByTestId(`show-${kind}`).click();
          await trigger.press('Enter');
          const sheet = page.getByRole('dialog', { name: 'Filters', exact: true });
          await assertFocused(sheet.getByRole('heading', { name: 'Filters', exact: true }));
          await assertNativeDialogName(accessibility, 'Filters');
          assert.ok(await sheet.getByTestId('inspector-title-graphic').isVisible());
          await page.keyboard.press('Tab');
          const close = sheet.getByRole('button', { name: 'Закрыть инспектор', exact: true });
          await assertFocused(close);
          assert.equal(await close.count(), 1);
          await sheet.getByRole('textbox', { name: 'Draft' }).focus();
          await page.getByTestId('clear-title-name').evaluate((node) => node.click());
          const renamed = page.getByRole('dialog', { name: localizedName, exact: true });
          await assertFocused(renamed.getByRole('textbox', { name: 'Draft' }));
          await assertNativeDialogName(accessibility, localizedName);
          assert.ok(await renamed.getByTestId('inspector-title-graphic').isVisible());
          await page.keyboard.press('Escape');
          await renamed.waitFor({ state: 'hidden' });
          await trigger.and(page.locator(':focus')).waitFor();
        }
      } finally {
        await accessibility.detach();
      }
    },

  'Compact inspector uses a graphic label inside the sheet and falls back beyond the sheet':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 390, height: 720 });
      await mount('app-shell-inspector-header');
      const localizedName = 'Параметры инспектора';
      const trigger = page.getByRole('button', { name: localizedName, exact: true });
      const sheet = page.locator('dialog[open]');
      const close = sheet.getByRole('button', { name: 'Закрыть инспектор', exact: true });
      const graphic = sheet.getByTestId('inspector-title-graphic');
      const draft = sheet.getByRole('textbox', { name: 'Draft' });
      const accessibility = await page.context().newCDPSession(page);
      async function expectName(name) {
        await sheet.and(page.getByRole('dialog', { name, exact: true })).waitFor();
        await assertNativeDialogName(accessibility, name);
        assert.ok(await graphic.isVisible());
      }

      try {
        await page.getByTestId('show-body-reference').click();
        await trigger.press('Enter');
        await expectName('Filters');
        await assertFocused(sheet.getByTestId('inspector-heading'));
        await page.keyboard.press('Tab');
        await assertFocused(close);
        await draft.focus();
        await page.getByTestId('clear-title-name').evaluate((node) => node.click());
        await expectName(localizedName);
        await assertFocused(draft);
        await page.getByTestId('translate-title').evaluate((node) => node.click());
        await expectName('Параметры фильтрации документов');
        await assertFocused(draft);
        const bodyLabel = sheet.getByTestId('body-title-label');
        await bodyLabel.evaluate((node) => {
          node.inert = true;
        });
        await expectName(localizedName);
        await bodyLabel.evaluate((node) => {
          node.inert = false;
        });
        await expectName('Параметры фильтрации документов');
        await bodyLabel.evaluate((node) => {
          node.id += '-changed';
        });
        await expectName(localizedName);
        await assertFocused(draft);
        await page.keyboard.press('Escape');
        await sheet.waitFor({ state: 'hidden' });
        await trigger.and(page.locator(':focus')).waitFor();

        await page.getByTestId('show-external-reference').click();
        await trigger.press('Enter');
        await expectName(localizedName);
        await assertFocused(sheet.locator(':scope > div'));
        await page.keyboard.press('Tab');
        await assertFocused(close);
        await close.press('Enter');
        await sheet.waitFor({ state: 'hidden' });
        await trigger.and(page.locator(':focus')).waitFor();

        for (const [kind, name, fallback] of [
          ['body-aria-label', 'Filters', 'Fallback for icon'],
          ['body-svg-title', 'Filters', 'Fallback from SVG title'],
          ['text-reference', 'Workspace filters'],
          ['heading-reference', 'Document inspector heading'],
          ['heading-idref', 'Document inspector heading'],
        ]) {
          await page.getByTestId(`show-${kind}`).click();
          await trigger.press('Enter');
          await graphic.waitFor();
          await assertNativeDialogName(accessibility, name);
          await assertFocused(sheet.getByTestId('inspector-heading'));
          if (fallback) {
            await page.getByTestId('clear-title-name').evaluate((node) => node.click());
            await expectName(fallback);
            await assertFocused(sheet.getByTestId('inspector-heading'));
          }
          if (kind === 'heading-idref') {
            assert.ok(await sheet.getByRole('img', { name: 'Filters' }).isVisible());
            const headingLabel = sheet.getByTestId('heading-title-label');
            await headingLabel.evaluate((node) => {
              node.textContent = '';
            });
            await expectName('Filters');
            await assertFocused(sheet.getByTestId('inspector-heading'));
            await headingLabel.evaluate((node) => {
              node.setAttribute('aria-label', 'Document inspector heading');
            });
            await assertNativeDialogName(accessibility, 'Document inspector heading');
            await assertFocused(sheet.getByTestId('inspector-heading'));
            await headingLabel.evaluate((node) => {
              node.removeAttribute('aria-label');
              node.hidden = false;
              const hiddenText = node.ownerDocument.createElement('span');
              hiddenText.hidden = true;
              hiddenText.textContent = 'Inactive draft';
              node.replaceChildren(hiddenText);
            });
            await expectName('Filters');
            await assertFocused(sheet.getByTestId('inspector-heading'));
            await page.keyboard.press('Escape');
            await sheet.waitFor({ state: 'hidden' });
            await trigger.press('Enter');
            await expectName('Filters');
            await assertFocused(sheet.getByTestId('inspector-heading'));
            await headingLabel.evaluate((node) => {
              node.hidden = true;
              node.textContent = 'Document inspector heading';
            });
            await expectName('Document inspector heading');
            await assertFocused(sheet.getByTestId('inspector-heading'));
            await graphic.evaluate((node) => node.removeAttribute('aria-labelledby'));
            await headingLabel.evaluate((node) => {
              node.textContent = '';
            });
            await expectName(localizedName);
            await assertFocused(sheet.locator(':scope > div'));
            await headingLabel.evaluate((node) => {
              node.textContent = 'Document inspector heading';
            });
            await expectName('Document inspector heading');
            await assertFocused(sheet.locator(':scope > div'));
          }
          await page.keyboard.press('Escape');
          await sheet.waitFor({ state: 'hidden' });
          await trigger.and(page.locator(':focus')).waitFor();
        }
        await trigger.press('Enter');
        await expectName('Document inspector heading');
        await assertFocused(sheet.getByTestId('inspector-heading'));
        await page.keyboard.press('Escape');
        await sheet.waitFor({ state: 'hidden' });
        await trigger.and(page.locator(':focus')).waitFor();
      } finally {
        await accessibility.detach();
      }
    },

  'Scaled AppShell dock handles follow the pointer in both reading directions': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1800, height: 720 });
    for (const direction of ['ltr', 'rtl']) {
      for (const [property, scale] of [
        ['zoom', 0.375],
        ['scale', 1.5],
      ]) {
        await mount('app-shell-dock-geometry', { direction, reducedMotion: 'reduce' });
        await page.locator('.unica-app-shell').evaluate(
          (node, { property, scale, direction }) => {
            node.style.transformOrigin = direction === 'rtl' ? 'right top' : 'left top';
            node.style.setProperty(property, String(scale));
          },
          { property, scale, direction },
        );
        for (const side of ['navigation', 'inspector']) {
          const handle = page.getByRole('separator', { name: 'Resize ' + side });
          const before = await getBox(handle);
          const width = Number(await handle.getAttribute('aria-valuenow'));
          const x = before.x + before.width / 2;
          const y = before.y + before.height / 2;
          const delta = (side === 'navigation') === (direction === 'ltr') ? 24 : -24;
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x + delta, y);
          await page.mouse.up();

          const expected = String(width + Math.round(24 / scale));
          await assertBox(handle, { x: before.x + delta }, { tolerance: 1 });
          assert.equal(await handle.getAttribute('aria-valuenow'), expected);
          assert.equal(await page.getByTestId('proposal').textContent(), expected);
          assert.equal(await page.getByTestId('commit').textContent(), expected);
        }
      }
    }
  },

  'AppShell dock geometry shares CSS defaults, gesture bounds and the remaining canvas budget':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('app-shell-dock-geometry');
      const stage = page.getByTestId('stage');
      const inspector = stage.locator(
        '[data-unica-app-shell-side="inspector"] > .unica-app-shell-dock',
      );
      const inspectorHandle = page.getByRole('separator', { name: 'Resize inspector' });
      const navHandle = page.getByRole('separator', { name: 'Resize navigation' });
      const canvas = stage.locator('.unica-app-shell-canvas');
      const setCssWidth = async (value) => {
        await stage.evaluate((element, width) => {
          element.style.setProperty('--app-shell-inspector-width', width);
        }, value);
      };
      const expectInspector = async (width) => {
        await page.waitForFunction(
          (width) =>
            document
              .querySelector('[data-unica-app-shell-side="inspector"] > .unica-app-shell-dock')
              ?.getBoundingClientRect().width === width,
          width,
        );
        assert.equal(await inspectorHandle.getAttribute('aria-valuenow'), String(width));
      };

      // The factory 296px and a CSS length are both subject to the 360px minimum.
      await expectInspector(360);
      await stage.evaluate((node) => {
        node.style.fontSize = '20px';
      });
      await setCssWidth('calc(20em + 12px)');
      await expectInspector(412);
      await inspectorHandle.press('ArrowLeft');
      await expectInspector(428);
      await setCssWidth('40%');
      await inspectorHandle.dblclick();
      await expectInspector(440);

      // A fixed neighbor still consumes space. End and a pointer drag use its actual CSS width.
      await page.getByRole('button', { name: 'Toggle inspector resizing' }).click();
      await inspectorHandle.waitFor({ state: 'detached' });
      await setCssWidth('calc(40% + 40px)');
      await page.waitForFunction(
        () =>
          document
            .querySelector('[aria-label="Resize navigation"]')
            ?.getAttribute('aria-valuemax') === '380',
      );
      await navHandle.press('End');
      assert.equal(await navHandle.getAttribute('aria-valuenow'), '380');
      assert.equal((await getBox(inspector)).width, 480);
      assert.equal((await getBox(canvas)).width, 240);

      await navHandle.press('Home');
      const handle = await getBox(navHandle);
      await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
      await page.mouse.down();
      await page.mouse.move(handle.x + 450, handle.y + handle.height / 2);
      await page.mouse.up();
      assert.equal(await navHandle.getAttribute('aria-valuenow'), '380');
      assert.equal((await getBox(canvas)).width, 240);

      // The shell remains wide at 1100px, but both preferred dock widths no longer fit.
      await page.getByRole('button', { name: 'Toggle inspector resizing' }).click();
      const shell = page.locator('.unica-app-shell');
      await shell.evaluate((el) => {
        el.style.inlineSize = '1500px';
      });
      await setCssWidth('480px');
      await page.waitForFunction(
        () =>
          document
            .querySelector('[aria-label="Resize navigation"]')
            ?.getAttribute('aria-valuemax') === '550',
      );
      await navHandle.press('End');
      assert.equal(await navHandle.getAttribute('aria-valuenow'), '550');
      await shell.evaluate((el) => {
        el.style.inlineSize = '1100px';
      });
      await page.waitForFunction(() => {
        const handle = document.querySelector('[aria-label="Resize navigation"]');
        return (
          handle &&
          Number(handle.getAttribute('aria-valuenow')) < 550 &&
          handle.getAttribute('aria-valuenow') === handle.getAttribute('aria-valuemax')
        );
      });
      const clamped = await navHandle.getAttribute('aria-valuenow');
      await navHandle.press('End');
      assert.equal(await navHandle.getAttribute('aria-valuenow'), clamped);
    },

  'Adaptive docks honor the physical limits of the separator and persist the accepted width':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 800 });
      await page.addInitScript(() => {
        for (const [side, learned] of [
          ['navigation', 432],
          ['inspector', 468],
        ]) {
          const bucket = {
            size: 320,
            samples: Array(4).fill(learned),
            snapPoint: learned,
            lastSampleAt: Date.now(),
            updatedAt: Date.now(),
          };
          localStorage.setItem(
            'unica:panel:' + side,
            JSON.stringify({ version: 1, buckets: { 'vp-1440': bucket } }),
          );
        }
      });
      for (const [side, direction, edge, snap] of [
        ['navigation', 'ltr', 440, 432],
        ['inspector', 'rtl', 460, 460],
      ]) {
        await mount('app-shell-adaptive-dock', { direction, reducedMotion: 'reduce' });
        if (side === 'inspector') {
          await page.getByRole('button', { name: 'Use Inspector only' }).click();
        }
        const handle = page.getByRole('separator', { name: 'Resize ' + side });
        const dock = page.locator(`[data-unica-app-shell-side="${side}"] > .unica-app-shell-dock`);
        await page.waitForFunction(
          ([selector, size]) =>
            document.querySelector(selector)?.getAttribute('aria-valuemax') === String(size),
          [`[data-unica-app-shell-resize-side="${side}"]`, edge],
        );
        const box = await getBox(handle);
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        const start = Number(await handle.getAttribute('aria-valuenow'));
        // Navigation in LTR and Inspector in RTL both grow towards the right.
        async function move(width, expected) {
          await page.mouse.move(x + width - start, y);
          await page.waitForFunction(
            ([selector, size]) =>
              document.querySelector(selector)?.getAttribute('aria-valuenow') === String(size),
            [`[data-unica-app-shell-resize-side="${side}"]`, expected],
          );
          assert.equal((await getBox(dock)).width, expected);
        }
        await page.mouse.move(x, y);
        await page.mouse.down();
        await move(edge - 1, snap);
        await move(edge, edge);
        await move(edge - 1, edge - 1);
        await move(edge - 24, edge - 24);
        await move(edge - 1, snap);
        await move(edge + 20, edge);
        await page.mouse.up();
        assert.equal(await page.getByTestId('commit').textContent(), `${edge}/240/${edge}`);
        const saved = await page.evaluate(
          (side) => JSON.parse(localStorage.getItem('unica:panel:' + side)).buckets['vp-1440'].size,
          side,
        );
        assert.equal(saved, edge);
      }
    },

  'Adaptive dock commits the published width when pointermove and pointerup share a task': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await mount('app-shell-adaptive-dock');
    await page.getByRole('button', { name: 'Round width' }).click();
    const handle = page.getByRole('separator', { name: 'Resize navigation' });
    await handle.evaluate((el) => {
      for (const type of ['pointerdown', 'pointermove', 'pointerup']) {
        el.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            button: 0,
            pointerId: 5,
            clientX: type === 'pointerdown' ? 320 : 363,
          }),
        );
      }
    });
    await page.waitForFunction(
      () => !!document.querySelector('[data-testid="commit"]')?.textContent,
    );
    assert.equal(await handle.getAttribute('aria-valuenow'), '360');
    assert.equal(await page.getByTestId('commit').textContent(), '360/240/440');
    const saved = await page.evaluate(
      () => JSON.parse(localStorage.getItem('unica:panel:navigation')).buckets['vp-1440'].size,
    );
    assert.equal(saved, 360);
  },

  'AppShell resizes from the fitted dock widths on both sides and honors controlled decisions':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1550, height: 720 });
      await mount('app-shell-dock-geometry');
      const stage = page.getByTestId('stage');
      const shell = page.locator('.unica-app-shell');
      const nav = page.getByRole('separator', { name: 'Resize navigation' });
      const inspector = page.getByRole('separator', { name: 'Resize inspector' });
      const widths = async () => [
        Number(await nav.getAttribute('aria-valuenow')),
        Number(await inspector.getAttribute('aria-valuenow')),
      ];
      async function resizeFrame(width) {
        await shell.evaluate(async (el, size) => {
          el.style.inlineSize = size + 'px';
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
        }, width);
      }
      async function drag(handle, delta) {
        const { x, y, width, height } = await getBox(handle);
        const start = x + width / 2;
        await page.mouse.move(start, y + height / 2);
        await page.mouse.down();
        await page.mouse.move(start + delta, y + height / 2);
        await page.mouse.up();
      }
      async function constrainDocks() {
        await resizeFrame(1500);
        await stage.evaluate((el) => el.style.setProperty('--app-shell-inspector-width', '480px'));
        await inspector.dblclick();
        await nav.press('End');
        await resizeFrame(1100);
        assert.deepEqual(await widths(), [423, 437]);
      }

      await constrainDocks();
      await nav.press('ArrowLeft');
      assert.deepEqual(await widths(), [407, 437]);
      assert.equal(await page.getByTestId('proposal').textContent(), '407');
      assert.equal(await page.getByTestId('commit').textContent(), '407');
      await resizeFrame(1500);
      assert.deepEqual(await widths(), [407, 480]);

      await constrainDocks();
      await drag(nav, -1);
      assert.deepEqual(await widths(), [422, 437]);
      assert.equal(await page.getByTestId('commit').textContent(), '422');

      await constrainDocks();
      await drag(inspector, 1);
      assert.deepEqual(await widths(), [423, 436]);
      await inspector.press('ArrowRight');
      assert.deepEqual(await widths(), [423, 420]);
      await resizeFrame(1500);
      assert.deepEqual(await widths(), [550, 420]);

      // The untouched preference is reconsidered when the peer or the presentation changes.
      await constrainDocks();
      await nav.press('ArrowLeft');
      await stage.evaluate((el) => el.style.setProperty('--app-shell-inspector-width', '400px'));
      await resizeFrame(1100);
      assert.deepEqual(await widths(), [407, 400]);
      await stage.evaluate((el) => el.style.setProperty('--app-shell-inspector-width', '480px'));
      await resizeFrame(1100);
      assert.deepEqual(await widths(), [390, 470]);
      await constrainDocks();
      await nav.press('ArrowLeft');
      await page.getByRole('button', { name: 'Hide inspector' }).click();
      await page.getByRole('button', { name: 'Show inspector' }).click();
      assert.deepEqual(await widths(), [390, 470]);

      await page.getByRole('button', { name: 'Control navigation' }).click();
      await constrainDocks();
      await nav.press('ArrowLeft');
      assert.equal(await page.getByTestId('proposal').textContent(), '407');
      assert.equal(await page.getByTestId('commit').textContent(), '407');
      assert.deepEqual(await widths(), [423, 437]);
      await page.getByRole('button', { name: 'Round navigation widths' }).click();
      await nav.press('ArrowLeft');
      assert.deepEqual(await widths(), [400, 437]);
      await drag(nav, 13);
      assert.equal(await page.getByTestId('proposal').textContent(), '413');
      assert.equal(await page.getByTestId('commit').textContent(), '410');
      assert.deepEqual(await widths(), [410, 437]);
    },

  'AppShell resets either dock against its displayed peer and restores the preferred default when space returns':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1550, height: 720 });
      await mount('app-shell-dock-geometry');
      const stage = page.getByTestId('stage');
      const shell = page.locator('.unica-app-shell');
      const nav = page.getByRole('separator', { name: 'Resize navigation' });
      const inspector = page.getByRole('separator', { name: 'Resize inspector' });
      async function setLength(element, property, value) {
        await element.evaluate(
          async (el, [property, value]) => {
            el.style.setProperty(property, value);
            await new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            );
          },
          [property, value],
        );
      }
      async function expectWidths(navigationWidth, inspectorWidth) {
        for (const [side, handle, width] of [
          ['navigation', nav, navigationWidth],
          ['inspector', inspector, inspectorWidth],
        ]) {
          const dock = stage.locator(
            `[data-unica-app-shell-side="${side}"] > .unica-app-shell-dock`,
          );
          assert.equal((await getBox(dock)).width, width, side);
          assert.equal(await handle.getAttribute('aria-valuenow'), String(width), side);
        }
      }
      async function reset(handle, expected) {
        await handle.dblclick();
        assert.equal(await page.getByTestId('proposal').textContent(), String(expected));
        assert.equal(await page.getByTestId('commit').textContent(), String(expected));
      }
      async function drag(handle, delta) {
        const { x, y, width, height } = await getBox(handle);
        const start = x + width / 2;
        await page.mouse.move(start, y + height / 2);
        await page.mouse.down();
        await page.mouse.move(start + delta, y + height / 2);
        await page.mouse.up();
      }

      // CSS defaults above the effective max: both an already-full canvas and partial headroom.
      await setLength(stage, '--app-shell-inspector-width', '480px');
      await inspector.press('Home');
      await nav.press('End');
      await expectWidths(500, 360);
      await reset(inspector, 360);
      await expectWidths(500, 360);
      await drag(nav, -46);
      await expectWidths(454, 360);
      await reset(inspector, 406);
      await expectWidths(454, 406);
      await reset(inspector, 406);
      await expectWidths(454, 406);
      await setLength(shell, 'inline-size', '1500px');
      await expectWidths(454, 480);
      await setLength(stage, '--app-shell-inspector-width', '405px');
      await expectWidths(454, 405);
      await inspector.press('End');
      await reset(inspector, 405);
      await expectWidths(454, 405);

      // Explicit defaults are fitted by the same budget, on either side of the canvas.
      await page.getByRole('button', { name: 'Use explicit dock defaults' }).click();
      await nav.press('Home');
      await inspector.press('End');
      await setLength(shell, 'inline-size', '1100px');
      await reset(nav, 380);
      await expectWidths(380, 480);
      await reset(nav, 380);
      await setLength(shell, 'inline-size', '1500px');
      await expectWidths(550, 480);
      await reset(inspector, 420);
      await expectWidths(550, 420);

      // A controlled owner sees the same bounded request and may decline or transform it.
      await page.getByRole('button', { name: 'Control navigation' }).click();
      await page.getByRole('button', { name: 'Round navigation widths' }).click();
      await nav.press('Home');
      await inspector.press('End');
      await drag(inspector, 7);
      await setLength(shell, 'inline-size', '1100px');
      await page.getByRole('button', { name: 'Keep navigation widths' }).click();
      await reset(nav, 387);
      await expectWidths(200, 473);
      await page.getByRole('button', { name: 'Round navigation widths' }).click();
      await reset(nav, 387);
      await expectWidths(380, 473);
    },

  'Preferences keeps its desktop shortcut cue and its labelled mobile destination': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('app-shell');
    const desktop = page.getByRole('link', { name: 'Preferences', exact: true });
    await desktop.hover();
    const hint = page.locator('[role="tooltip"]:popover-open');
    await hint.waitFor();
    assert.equal(
      await hint.locator('.unica-tooltip-label').textContent(),
      'Preferences & shortcuts',
    );
    assert.equal(await hint.locator('kbd svg').count(), 1);
    assert.equal(await hint.locator('kbd .unica-kbd-face').textContent(), ',');
    const href = await desktop.getAttribute('href');
    assert.equal(new URL(href, page.url()).searchParams.get('item'), '09-user-preferences');
    assert.equal(await page.getByRole('button', { name: 'Notifications, 3 unread' }).count(), 1);

    await page.setViewportSize({ width: 520, height: 720 });
    await hint.waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Navigation', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Navigation' });
    await sheet.getByText('Workspace sections', { exact: true }).click();
    const mobile = sheet.getByRole('link', { name: 'Preferences', exact: true });
    await mobile.hover();
    assert.equal(await mobile.getAttribute('href'), href);
    assert.equal(await sheet.locator('[role="tooltip"]:popover-open').count(), 0);
  },

  'Inspector toggle and glyph keep their coordinates next to a taller canvas header': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const direction of ['ltr', 'rtl']) {
      await mount('app-shell', { theme: 'frost-light', textScale: 120, direction });
      await page.evaluate(() => document.fonts.ready);

      const hide = page.getByRole('button', { name: 'Hide inspector' });
      const show = page.getByRole('button', { name: 'Show inspector' });
      const buttonBox = await getBox(hide);
      const glyphBox = await getBox(hide.locator('svg'));
      const navigation = page.getByRole('button', { name: 'Hide navigation' });
      const isMirrored = (button) =>
        button.locator('svg').evaluate((svg) => getComputedStyle(svg).scale.startsWith('-1'));
      assert.equal(await isMirrored(hide), direction === 'ltr');
      assert.equal(await isMirrored(navigation), direction === 'rtl');

      await hide.focus();
      await page.keyboard.press('Enter');
      await assertFocused(show);
      await assertBox(show, buttonBox);
      await assertBox(show.locator('svg'), glyphBox);
      const divider = await getBox(page.locator('.unica-app-shell-inspector-divider'));
      assert.equal(divider.width, 1);
      assert.equal(divider.height, 16);
      assert.ok(Math.abs(divider.y + divider.height / 2 - buttonBox.y - buttonBox.height / 2) <= 1);

      await page.mouse.click(buttonBox.x + buttonBox.width / 2, buttonBox.y + buttonBox.height / 2);
      await assertFocused(hide);
      await assertBox(hide, buttonBox);
      await assertBox(hide.locator('svg'), glyphBox);
    }
  },

  'The inspector keeps its owner preview and draft across dock and modal layouts': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('app-shell', { theme: 'frost-dark' });
    const owner = page.getByRole('link', { name: 'Owner team' });
    const preview = page.locator('.unica-hover-card:popover-open[data-side]');
    const openDock = page.getByTestId('inspector');
    const trigger = page.getByRole('button', { name: 'Inspector', exact: true });
    const sheet = page.getByRole('dialog', { name: 'Document properties' });

    await owner.hover();
    await preview.waitFor();
    await openDock.waitFor();
    assert.equal(await preview.textContent(), 'Maintains the reference documentation.');
    await page.keyboard.press('Escape');
    await preview.waitFor({ state: 'detached' });
    assert.equal(await openDock.isVisible(), true);
    await page.mouse.move(10, 10);
    await owner.hover();
    await preview.waitFor();

    await page.setViewportSize({ width: 520, height: 720 });
    await preview.waitFor({ state: 'detached' });
    assert.equal(await openDock.isVisible(), false);
    assert.equal(await owner.count(), 0);
    assert.equal(await openDock.locator('xpath=ancestor::dialog').count(), 0);
    await trigger.click();
    await assertFocused(sheet.getByRole('heading', { name: 'Document properties', exact: true }));
    await owner.hover();
    await preview.waitFor();
    await page.keyboard.press('Escape');
    await preview.waitFor({ state: 'detached' });
    assert.equal(await sheet.isVisible(), true);
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
    assert.equal(await openDock.isVisible(), false);
    await assertFocused(trigger);

    await trigger.click();
    await sheet.getByRole('textbox', { name: 'Reference' }).fill('RS-105');
    await page.setViewportSize({ width: 1280, height: 720 });
    await sheet.waitFor({ state: 'hidden' });
    await openDock.waitFor();
    await assertFocused(page.getByRole('region', { name: 'Workspace canvas' }));
    assert.equal(await page.getByRole('textbox', { name: 'Reference' }).inputValue(), 'RS-105');
    await owner.hover();
    await preview.waitFor();
  },

  'The L-shaped corner keeps its concentric seam and four elevations across all six themes':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await mount('app-shell');
      for (const theme of themes) {
        const direction = theme.endsWith('light') ? 'ltr' : 'rtl';
        await page.evaluate(
          ({ theme, direction }) => {
            document.documentElement.dataset.theme = theme;
            document.documentElement.dir = direction;
          },
          { theme, direction },
        );
        await assertElevations(page, theme);
        const stage = page.getByTestId('stage');
        const square = theme.startsWith('pixel');
        assert.equal(
          await stage.evaluate((node) => getComputedStyle(node).borderStartStartRadius),
          square ? '0px' : '14px',
        );
        assert.equal(
          await page
            .getByTestId('navigation')
            .evaluate((node) => getComputedStyle(node).borderStartStartRadius),
          square ? '0px' : '13px',
        );
        const open = await stageCorner(page, stage, direction);
        assert.equal(open.painted, square ? open.aside : open.shell);
        await page.getByRole('button', { name: 'Hide navigation' }).click();
        await page.waitForFunction(() => {
          const dock = document.querySelector(
            '[data-unica-app-shell-side="navigation"] > .unica-app-shell-dock',
          );
          return dock && dock.getBoundingClientRect().width === 0;
        });
        const closed = await stageCorner(page, stage, direction);
        assert.equal(closed.painted, square ? closed.canvas : closed.shell);
        await page.getByRole('button', { name: 'Show navigation' }).click();
        await page.waitForFunction(() => {
          const dock = document.querySelector(
            '[data-unica-app-shell-side="navigation"] > .unica-app-shell-dock',
          );
          return (
            dock &&
            dock.getBoundingClientRect().width >= 240 &&
            getComputedStyle(dock).opacity === '1'
          );
        });
        assert.deepEqual(await stageCorner(page, stage, direction), open);
      }
    },

  'Overflowing document tabs align with their actions and keep the complete picker usable': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 520, height: 720 });
    for (const direction of ['ltr', 'rtl']) {
      await mount('app-shell', { theme: 'frost-light', textScale: 120, direction });
      await page.evaluate(() => document.fonts.ready);
      const picker = page.getByRole('button', { name: 'All open documents' });
      const add = page.getByRole('button', { name: 'Open another document' });
      const viewport = page.locator('.unica-document-tabs-scroll');
      await picker.waitFor();
      assert.deepEqual(
        await viewport.evaluate((element) => ({
          overflow: element.scrollWidth > element.clientWidth,
          gutter: element.offsetHeight - element.clientHeight,
        })),
        { overflow: true, gutter: 0 },
      );
      const tab = page.getByRole('button', { name: 'Platform architecture' });
      const [tabBox, pickerBox, addBox] = await Promise.all([tab, picker, add].map(getBox));
      const center = (box) => box.y + box.height / 2;
      assert.equal(center(tabBox), center(pickerBox));
      assert.equal(center(tabBox), center(addBox));

      await picker.click();
      const list = page.getByRole('region', { name: 'All open documents' });
      assert.equal(await list.getByRole('button').count(), 6);
      await list.getByRole('button', { name: 'Field observations' }).click();
      const current = page.getByRole('button', { name: 'Field observations' });
      await assertFocused(current);
      assert.equal(await current.getAttribute('aria-current'), 'page');
      const visible = await getBox(viewport);
      const selected = await getBox(current);
      assert.ok(
        selected.x >= visible.x && selected.x + selected.width <= visible.x + visible.width,
      );
    }
  },

  'Account opens a named native popover on the shared overlay surface': async ({ page, mount }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('app-shell', { theme: 'frost-light' });
    const account = page.getByRole('button', { name: 'Account', exact: true });
    await account.click();
    const details = page.getByRole('dialog', { name: 'Account details' });
    await details.waitFor();
    assert.equal(await details.getAttribute('popover'), 'auto');
    assert.equal(await details.getAttribute('data-surface'), 'overlay');
    const close = details.getByRole('button', { name: 'Close popover' });
    const [panelBox, labelBox, closeBox] = await Promise.all(
      [details, details.getByText('Platform engineer'), close].map(getBox),
    );
    assert.ok(panelBox.width < 288);
    assert.ok(labelBox.x + labelBox.width <= closeBox.x);
    assert.ok(
      labelBox.y < closeBox.y + closeBox.height && closeBox.y < labelBox.y + labelBox.height,
    );
    await close.click();
    await details.waitFor({ state: 'hidden' });
    await assertFocused(account);
    await account.click();
    await details.waitFor();
    await account.click();
    await details.waitFor({ state: 'hidden' });
  },

  'Account keeps one avatar trigger and returns focus through the two compact layers': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await mount('app-shell', { direction: 'rtl', reducedMotion: 'reduce' });
    const account = page.getByRole('button', { name: 'Account', exact: true });
    const avatar = account.getByText('PE', { exact: true });
    await assertBox(account, { width: 36, height: 36 });
    await assertBox(account.locator('[data-unica-avatar-size="xs"]'), { width: 24, height: 24 });
    assert.ok(await avatar.isVisible());
    await account.hover();
    await page.locator('[role="tooltip"]:popover-open').filter({ hasText: 'Account' }).waitFor();

    await page.setViewportSize({ width: 390, height: 720 });
    const opener = page.getByRole('button', { name: 'Navigation', exact: true });
    await opener.click();
    const sheet = page.getByRole('dialog', { name: 'Navigation' });
    await sheet.getByText('Workspace sections', { exact: true }).click();
    const trigger = sheet.getByRole('button', { name: 'Account', exact: true });
    await assertBox(trigger.locator('[data-unica-avatar-size="xs"]'), { width: 24, height: 24 });
    assert.ok(await trigger.getByText('PE', { exact: true }).isVisible());
    await trigger.focus();
    await page.keyboard.press('Enter');
    const details = page.getByRole('dialog', { name: 'Account details' });
    await details.waitFor();
    assert.equal(await sheet.locator('[role="tooltip"]:popover-open').count(), 0);
    await page.keyboard.press('Escape');
    await details.waitFor({ state: 'hidden' });
    assert.ok(await sheet.isVisible());
    await assertFocused(trigger);
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
    await assertFocused(opener);
  },

  'Both server-rendered shells hydrate in place with unique landmarks, IDREFs and form owners':
    async ({ page, mount, renderFixture }) => {
      const markup = await renderFixture('app-shell-ssr');
      await page.setViewportSize({ width: 1440, height: 900 });
      await mount('app-shell-hydration');
      const root = page.getByTestId('ssr-root');
      await root.evaluate((container, html) => {
        // The fixture harness wraps its contents in main. Mount this native page at body level
        // so banner and main have the same accessibility mapping as a standalone application.
        document.body.append(container);
        container.innerHTML = html;
      }, markup);
      const field = root.getByRole('textbox', { name: 'Title' });
      const original = await field.elementHandle();
      await field.fill('Edited before hydration');
      const canvas = root.getByRole('main');
      const alternate = root.getByRole('region', { name: 'Secondary canvas' });
      const links = root.getByRole('link', { name: 'Skip to content' });
      assert.deepEqual(
        await links.evaluateAll((nodes) => nodes.map((node) => node.hash.slice(1))),
        [await canvas.getAttribute('id'), await alternate.getAttribute('id')],
      );
      assert.equal(await root.getByRole('banner').count(), 1);
      assert.ok(await root.getByRole('button', { name: 'Hide inspector' }).isVisible());
      assert.equal(await root.getByRole('button', { name: 'Inspector', exact: true }).count(), 0);
      assert.equal(
        await root.getByRole('button', { name: 'Hide navigation', exact: true }).count(),
        0,
      );
      assert.equal(await root.getByText('Recent work', { exact: true }).isVisible(), false);
      assert.ok(await root.getByRole('button', { name: 'Navigation', exact: true }).isVisible());
      const archive = root.getByTestId('secondary-shell');
      const idField = archive.locator('input[name="archiveId"]');
      const originalId = await idField.elementHandle();
      await assertServerSlots(archive);
      assert.equal(
        await archive.getByRole('button', { name: 'Inspector', exact: true }).count(),
        0,
      );
      const ids = await root.locator('[id]').evaluateAll((nodes) => nodes.map((n) => n.id));
      assert.deepEqual(ids, [...new Set(ids)]);
      await page.getByRole('button', { name: 'Connect workspaces' }).click();
      await root.getByRole('button', { name: 'Hide inspector' }).click();
      await root.getByRole('button', { name: 'Show inspector' }).click();
      assert.ok(
        await field.evaluate(
          (node, previous) => node === previous && node.form.elements.title === node,
          original,
        ),
      );
      assert.equal(await field.inputValue(), 'Edited before hydration');
      await alternate
        .locator('xpath=ancestor::form')
        .getByRole('button', { name: 'Navigation', exact: true })
        .click();
      const sheet = root.getByRole('dialog', { name: 'Navigation' });
      assert.ok(await sheet.evaluate((el) => el.matches(':modal')));
      await page.keyboard.press('Escape');
      const archiveInspector = archive.getByRole('button', { name: 'Inspector', exact: true });
      const details = archive.getByTestId('archive-details');
      assert.equal(await archiveInspector.count(), 0);
      await idField.evaluate((node) => {
        node.type = 'text';
      });
      await archiveInspector.press('Enter');
      assert.ok(await idField.isVisible());
      await idField.evaluate((node) => {
        node.type = 'hidden';
      });
      await archive.getByRole('dialog', { name: 'Inspector' }).waitFor({ state: 'hidden' });
      await archiveInspector.waitFor({ state: 'hidden' });
      assert.deepEqual(
        await idField.evaluate(
          (node, old) => [node === old, new FormData(node.form).getAll('archiveId')],
          originalId,
        ),
        [true, ['A-17']],
      );
      await originalId.dispose();
      await details.evaluate((node) => node.show());
      await archiveInspector.waitFor();
      await details.evaluate((node) => node.close());
      await archiveInspector.waitFor({ state: 'hidden' });
      await links.first().focus();
      await links.first().press('Enter');
      await assertFocused(canvas);
      await original.dispose();
    },

  'Inspector keeps its editor identity, form, selection, scroll and local state through compact and collapsed layouts':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 850 });
      await mount('app-shell');
      const field = page.getByRole('textbox', { name: 'Reference' });
      const original = await field.elementHandle();
      const form = page.getByRole('form', { name: 'Workspace form' });
      const modes = page.getByTestId('modes');
      const canvas = page.getByRole('region', { name: 'Workspace canvas' });
      await field.fill('RS-139-Revision');
      await page.getByRole('button', { name: 'Edits 0' }).click();
      await field.evaluate((node) => node.setSelectionRange(3, 6, 'backward'));
      const scrollBody = await field.evaluateHandle((node) => {
        let parent = node.parentElement;
        while (
          parent &&
          !(
            parent.scrollHeight > parent.clientHeight &&
            /auto|scroll/.test(getComputedStyle(parent).overflowY)
          )
        ) {
          parent = parent.parentElement;
        }
        parent.scrollTop = 90;
        return parent;
      });
      const check = () =>
        original.evaluate((node) => [
          node.isConnected,
          node.form?.elements.namedItem('reference') === node,
          node.form ? new FormData(node.form).getAll('reference') : [],
          node.selectionStart,
          node.selectionEnd,
          node.selectionDirection,
        ]);
      const expected = [true, true, ['RS-139-Revision'], 3, 6, 'backward'];
      assert.deepEqual(await check(), expected);
      await page.getByRole('button', { name: 'Hide inspector' }).click();
      assert.deepEqual(await check(), expected);
      await page.getByRole('button', { name: 'Show inspector' }).click();
      assert.equal(await scrollBody.evaluate((node) => node.scrollTop), 90);
      await field.focus();
      await resizeShell(page, 1099);
      const trigger = page.getByRole('button', { name: 'Inspector', exact: true });
      await assertFocused(trigger);
      await trigger.press('Enter');
      const sheet = page.getByRole('dialog', { name: 'Document properties' });
      assert.equal(await sheet.getAttribute('data-surface'), 'overlay');
      assert.ok(await field.evaluate((node, previous) => node === previous, original));
      assert.deepEqual(await check(), expected);
      await sheet.getByRole('button', { name: 'Edits 1' }).waitFor();
      await resizeShell(page, 1100);
      await sheet.waitFor({ state: 'hidden' });
      await assertFocused(canvas);
      assert.deepEqual(await check(), expected);
      assert.deepEqual(await form.evaluate((node) => new FormData(node).getAll('reference')), [
        'RS-139-Revision',
      ]);
      assert.equal(
        await modes.textContent(),
        'dock-open,dock-collapsed,dock-open,drawer-closed,drawer-open,dock-open',
      );
      await original.dispose();
      await scrollBody.dispose();
    },

  'Workspace navigation commits close the drawer, ordinary input and rejected panel requests keep the current focus':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 840 });
      await mount('app-shell');
      await resizeShell(page, 799);
      const navigation = page.getByRole('button', { name: 'Navigation', exact: true });
      const inspector = page.getByRole('button', { name: 'Inspector', exact: true });
      const sheet = page.getByRole('dialog', { name: 'Navigation' });
      await navigation.press('Enter');
      await assertFocused(sheet.getByRole('heading', { name: 'Navigation', exact: true }));
      await page.keyboard.press('Tab');
      await assertFocused(sheet.getByRole('button', { name: 'Close navigation' }));
      await sheet.getByRole('textbox', { name: 'Filter documents' }).fill('Platform');
      assert.ok(await sheet.evaluate((node) => node.matches(':modal')));
      await sheet.getByRole('button', { name: 'Open reference' }).click();
      await sheet.waitFor({ state: 'hidden' });
      await assertFocused(page.getByRole('region', { name: 'Workspace canvas' }));
      await page.getByRole('button', { name: 'Control panels' }).click();
      await inspector.press('Enter');
      assert.equal(await page.locator('dialog:modal').count(), 0);
      await assertFocused(inspector);
      await page.getByRole('button', { name: 'Request Inspector' }).click();
      const right = page.getByRole('dialog', { name: 'Document properties' });
      await right.waitFor();
      await resizeShell(page, 1100);
      await right.waitFor({ state: 'hidden' });
      const snapshot = await page.getByTestId('requests').textContent();
      await resizeShell(page, 799);
      assert.equal(await right.count(), 0);
      assert.equal(await page.getByTestId('requests').textContent(), snapshot);
      await page.getByRole('button', { name: 'Toggle inspector slot' }).click();
      assert.equal(await inspector.count(), 0);
      await page.getByRole('button', { name: 'Toggle navigation slot' }).click();
      assert.equal(await navigation.count(), 0);
    },

  'A nested confirmation owns focus, its draft and its notification while the shell crosses the docking breakpoint':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 840 });
      await mount('app-shell');
      await resizeShell(page, 1099);
      await page.getByRole('button', { name: 'Inspector', exact: true }).click();
      const sheet = page.getByRole('dialog', { name: 'Document properties', exact: true });
      await page.getByRole('button', { name: 'Confirm publication' }).click();
      const confirmation = page.getByRole('dialog', { name: 'Confirmation' });
      const field = confirmation.getByRole('textbox', { name: 'Justification' });
      await field.fill('Keep draft');
      const original = await field.elementHandle();
      await confirmation.getByRole('button', { name: 'Acknowledge' }).click();
      const receipt = confirmation.getByText('Review received', { exact: true }).first();
      await receipt.waitFor();
      await field.focus();
      for (const width of [1100, 1099, 1100]) {
        await resizeShell(page, width);
        assert.equal(await page.locator('dialog:modal').count(), 2);
        await assertFocused(field);
        assert.equal(await field.inputValue(), 'Keep draft');
        assert.ok(await field.evaluate((node, old) => node === old, original));
        assert.ok(await receipt.isVisible());
      }
      await page.keyboard.press('Escape');
      await confirmation.waitFor({ state: 'hidden' });
      await sheet.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('dialog:modal').count(), 0);
      await page.getByRole('button', { name: 'Hide inspector' }).waitFor();
      await page
        .getByRole('region', { name: 'Workspace canvas' })
        .and(page.locator(':focus'))
        .waitFor();
      assert.notEqual(
        await page.evaluate(() => getComputedStyle(document.documentElement).overflowY),
        'hidden',
      );
      await original.dispose();
    },

  'Crossing the rail breakpoint preserves a surviving navigation target or transfers focus to its replacement':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 840 });
      await mount('app-shell');
      const nav = page.getByRole('button', { name: 'Navigation', exact: true });
      const sheet = page.getByRole('dialog', { name: 'Navigation' });
      await resizeShell(page, 540);
      await page.getByRole('link', { name: 'Preferences', exact: true }).focus();
      await resizeShell(page, 539);
      await assertFocused(nav);
      await nav.press('Enter');
      await sheet.getByRole('textbox', { name: 'Filter documents' }).focus();
      await resizeShell(page, 540);
      await assertFocused(sheet.getByRole('textbox', { name: 'Filter documents' }));
      await resizeShell(page, 539);
      await sheet.getByText('Workspace sections', { exact: true }).click();
      await sheet.getByRole('link', { name: 'Preferences', exact: true }).focus();
      await resizeShell(page, 540);
      await assertFocused(sheet.getByRole('heading', { name: 'Navigation', exact: true }));
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Toggle navigation slot' }).click();
      assert.equal(await nav.count(), 0);
      await resizeShell(page, 539);
      await nav.click();
      await sheet.getByRole('link', { name: 'Preferences', exact: true }).focus();
      await resizeShell(page, 540);
      await sheet.waitFor({ state: 'hidden' });
      await assertFocused(page.getByRole('region', { name: 'Workspace canvas' }));
    },

  'Navigation backdrop requires a primary press and release there while Inspector protects edits':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 840 });
      await mount('app-shell', {
        direction: 'rtl',
        forcedColors: 'active',
        reducedMotion: 'reduce',
      });
      await resizeShell(page, 539);
      for (const [side, dialogName] of [
        ['Navigation', 'Navigation'],
        ['Inspector', 'Document properties'],
      ]) {
        const trigger = page.getByRole('button', { name: side, exact: true });
        await trigger.click();
        const sheet = page.getByRole('dialog', { name: dialogName, exact: true });
        const box = await getBox(sheet);
        const shell = await getBox(page.getByTestId('shell'));
        const gapX = side === 'Navigation' ? shell.x + 2 : shell.x + shell.width - 2;
        if (side === 'Navigation') {
          assert.ok(box.x > gapX);
        } else {
          assert.ok(box.x + box.width < gapX);
        }
        const y = box.y + box.height / 2;
        const surface = sheet.locator(':scope > div').first();
        assert.equal(
          await surface.evaluate((node) => getComputedStyle(node).animationName),
          'none',
        );
        await page.mouse.move(box.x + box.width / 2, y);
        await page.mouse.down();
        await page.mouse.move(gapX, y);
        await page.mouse.up();
        assert.ok(await sheet.evaluate((node) => node.matches(':modal')));
        await page.mouse.click(gapX, y);
        if (side === 'Inspector') {
          assert.ok(await sheet.evaluate((node) => node.matches(':modal')));
          await page.keyboard.press('Escape');
        }
        await sheet.waitFor({ state: 'hidden' });
        await assertFocused(trigger);
      }
    },

  'Canvas scroll ownership, sticky chrome and top-rail actions follow the shell width': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1480, height: 900 });
    await mount('app-shell', { direction: 'rtl', textScale: 120 });
    const shell = page.getByTestId('shell');
    const canvas = page.getByRole('region', { name: 'Workspace canvas' });
    const publish = page.getByRole('button', { name: 'Publish', exact: true });
    const before = await getBox(publish);
    const canvasScroll = () =>
      canvas.evaluate((node) => {
        node.scrollTop = 100;
        return node.scrollTop;
      });
    for (const width of [360, 768, 799, 800, 1280, 1440]) {
      await resizeShell(page, width);
      assert.ok(await shell.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      await publish.press('Enter');
    }
    assert.equal(await page.getByTestId('publications').textContent(), '6');
    assert.equal(await canvasScroll(), 100);
    assert.equal((await getBox(publish)).y, before.y);
    await page.getByRole('button', { name: 'Toggle scroll mode' }).click();
    for (const width of [360, 768, 1280, 1440]) {
      await resizeShell(page, width);
      assert.equal(await canvasScroll(), 0);
      assert.ok(await shell.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight),
      );
    }
  },

  'Responsive workspace keeps its editor and the outside width control when a frame-local modal docks':
    async ({ page, origin }) => {
      await page.setViewportSize({ width: 1600, height: 1000 });
      await page.goto(
        new URL(
          '/?item=app-shell&tab=compositions&block=inspector-form&family=frost&scheme=dark&vp=768&bounds=1',
          origin,
        ).href,
      );
      const frame = page.getByTitle('Inspector validation').contentFrame();
      const inspector = frame.getByRole('button', { name: 'Inspector', exact: true });
      await inspector.waitFor({ timeout: 20000 });
      const label = frame.locator('[data-wb-bounds-label]');
      await label.waitFor();
      assert.equal(await label.count(), 1);
      await inspector.click();
      const sheet = frame.getByRole('dialog', { name: 'Publishing details' });
      assert.ok(await sheet.evaluate((el) => el.matches(':modal')));
      assert.equal(await page.locator('dialog:modal').count(), 0);
      const field = frame.getByRole('textbox', { name: 'Reference code' });
      await field.fill('Frame draft');
      const before = await field.elementHandle();
      const width = page.getByRole('combobox', { name: 'Width', exact: true });
      await width.focus();
      await width.selectOption('1280');
      await sheet.waitFor({ state: 'hidden' });
      const show = frame.getByRole('button', { name: 'Show inspector' });
      await show.waitFor();
      await assertFocused(width);
      await show.press('Enter');
      assert.equal(await field.inputValue(), 'Frame draft');
      assert.ok(await field.evaluate((node, original) => node === original, before));
      await before.dispose();
    },

  'Folio document links navigate the parent workspace from both the strip and its overflow':
    async ({ page, origin }) => {
      await page.setViewportSize({ width: 1440, height: 940 });
      for (const vp of ['1280', '360']) {
        const review = { family: 'pixel', scheme: 'light', vp, scale: '120', dir: 'rtl' };
        const url = new URL('/', origin);
        url.search = new URLSearchParams({
          item: '06-page-properties-drawer',
          ...review,
        }).toString();
        await page.goto(url.href);
        const frame = page.getByTitle('Folio page properties').contentFrame();
        const close = frame.getByRole('button', { name: 'Close document properties' });
        await close.waitFor({ timeout: 20000 });
        await close.click();
        let list = frame.getByRole('navigation', { name: 'Open documents' });
        if (vp === '360') {
          await frame.getByRole('button', { name: 'All open documents' }).click();
          list = frame.getByRole('region', { name: 'All open documents' });
        }
        const adr = list.getByRole('link', { name: /ADR-014 Traffic Draining/ });
        assert.equal(
          await adr.evaluate(
            (el) => el.baseURI !== '' && el.ownerDocument.querySelector('base').target,
          ),
          '_parent',
        );
        await adr.click();
        await page.waitForURL((next) => next.searchParams.get('item') === '05-rich-editor');
        for (const [key, value] of Object.entries(review)) {
          assert.equal(new URL(page.url()).searchParams.get(key), value);
        }
      }
    },

  'Aside navigation keeps its optical gutter and respects explicit body padding in LTR and RTL':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 720 });
      for (const direction of ['ltr', 'rtl']) {
        await mount('app-shell-aside-padding', { direction });
        const aside = page.getByTestId('scroll');
        const panes = page.getByTestId('panes');
        const paneMargin = await panes
          .locator('.unica-nav-list')
          .evaluate((node) => getComputedStyle(node).marginInlineStart);
        assert.equal(paneMargin, '0px');
        for (const [padding, top, left, right] of [
          ['', 12, 16, 16],
          ['0px', 0, 0, 0],
          ['3px', 3, 3, 3],
          ['3px 7px', 3, 7, 7],
          ['3px 7px 5px', 3, 7, 7],
          ['3px 5px 7px 11px', 3, 11, 5],
        ]) {
          const metrics = await aside.evaluate((root, value) => {
            root.style.setProperty('--app-shell-aside-body-padding', value);
            const body = root.querySelector('.unica-app-shell-aside-body');
            const bounds = body.getBoundingClientRect();
            const start = bounds.left + body.clientLeft;
            const end = start + body.clientWidth;
            const header = root
              .querySelector('.unica-app-shell-aside-header')
              .getBoundingClientRect();
            const [nav, tree, section] = body.children;
            function insets(node) {
              const box = node.getBoundingClientRect();
              return [Math.round(box.left - start), Math.round(end - box.right)];
            }
            return {
              overflow: body.scrollWidth - body.clientWidth,
              top: Math.round(nav.getBoundingClientRect().top - header.bottom),
              nav: insets(nav),
              tree: insets(tree),
              section: insets(section),
            };
          }, padding);
          const navInsets = padding ? [left, right] : [8, 8];
          assert.deepEqual(
            metrics,
            { overflow: 0, top, nav: navInsets, tree: navInsets, section: [left, right] },
            direction + ' ' + padding,
          );
          if (padding === '0px') {
            await page.keyboard.press('Tab');
            for (const row of [aside.getByRole('link'), aside.getByRole('treeitem')]) {
              await row.focus();
              assert.ok(
                await row.evaluate((node) => {
                  const style = getComputedStyle(node);
                  return (
                    node.matches(':focus-visible') &&
                    parseFloat(style.outlineWidth) > 0 &&
                    parseFloat(style.outlineOffset) <= -parseFloat(style.outlineWidth)
                  );
                }),
              );
            }
          }
        }
      }
    },

  'Document floating headers lift only when the stage passes the viewport edge': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 640 });
    await mount('app-shell-scroll-lift', { theme: 'frost-dark' });
    await page.getByRole('button', { name: 'Use document scrolling' }).click();
    const stage = page.locator('.unica-app-shell-stage');
    await stage.evaluate((node) => {
      document.documentElement.style.overflowAnchor = 'none';
      const banner = document.createElement('header');
      banner.id = 'workspace-banner';
      banner.style.blockSize = '160px';
      node.closest('.unica-app-shell').before(banner);
    });
    const check = async (scrollY, expected, filtered = expected > 0) => {
      const actual = await stage.evaluate(async (node, destination) => {
        window.scrollTo(0, destination);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const headers = node.querySelectorAll(
          '.unica-app-shell-header, .unica-app-shell-aside-header',
        );
        return Array.from(headers, (header) => [
          Number(getComputedStyle(header).getPropertyValue('--_shell-scroll-lift')),
          getComputedStyle(header).backdropFilter !== 'none',
        ]);
      }, scrollY);
      assert.equal(actual.length, 3);
      for (const header of actual) {
        assert.deepEqual(header, [expected, filtered]);
      }
    };

    await check(40, 0);
    for (const height of [160, 240]) {
      const start = await stage.evaluate((node, nextHeight) => {
        document.querySelector('#workspace-banner').style.blockSize = nextHeight + 'px';
        return window.scrollY + node.getBoundingClientRect().top;
      }, height);
      await check(start, 0);
      await check(start + 14, 0.5);
      await check(start + 42, 1);
      await page.emulateMedia({ forcedColors: 'active' });
      await check(start + 42, 1, false);
      await page.emulateMedia({ forcedColors: 'none' });
      await check(start + 42, 1);
      await check(start + 7, 0.25);
      await check(start - 20, 0);
    }
  },

  'Floating aside headers follow the active scroll owner when compact sheets change height':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 768, height: 640 });
      await mount('app-shell-scroll-lift');
      for (const [name, dialogName] of [
        ['Inspector', 'Properties'],
        ['Navigation', 'Navigation'],
      ]) {
        await page.getByRole('button', { name, exact: true }).click();
        const sheet = page.getByRole('dialog', { name: dialogName, exact: true });
        const surface = sheet.locator('.unica-app-shell-sheet-surface');
        const body = sheet.locator('.unica-app-shell-aside-body');
        const header = sheet.locator('.unica-app-shell-aside-header');
        const liftedHeader = sheet.locator(
          '.unica-app-shell-aside-header[data-unica-app-shell-lifted]',
        );
        const regular = name === 'Inspector';
        const scroll = async (owner, top) => {
          assert.equal(
            await owner.evaluate((node, value) => {
              node.scrollTop = value;
              return node.scrollTop;
            }, top),
            top,
          );
        };
        if (regular) {
          await scroll(body, 36);
          await liftedHeader.waitFor();
          await scroll(body, 0);
          await liftedHeader.waitFor({ state: 'detached' });
        } else {
          await scroll(sheet.getByTestId('pane'), 36);
          assert.equal(
            await header.evaluate((node) => getComputedStyle(node).position),
            'relative',
          );
        }

        if (regular) {
          await page.setViewportSize({ width: 768, height: 150 });
          await page.waitForFunction(() => {
            const panel = document.querySelector('dialog:modal > .unica-app-shell-sheet-surface');
            return panel && panel.getBoundingClientRect().height <= window.innerHeight;
          });
          await scroll(body, 36);
          await liftedHeader.waitFor();
          await scroll(body, 0);
          await liftedHeader.waitFor({ state: 'detached' });
        }
        await page.setViewportSize({ width: 768, height: 120 });
        await sheet.locator('[data-unica-dialog-whole-scroll]').waitFor();
        await scroll(surface, 36);
        await liftedHeader.waitFor();
        assert.equal(await header.evaluate((node) => getComputedStyle(node).position), 'sticky');

        await page.setViewportSize({ width: 768, height: 640 });
        await sheet.locator('[data-unica-dialog-whole-scroll]').waitFor({ state: 'detached' });
        await liftedHeader.waitFor({ state: 'detached' });
        if (regular) {
          await scroll(body, 36);
          await liftedHeader.waitFor();
        } else {
          assert.equal(
            await header.evaluate((node) => getComputedStyle(node).position),
            'relative',
          );
        }
        await page.keyboard.press('Escape');
        await sheet.waitFor({ state: 'hidden' });
      }

      await page.setViewportSize({ width: 1440, height: 640 });
      await page.getByRole('button', { name: 'Use document scrolling' }).click();
      const paneHeader = page.locator(
        '.unica-app-shell-aside[data-unica-app-shell-aside-layout="panes"] > .unica-app-shell-aside-header',
      );
      await page.evaluate(() => window.scrollTo(0, 180));
      await page
        .locator(
          '.unica-app-shell-aside[data-unica-app-shell-aside-layout="panes"] > [data-unica-app-shell-lifted]',
        )
        .waitFor();
      assert.equal(await paneHeader.evaluate((node) => getComputedStyle(node).position), 'sticky');
    },

  'Compact sheets keep their close target accessible on touch and scroll as one surface at low heights':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 768, height: 640 });
      const device = await page.context().newCDPSession(page);
      try {
        await device.send('Emulation.setTouchEmulationEnabled', {
          enabled: true,
          maxTouchPoints: 1,
        });
        await mount('app-shell', { textScale: 120 });
        const trigger = page.getByRole('button', { name: 'Inspector', exact: true });
        const box = await getBox(trigger);
        assert.ok(box.height >= 44);
        await trigger.click();
        const sheet = page.getByRole('dialog', { name: 'Document properties' });
        const close = sheet.getByRole('button', { name: 'Close inspector' });
        const measure = async () => {
          const surface = sheet.locator(':scope > div');
          return surface.evaluate((node) => {
            const field = node.querySelector('[name="reference"]');
            let owner = field.parentElement;
            while (
              owner &&
              !(
                owner.scrollHeight > owner.clientHeight &&
                /auto|scroll/.test(getComputedStyle(owner).overflowY)
              )
            ) {
              owner = owner.parentElement;
            }
            return { surface: owner === node, scroll: owner?.clientHeight ?? 0 };
          });
        };
        assert.ok((await getBox(close)).height >= 44);
        assert.equal((await measure()).surface, false);
        await page.setViewportSize({ width: 768, height: 150 });
        await sheet.locator('[data-unica-dialog-whole-scroll]').waitFor();
        const small = await measure();
        assert.ok(small.surface && small.scroll > 0 && small.scroll <= 150);
        await page.setViewportSize({ width: 768, height: 640 });
        await sheet.locator('[data-unica-dialog-whole-scroll]').waitFor({ state: 'detached' });
        assert.equal((await measure()).surface, false);
        await page.keyboard.press('Escape');
        await assertFocused(trigger);
      } finally {
        await device.detach();
      }
    },

  'Folio rail-only administration exposes named routes in compact Navigation': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 1440, height: 940 });
    const url = new URL(
      '/?item=10-workspace-admin&family=pixel&scheme=dark&vp=360&scale=120&dir=rtl',
      origin,
    );
    await page.goto(url.href);
    const board = page.frameLocator('iframe.folio-workspace-frame');
    const open = board.getByRole('button', { name: 'Navigation', exact: true });
    await open.waitFor({ timeout: 20000 });
    await open.press('Enter');
    const sheet = board.getByRole('dialog', { name: 'Navigation' });
    assert.ok(await sheet.evaluate((el) => el.matches(':modal')));
    assert.equal(await page.locator('dialog:modal').count(), 0);
    assert.equal(await sheet.locator('details > summary').count(), 0);
    const destinations = sheet.getByRole('navigation', { name: 'Workspace sections' });
    await destinations.getByRole('link', { name: 'Documents', exact: true }).press('Enter');
    await page.waitForURL((next) => next.searchParams.get('item') === '03-document-collection');
    for (const key of ['family', 'scheme', 'vp', 'scale', 'dir']) {
      assert.equal(new URL(page.url()).searchParams.get(key), url.searchParams.get(key));
    }
  },

  'A method=dialog form closes the enclosing workspace in dock mode and the compact sheet while editing there':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 840 });
      await mount('app-shell-dialog-form');
      const launch = page.getByRole('button', { name: 'Open workspace' });
      const outer = page.getByRole('dialog', { name: 'Review workspace' });
      const submit = page.getByRole('button', { name: 'Confirm review' });
      await launch.press('Enter');
      const input = page.getByRole('textbox', { name: 'Reason' });
      await input.fill('Approved');
      const original = await input.elementHandle();
      assert.equal(await input.locator('xpath=ancestor::dialog').count(), 1);
      await submit.press('Enter');
      await outer.waitFor({ state: 'hidden' });
      await launch.press('Enter');
      await resizeShell(page, 768);
      const trigger = page.getByRole('button', { name: 'Inspector', exact: true });
      await trigger.click();
      const sheet = page.getByRole('dialog', { name: 'Confirmation', exact: true });
      assert.ok(await input.evaluate((node, before) => node === before, original));
      await sheet.getByRole('button', { name: 'Confirm review' }).press('Enter');
      await sheet.waitFor({ state: 'hidden' });
      assert.ok(await outer.evaluate((node) => node.matches(':modal')));
      await assertFocused(trigger);
      await resizeShell(page, 1100);
      assert.equal(await input.inputValue(), 'Approved');
      await original.dispose();
    },

  'External panel removal restores focus and native dismissal consumes a controlled request exactly once':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 840 });
      await mount('app-shell');
      const slot = page.getByRole('button', { name: 'Toggle inspector slot' });
      const field = page.getByRole('textbox', { name: 'Reference' });
      await field.focus();
      await slot.evaluate((button) => button.click());
      await assertFocused(page.getByRole('region', { name: 'Workspace canvas' }));
      await slot.click();
      await page.getByRole('button', { name: 'Control panels' }).click();
      await resizeShell(page, 768);
      const request = page.getByRole('button', { name: 'Request Inspector' });
      const sheet = page.getByRole('dialog', { name: 'Document properties', exact: true });
      const trigger = page.getByRole('button', { name: 'Inspector', exact: true });
      await request.click();
      await sheet.evaluate((dialog) => dialog.close());
      await sheet.waitFor({ state: 'hidden' });
      await assertFocused(trigger);
      await resizeShell(page, 1100);
      await resizeShell(page, 768);
      assert.equal(await sheet.count(), 0);
      assert.equal(await page.getByTestId('requests').textContent(), '[null]');
      await request.click();
      await request.click();
      await sheet.waitFor();
      await field.focus();
      await slot.evaluate((button) => button.click());
      await sheet.waitFor({ state: 'hidden' });
      await assertFocused(page.getByRole('region', { name: 'Workspace canvas' }));
    },

  'A modal launched in the dock completes before its editor becomes a compact panel': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 840 });
    await mount('app-shell');
    const modes = page.getByTestId('modes');
    await page.getByRole('button', { name: 'Confirm publication' }).press('Enter');
    const modal = page.getByRole('dialog', { name: 'Confirmation' });
    const field = modal.getByRole('textbox', { name: 'Justification' });
    await field.fill('Review owner');
    await resizeShell(page, 1099);
    assert.equal(await modes.textContent(), 'dock-open');
    assert.equal(await field.inputValue(), 'Review owner');
    await assertFocused(field);
    await modal.getByRole('button', { name: 'Close dialog' }).press('Enter');
    await modal.waitFor({ state: 'hidden' });
    const trigger = page.getByRole('button', { name: 'Inspector', exact: true });
    await trigger.waitFor();
    await assertFocused(trigger);
    assert.equal(await modes.textContent(), 'dock-open,drawer-closed');
  },

  'Hidden workspace slots release their geometry, triggers and focus while retaining panel drafts':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await mount('app-shell-hidden');
      await resizeShell(page, 1200);
      const shell = page.getByTestId('shell');
      const stage = page.getByTestId('stage');
      const canvas = page.getByRole('region', { name: 'Workspace canvas' });
      const field = page.getByRole('textbox', { name: 'Reference' });
      const original = await field.elementHandle();
      const toggle = page.getByRole('button', { name: 'Toggle workspace parts' });
      const hideNav = page.getByRole('button', { name: 'Hide navigation' });
      const header = page.getByRole('button', { name: 'Toggle header' });
      await header.click();
      await hideNav.press('Enter');
      await page.getByRole('button', { name: 'Show navigation' }).press('Enter');
      await header.click();
      await field.fill('Edited property');
      const hideWithoutMovingFocus = () => toggle.evaluate((button) => button.click());
      await hideWithoutMovingFocus();
      await assertFocused(canvas);
      await hideNav.waitFor({ state: 'hidden' });
      assert.equal((await getBox(stage)).width, (await getBox(shell)).width);
      assert.equal((await getBox(canvas)).width, (await getBox(shell)).width);
      assert.equal((await getBox(stage)).y, (await getBox(shell)).y);
      assert.equal(
        await stage.evaluate((node) => getComputedStyle(node).borderStartStartRadius),
        '0px',
      );

      const inspector = page.getByRole('button', { name: 'Inspector', exact: true });
      const navigation = page.getByRole('button', { name: 'Navigation', exact: true });
      for (const width of [768, 480]) {
        await resizeShell(page, width);
        assert.equal(await inspector.count(), 0);
        assert.equal(await navigation.count(), 0);
      }
      await toggle.click();
      await inspector.press('Enter');
      const sheet = page.getByRole('dialog', { name: 'Document properties' });
      assert.ok(await field.evaluate((node, before) => node === before, original));
      assert.equal(await field.inputValue(), 'Edited property');
      await field.focus();
      await hideWithoutMovingFocus();
      await sheet.waitFor({ state: 'hidden' });
      await assertFocused(canvas);
      assert.equal(await page.getByTestId('requests').textContent(), '["inspector",null]');
      await toggle.click();
      await resizeShell(page, 1200);
      await resizeShell(page, 480);
      assert.equal(await sheet.count(), 0);
      await page.getByRole('button', { name: 'Clear request' }).click();
      await toggle.click();
      await page.getByRole('button', { name: 'Reveal and inspect' }).click();
      await sheet.waitFor();
      assert.equal(await page.getByTestId('requests').textContent(), '["inspector",null]');
      assert.equal(await field.inputValue(), 'Edited property');
      assert.ok(await field.evaluate((node, before) => node === before, original));
      await original.dispose();
    },
  'A native popover slot reserves its dock or compact trigger only while the root is open': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mount('app-shell-hidden');
    await resizeShell(page, 1200);
    const canvas = page.getByRole('region', { name: 'Workspace canvas' });
    const full = (await getBox(canvas)).width;
    const properties = page.getByTestId('properties');
    await page.getByRole('button', { name: 'Use native popover' }).click();
    const dock = page.getByRole('button', { name: 'Hide inspector' });
    await dock.waitFor({ state: 'hidden' });
    assert.equal((await getBox(canvas)).width, full + 296);
    await properties.evaluate((node) => node.showPopover());
    await dock.waitFor();
    assert.equal((await getBox(canvas)).width, full);
    await properties.evaluate((node) => node.hidePopover());
    await dock.waitFor({ state: 'hidden' });
    await resizeShell(page, 768);
    const trigger = page.getByRole('button', { name: 'Inspector', exact: true });
    assert.equal(await trigger.count(), 0);
    await properties.evaluate((node) => node.showPopover());
    await trigger.waitFor();
    await properties.evaluate((node) => node.hidePopover());
    await trigger.waitFor({ state: 'hidden' });
  },
};
