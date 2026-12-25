import assert from 'node:assert/strict';
import {
  assertFocused,
  getBox,
  pressKeys,
  resetForm,
  submitForm,
  textContrast,
} from '../helpers.mjs';

const themes = [
  'soft-dark',
  'soft-light',
  'frost-dark',
  'frost-light',
  'pixel-dark',
  'pixel-light',
];

async function markers(session, selector) {
  const { root } = await session.send('DOM.getDocument');
  const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { node } = await session.send('DOM.describeNode', { nodeId });
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  const list = nodes.find((entry) => entry.backendDOMNodeId === node.backendNodeId);
  const byId = new Map(nodes.map((entry) => [entry.nodeId, entry]));
  return list.childIds.flatMap((id) =>
    (byId.get(id).childIds ?? [])
      .map((child) => byId.get(child))
      .filter((entry) => entry.role.value === 'ListMarker')
      .map((entry) => entry.name.value.trim()),
  );
}

async function style(locator, prop, pseudo = null) {
  return locator.evaluate(
    (node, [key, element]) => getComputedStyle(node, element).getPropertyValue(key),
    [prop, pseudo],
  );
}

const contracts = {
  'List renders native ordinals and marker geometry through insertion, hiding and fragment reveal':
    async ({ page, mount }) => {
      await mount('list-contract', { direction: 'rtl' });
      const session = await page.context().newCDPSession(page);
      try {
        assert.deepEqual(await markers(session, 'ol[aria-label="Final checks"]'), [
          '. 12',
          '. 13',
          '. 14',
        ]);
        assert.deepEqual(await markers(session, 'ol[aria-label="Audit entries"]'), [
          '. 10020',
          '. 10015',
          '. 10014',
        ]);
        const backlog = 'ol[aria-label="Backlog"]';
        assert.deepEqual(await markers(session, backlog), ['. 2', '. 1']);
        assert.equal(await style(page.getByTestId('first'), 'border-block-start-width'), '0px');
        assert.equal(await style(page.getByTestId('last'), 'border-block-start-width'), '1px');
        await page.getByRole('button', { name: 'Toggle rows' }).click();
        assert.deepEqual(await markers(session, backlog), ['. 4', '. 3', '. 2', '. 1']);
        assert.equal(await style(page.getByTestId('first'), 'border-block-start-width'), '1px');

        const gutter = await page.getByRole('list', { name: 'Audit entries' }).evaluate((list) => {
          const probe = document.createElement('span');
          probe.style.cssText = 'display:block;width:12ch';
          list.append(probe);
          return {
            width: probe.getBoundingClientRect().width,
            left: getComputedStyle(list).paddingLeft,
            right: parseFloat(getComputedStyle(list).paddingRight),
          };
        });
        assert.equal(gutter.left, '0px');
        assert.ok(Math.abs(gutter.width - gutter.right) < 0.1);
        const nested = page.getByRole('list', { name: 'Nested prose' });
        const lists = nested.locator('ol, ul');
        assert.equal(await style(nested, 'list-style-type'), 'disc');
        assert.equal(await style(lists.nth(0), 'list-style-type'), 'decimal');
        assert.equal(await style(lists.nth(1), 'list-style-type'), 'circle');
        assert.equal(await style(lists.nth(1), 'font-size'), await style(nested, 'font-size'));
        assert.equal(await style(lists.nth(1), 'margin-block-start'), '4px');

        const item = page.getByTestId('reveal');
        await item.evaluate((node) => node.setAttribute('hidden', 'until-found'));
        // Model the display fallback in engines that interpret until-found as ordinary hidden.
        const legacyStyles = await page.addStyleTag({
          content: "@layer unica.base { [hidden='until-found' i] { display: none; } }",
        });
        const parts = page
          .getByRole('list', { name: 'Runbook records' })
          .locator('.unica-list-item-content, .unica-list-item-media, .unica-list-item-actions');
        await parts.evaluateAll((nodes) => {
          for (const node of nodes) {
            node.setAttribute('hidden', 'until-found');
          }
        });
        assert.equal(await style(item, 'display'), 'none');
        const displays = await parts.evaluateAll((nodes) =>
          nodes.map((node) => getComputedStyle(node).display),
        );
        assert.ok(displays.length > 3 && displays.every((display) => display === 'none'));
        await legacyStyles.evaluate((node) => node.remove());
        await page.evaluate(() => {
          location.hash = 'find-reveal';
        });
        await page.waitForFunction(
          () => !document.getElementById('find-reveal').hasAttribute('hidden'),
        );
        assert.equal(await style(item, 'display'), 'list-item');
      } finally {
        await session.detach();
      }
    },

  'List preserves separate Tab targets, Menu focus return, command activation and form ownership':
    async ({ page, mount }) => {
      await mount('list-contract');
      const before = page.getByTestId('before');
      const link = page.getByRole('link', { name: 'Recovery runbook', exact: true });
      const menu = page.getByRole('button', { name: 'Runbook actions' });
      const command = page.getByRole('button', { name: 'Verify archive', exact: true });
      const disabled = page.getByRole('link', { name: 'Deleted instructions', exact: true });
      const request = page.getByRole('button', { name: 'Request access' });
      const setting = page.getByRole('switch', { name: 'Enable exports' });
      const session = await page.context().newCDPSession(page);
      try {
        const { nodes } = await session.send('Accessibility.getFullAXTree');
        for (const [name, description] of [
          ['Recovery runbook', 'Published guide Available offline'],
          ['Deleted instructions', 'Ask for access'],
        ]) {
          const node = nodes.find(
            (entry) => entry.role.value === 'link' && entry.name?.value === name,
          );
          assert.equal(node?.description?.value, description);
        }
      } finally {
        await session.detach();
      }
      await before.focus();
      await pressKeys(page, 'Tab');
      await assertFocused(link);
      await pressKeys(page, 'Tab');
      await assertFocused(menu);
      await pressKeys(page, 'Shift+Tab');
      await assertFocused(link);
      await pressKeys(page, 'ArrowDown');
      await assertFocused(link);
      await pressKeys(page, 'Tab', 'Enter');
      await assertFocused(page.getByRole('menuitem', { name: 'Pin runbook' }));
      await pressKeys(page, 'Escape');
      await assertFocused(menu);
      assert.equal(new URL(page.url()).hash, '');
      await pressKeys(page, 'Tab');
      await assertFocused(command);

      await pressKeys(page, 'Enter', 'Space');
      await command.click();
      assert.equal(await page.getByTestId('commands').textContent(), '3');
      assert.equal(await page.getByTestId('submits').textContent(), '0');
      assert.equal(
        await page.getByRole('button', { name: 'Verify hidden archive' }).isDisabled(),
        true,
      );
      assert.equal(await disabled.getAttribute('href'), null);
      assert.equal(await disabled.getAttribute('aria-current'), null);
      const form = page.locator('form');
      await pressKeys(page, 'Tab');
      await assertFocused(setting);
      await page.getByTestId('static').click();
      assert.equal(await setting.isChecked(), false);
      await setting.focus();
      await pressKeys(page, 'Space', 'Tab');
      await assertFocused(request);
      assert.deepEqual(
        await submitForm(form, page.getByRole('button', { name: 'Save settings' })),
        [
          ['exports', 'enabled'],
          ['action', 'save'],
        ],
      );
      await resetForm(form);
      await page.waitForFunction(
        () => new FormData(document.querySelector('form')).get('exports') === null,
      );
      assert.equal(await setting.isChecked(), false);
      assert.equal(
        await page.locator('.unica-list-item-action :is(a, button, input, [tabindex])').count(),
        0,
      );
      await link.press('Enter');
      assert.equal(new URL(page.url()).hash, '#instructions');
    },

  'List router delegation keeps native modified visits, new tabs and same-origin downloads':
    async ({ page, mount }) => {
      await mount('list-contract');
      const currentUrl = page.url();
      const local = page.getByRole('link', { name: 'Local route' });
      const counter = page.getByTestId('navigations');
      assert.equal(await local.getAttribute('href'), null);
      await local.click({ force: true });
      await local.click({ button: 'middle', force: true });
      assert.equal(page.url(), currentUrl);
      assert.equal(await counter.textContent(), '0');
      const toggle = page.getByRole('button', { name: 'Toggle router availability' });
      await toggle.click();
      assert.equal(await local.getAttribute('aria-current'), 'location');
      assert.equal(await local.getAttribute('href'), '#instructions');
      for (const options of [{ modifiers: ['Control'] }, { button: 'middle' }]) {
        const [tab] = await Promise.all([
          page.context().waitForEvent('page'),
          local.click(options),
        ]);
        await tab.waitForURL((url) => url.hash === '#instructions');
        await tab.close();
        assert.equal(page.url(), currentUrl);
        assert.equal(await counter.textContent(), '0');
      }
      const delegated = page.getByRole('link', { name: 'Open routed popup' });
      const native = page.getByRole('link', { name: 'Open native popup' });
      assert.equal(await delegated.getAttribute('rel'), 'next noopener noreferrer');
      assert.equal(await native.getAttribute('rel'), 'bookmark noopener noreferrer');
      for (const link of [delegated, native]) {
        const [tab] = await Promise.all([page.waitForEvent('popup'), link.click()]);
        await tab.waitForURL((url) => url.hash === '#instructions');
        await tab.close();
        assert.equal(page.url(), currentUrl);
        assert.equal(await counter.textContent(), '0');
      }
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('link', { name: 'Download from route' }).click(),
      ]);
      assert.equal(download.suggestedFilename(), 'index.html');
      assert.equal(page.url(), currentUrl);
      assert.equal(await counter.textContent(), '0');
      await local.click();
      assert.equal(new URL(page.url()).hash, '#local-route');
      assert.equal(await counter.textContent(), '1');
      await toggle.click();
      assert.equal(await local.getAttribute('aria-current'), null);
      assert.equal(await local.getAttribute('href'), null);
    },

  'List wraps long content and maintains media alignment and hit areas in RTL at 120% text':
    async ({ page, mount, watchPage }) => {
      await mount('list-layout', { theme: 'frost-dark', direction: 'rtl', textScale: 120 });
      const base = page.getByTestId('base');
      const list = base.getByRole('list', { name: 'Archives' });
      const link = list.getByRole('link', { name: /^regional-customer/ });
      const rowPlate = link.locator('..');
      const trailing = list.getByRole('button', { name: 'Assign operations reviewer' });
      await page.setViewportSize({ width: 800, height: 900 });
      assert.equal(await style(rowPlate, 'transition-duration'), '0.12s');
      assert.equal(await style(link.locator('svg.unica-list-item-caret'), 'scale'), '-1 1');
      assert.equal(await style(link, 'inset-inline-start', '::before'), '4px');
      const layout = () =>
        list.evaluate((node) => {
          const action = node.querySelector('.unica-list-item-action');
          const row = action.parentElement;
          const [label, staticLabel] = node.querySelectorAll('.unica-list-item-title');
          const button = node.querySelector('button');
          const range = document.createRange();
          range.selectNodeContents(label.querySelector('bdi'));
          const glyphs = [...range.getClientRects()];
          const box = action.getBoundingClientRect();
          const plate = row.getBoundingClientRect();
          const tail = button.getBoundingClientRect();
          const bounds = node.getBoundingClientRect();
          const padX = Number.parseFloat(getComputedStyle(action).paddingInlineStart);
          return {
            aligned:
              Math.abs(
                label.getBoundingClientRect().right - staticLabel.getBoundingClientRect().right,
              ) < 0.5,
            wrapped: tail.top >= box.bottom,
            inside: glyphs.every((text) => text.left >= box.left && text.right <= box.right),
            lines: glyphs.length,
            noBleed:
              Math.abs(bounds.right - box.right) < 0.5 &&
              Math.abs(plate.width - bounds.width) < 0.5,
            trailingAtEnd: Math.abs(tail.left - bounds.left - padX) < 0.5,
          };
        });
      for (const width of [768, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const wide = await layout();
        assert.equal(wide.wrapped, false, `Unexpected wrapping at ${width}px`);
        assert.equal(
          wide.aligned && wide.inside && wide.noBleed && wide.trailingAtEnd,
          true,
          `Expected aligned symmetric content at ${width}px`,
        );
      }
      await page.setViewportSize({ width: 360, height: 900 });
      const tight = await layout();
      assert.deepEqual(
        { ...tight, lines: tight.lines > 1 },
        {
          aligned: true,
          wrapped: true,
          inside: true,
          lines: true,
          noBleed: true,
          trailingAtEnd: true,
        },
      );
      for (const control of [link, trailing]) {
        assert.equal(
          await control.evaluate((node) => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return node.contains(document.elementFromPoint(x + width / 2, y + height / 2));
          }),
          true,
        );
      }
      await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
      await link.press('Tab');
      await pressKeys(page, 'Shift+Tab');
      await assertFocused(link);
      assert.equal(await style(link, 'outline-width'), '2px');
      assert.equal(
        await style(link, 'outline-color'),
        await style(link, 'background-color', '::before'),
      );
      assert.equal(await style(rowPlate, 'transition-duration'), '0s');
      assert.notEqual(
        await style(link, 'color'),
        await style(list.getByRole('link', { name: 'Archived export' }), 'color'),
      );

      const context = await page
        .context()
        .browser()
        .newContext({ hasTouch: true, viewport: { width: 360, height: 900 } });
      try {
        const touch = watchPage(await context.newPage());
        await touch.goto(page.url());
        const target = touch.getByTestId('base').getByRole('link', { name: /^regional-customer/ });
        assert.equal(await style(target, 'min-block-size'), '44px');
        assert.ok((await getBox(target)).width >= 44);
      } finally {
        await context.close();
      }
    },
  'List Workbench exposes the packaged contract and links to the Folio consumers': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 2160, height: 900 });
    const usage = new URL('/?item=list&tab=usage&family=soft&scheme=dark', origin);
    await page.goto(usage.href);
    const reference = page.getByRole('region', { name: 'Reference documentation' });
    await reference
      .getByRole('heading', { name: 'Commands and router links' })
      .waitFor({ timeout: 20_000 });
    const scenes = page.getByRole('navigation', { name: 'Consuming scenes' });
    assert.equal(await scenes.getByRole('link').count(), 3);
    await scenes.getByRole('link', { name: /Workspace Overview/ }).click();
    const scene = page.locator('[data-wb-scene][data-theme="soft-dark"]').frameLocator('iframe');
    const activity = scene.getByRole('list', { name: 'Recent activity' });
    await activity.getByRole('listitem').first().waitFor();
    assert.ok((await activity.getByRole('listitem').count()) > 1);
    await scene.getByRole('radio', { name: 'Created' }).click();
    assert.equal(await activity.getByRole('listitem').count(), 1);
    assert.equal(await style(activity.getByRole('listitem'), 'border-block-start-width'), '0px');
    await page.goBack();
    await scenes.getByRole('link', { name: /Document Reader/ }).click();
    await scene.getByText('pg-replica-01', { exact: true }).waitFor();
    await scene.getByRole('progressbar', { name: 'WAL catch-up' }).waitFor();
    await scene.getByRole('button', { name: 'Compare v14' }).click();
    await scene.getByText('Revision v14 selected for comparison.', { exact: true }).waitFor();
    await page.goBack();
    await scenes.getByRole('link', { name: /Extensions & Empty/ }).click();
    await scene.getByRole('button', { name: 'Manage S3 Cold Snapshot' }).click();
    await scene.getByText('S3 Cold Snapshot management selected.', { exact: true }).waitFor();
    await scene.getByRole('textbox', { name: 'Filter connectors' }).fill('unlisted connector');
    await scene.getByText('No installed connectors match this filter.').waitFor();
  },

  'List Workbench keeps the inner focus contour within the example surface at 360px': async ({
    page,
    origin,
  }) => {
    for (const [direction, surface] of [
      ['ltr', 'base'],
      ['rtl', 'overlay'],
    ]) {
      const url = new URL(
        '/?item=list&tab=states&slice=sizes&family=frost&scheme=dark&vp=360',
        origin,
      );
      url.searchParams.set('dir', direction);
      url.searchParams.set('surface', surface);
      await page.goto(url.href);
      const actions = page.locator(
        '.wb-artboard [data-unica-list-size="l"] .unica-list-item-action',
      );
      await actions.first().waitFor({ timeout: 20_000 });
      const geometry = await actions.evaluateAll((nodes) =>
        nodes.map((node) => {
          const plate = node.getBoundingClientRect();
          const owner = node.closest('.unica-stack').getBoundingClientRect();
          return plate.left >= owner.left && plate.right <= owner.right;
        }),
      );
      assert.ok(
        geometry.every(Boolean),
        `A List action crosses its ${surface} surface in ${direction}`,
      );
      await actions.first().press('Shift+Tab');
      await pressKeys(page, 'Tab');
      await assertFocused(actions.first());
      assert.equal(await style(actions.first(), 'outline-width'), '2px');
    }
  },

  'List aligns far-right carets across ListItemMeta, mutes adjacent dividers on hover, and keeps symmetric Card inset':
    async ({ page, mount }) => {
      await mount('list-layout', { theme: 'soft-dark', reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 800, height: 900 });
      const card = page.getByTestId('meta-card');
      const geometry = await card.evaluate((cardNode) => {
        const listNode = cardNode.querySelector('ul');
        const cardBox = cardNode.getBoundingClientRect();
        const listBox = listNode.getBoundingClientRect();
        const carets = [...listNode.querySelectorAll('.unica-list-item-caret')].map((el) =>
          el.getBoundingClientRect(),
        );
        const rows = [...listNode.querySelectorAll('.unica-list-item-layout')].map((el) =>
          el.getBoundingClientRect(),
        );
        return {
          leftInset: listBox.left - cardBox.left,
          rightInset: cardBox.right - listBox.right,
          caretsAligned: carets.every((c) => Math.abs(c.right - carets[0].right) < 0.5),
          fullWidthPlates: rows.every((r) => Math.abs(r.width - listBox.width) < 0.5),
        };
      });
      assert.ok(
        Math.abs(geometry.leftInset - geometry.rightInset) < 0.5,
        `Asymmetric Card inset: left=${geometry.leftInset}, right=${geometry.rightInset}`,
      );
      assert.equal(geometry.caretsAligned, true);
      assert.equal(geometry.fullWidthPlates, true);

      const row2 = page.getByTestId('meta-row-2');
      const row3 = page.getByTestId('meta-row-3');
      const restBorder2 = await style(row2, 'border-block-start-color');
      const restBorder3 = await style(row3, 'border-block-start-color');
      assert.notEqual(restBorder2, 'rgba(0, 0, 0, 0)');
      assert.notEqual(restBorder3, 'rgba(0, 0, 0, 0)');

      await row2.getByRole('link').hover();
      assert.equal(await style(row2, 'border-block-start-color'), 'rgba(0, 0, 0, 0)');
      assert.equal(await style(row3, 'border-block-start-color'), 'rgba(0, 0, 0, 0)');
      assert.equal(await style(row2, 'border-block-start-width'), '1px');
      assert.equal(await style(row3, 'border-block-start-width'), '1px');
      await page.mouse.move(790, 0);
      assert.equal(await style(row2, 'border-block-start-color'), restBorder2);
      assert.equal(await style(row3, 'border-block-start-color'), restBorder3);
    },

  'List Workbench Pairwise leaves room for markers, media and link copy': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 1312, height: 900 });
    const url = new URL(
      '/?item=list&tab=states&mode=pairwise&family=soft&scheme=dark&raw=1&bounds=1&vp=auto',
      origin,
    );
    await page.goto(url.href);
    const markedLink = page
      .locator(
        '.wb-matrix-combination [data-list-specimen][data-unica-list-size="l"][data-unica-list-markers]',
      )
      .locator('a[href].unica-list-item-action')
      .filter({ has: page.locator('.unica-list-item-caret') })
      .first();
    const mediaLink = page
      .locator('.wb-matrix-combination [data-list-specimen][data-unica-list-size="l"]')
      .locator('a[href].unica-list-item-action')
      .filter({ has: page.locator('.unica-list-item-media') })
      .filter({ has: page.locator('.unica-list-item-caret') })
      .first();
    await markedLink.waitFor({ timeout: 20_000 });
    await mediaLink.waitFor({ timeout: 20_000 });
    await page.evaluate(() => document.fonts.ready);
    for (const link of [markedLink, mediaLink]) {
      const geometry = await link.evaluate((node) => {
        const plate = node.getBoundingClientRect();
        const caret = node.querySelector('.unica-list-item-caret').getBoundingClientRect();
        const title = node.querySelector('.unica-list-item-title bdi');
        const range = document.createRange();
        range.selectNodeContents(title);
        return {
          lines: range.getClientRects().length,
          caretFits: caret.left >= plate.left && caret.right <= plate.right,
        };
      });
      assert.deepEqual(geometry, { lines: 1, caretFits: true });
    }
  },
};

for (const theme of themes) {
  contracts[
    `List keeps description contrast in rest, hover and press on ${theme} Base and Overlay`
  ] = async ({ page, mount }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await mount('list-layout', { theme, reducedMotion: 'reduce' });
    for (const surface of ['base', 'overlay']) {
      await page.mouse.move(890, 0);
      const owner =
        surface === 'base'
          ? page.getByTestId('base')
          : page.getByRole('dialog', { name: 'Archive overlay' });
      if (surface === 'overlay') {
        await page.getByRole('button', { name: 'Show archive overlay' }).click();
        await owner.waitFor();
      }
      const link = owner.getByRole('link', { name: /^regional-customer/ });
      const rowPlate = link.locator('..');
      const description = link.getByText('Reviewed yesterday.', { exact: false });
      const rest = await style(rowPlate, 'background-color');
      const ratio = async (state) => {
        const value = await textContrast(description);
        assert.ok(value >= 4.5, `${theme}/${surface}/${state}: ${value.toFixed(2)}:1`);
      };
      await ratio('rest');
      await link.hover();
      const hover = await style(rowPlate, 'background-color');
      assert.notEqual(hover, rest);
      await ratio('hover');
      await owner.getByRole('button', { name: 'Assign operations reviewer' }).hover();
      assert.equal(await style(rowPlate, 'background-color'), hover);
      await link.hover();
      await page.mouse.down();
      try {
        assert.notEqual(await style(rowPlate, 'background-color'), hover);
        await ratio('press');
      } finally {
        await page.mouse.move(890, 0);
        await page.mouse.up();
      }
    }
  };
}

export default contracts;
