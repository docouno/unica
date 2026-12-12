import assert from 'node:assert/strict';
import { assertFocused, getBox, textContrast } from '../helpers.mjs';

const openSurface = '[popover]:popover-open.unica-overlay-surface[data-surface="overlay"]';

async function assertInWorkbenchViewport(page, locator) {
  const viewport = page.viewportSize();
  assert.ok(viewport);
  const { x, y, width, height } = await getBox(locator);
  assert.ok(
    x >= -1 && y >= -1 && x + width <= viewport.width + 1 && y + height <= viewport.height + 1,
    `${locator} at ${x}, ${y}, ${width} × ${height} must fit the Workbench viewport`,
  );
}

async function assertOptionNames(page) {
  const accessibility = await page.context().newCDPSession(page);
  try {
    const { nodes } = await accessibility.send('Accessibility.getFullAXTree');
    const choices = nodes.filter((node) => node.role?.value === 'option');
    assert.deepEqual(
      choices.map((option) => [option.name.value, option.description?.value]),
      [
        ['Viewer', undefined],
        ['Editor', 'Edit pages and publish changes'],
      ],
    );
  } finally {
    await accessibility.detach();
  }
}

async function assertRadius(panel, radius) {
  assert.deepEqual(
    await panel.evaluate((node) => {
      const material = getComputedStyle(node);
      return {
        host: material.borderRadius,
        rim: getComputedStyle(node, '::before').borderRadius,
        corners: getComputedStyle(node, '::after').borderRadius,
        inheritsRadius:
          getComputedStyle(node.firstElementChild).getPropertyValue('--element-radius') ===
          material.getPropertyValue('--element-radius'),
      };
    }),
    { host: radius, rim: radius, corners: radius, inheritsRadius: true },
  );
}

const scenarios = {
  'Frost Dark popover text meets 4.5:1 on the composited backdrop': async ({ page, mount }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await mount('overlay-material-consumers', { theme: 'frost-dark', reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Open note' }).click();
    const note = page.getByRole('dialog', { name: 'Project note' });
    await note.waitFor();
    const title = note.getByRole('heading', { name: 'Project note' }).getByText('Project note');
    const description = note.getByText('See the latest changes to this project.');
    const backdrop = page.locator('#overlay-backdrop');
    assert.notEqual(await note.evaluate((node) => getComputedStyle(node).backdropFilter), 'none');

    for (const background of [
      'white',
      'black',
      'repeating-linear-gradient(110deg, white 0 42px, black 42px 95px, yellow 95px 115px)',
    ]) {
      await backdrop.evaluate((node, value) => {
        node.style.background = value;
      }, background);
      for (const text of [title, description]) {
        const ratio = await textContrast(text);
        assert.ok(ratio >= 4.5, `${await text.textContent()} on ${background}: ${ratio}:1`);
      }
    }
  },

  'Shared overlay material preserves Select and Combobox focus and semantics': async ({
    page,
    mount,
  }) => {
    await mount('overlay-material-consumers', { theme: 'frost-light' });
    const select = page.getByRole('button', { name: 'Workspace role', exact: true });
    assert.equal(await select.getAttribute('aria-haspopup'), 'listbox');
    await select.press('ArrowDown');
    const plain = page.locator(openSurface);
    const options = plain.getByRole('listbox', { name: 'Workspace role' });
    await options.waitFor();
    assert.equal(await plain.getAttribute('role'), 'presentation');
    assert.equal(await options.getAttribute('id'), await select.getAttribute('aria-controls'));
    await assertFocused(options);
    await assertOptionNames(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await plain.waitFor({ state: 'hidden' });
    assert.equal(await select.getAttribute('title'), 'Editor');
    await assertFocused(select);

    const searchable = page.getByRole('button', { name: 'Project role', exact: true });
    assert.equal(await searchable.getAttribute('aria-haspopup'), 'dialog');
    await searchable.press('ArrowDown');
    const searchPanel = page.getByRole('dialog', { name: 'Project role' });
    const search = searchPanel.getByRole('textbox', { name: 'Search options' });
    await search.waitFor();
    assert.equal(
      await searchPanel.getAttribute('id'),
      await searchable.getAttribute('aria-controls'),
    );
    await assertFocused(search);
    await search.fill('Editor');
    await page.keyboard.press('Enter');
    await searchPanel.waitFor({ state: 'hidden' });
    assert.equal(await searchable.getAttribute('title'), 'Editor');
    await assertFocused(searchable);

    const combobox = page.getByRole('combobox', { name: 'Assigned role', exact: true });
    await combobox.press('ArrowDown');
    const manual = page.locator(openSurface + '[popover="manual"]');
    await manual.getByRole('listbox').waitFor();
    await assertFocused(combobox);
    await assertOptionNames(page);
    await page.keyboard.press('Enter');
    await manual.waitFor({ state: 'hidden' });
    assert.equal(await combobox.inputValue(), 'Viewer');
    await assertFocused(combobox);
  },

  'Combobox renders public option rows at each desktop and touch density': async ({
    page,
    mount,
    watchPage,
  }) => {
    const touch = await page
      .context()
      .browser()
      .newContext({
        hasTouch: true,
        viewport: { width: 360, height: 780 },
      });
    try {
      await mount('overlay-material-consumers');
      const phone = watchPage(await touch.newPage());
      phone.setDefaultTimeout(5000);
      await phone.goto(page.url(), { waitUntil: 'commit' });
      for (const [current, coarse] of [
        [page, false],
        [phone, true],
      ]) {
        assert.equal(await current.evaluate(() => matchMedia('(pointer: coarse)').matches), coarse);
        for (const [size, expectedHeight, expectedIcon] of [
          ['s', 30, 14],
          ['m', 40, 16],
          ['l', 48, 20],
        ]) {
          const editor = current.getByRole('combobox', { name: `Assigned role ${size}` });
          await editor.scrollIntoViewIfNeeded();
          await editor.press('ArrowDown');
          const surface = current.locator(openSurface + '[popover="manual"]');
          const row = surface.getByRole('option', { name: 'Viewer', exact: true });
          const glyph = row.locator('svg:visible');
          await glyph.waitFor();
          const expected = coarse ? Math.max(44, expectedHeight) : expectedHeight;
          assert.equal(
            await row.evaluate((node) => parseFloat(getComputedStyle(node).minBlockSize)),
            expected,
          );
          assert.ok((await getBox(row)).height >= expected);
          assert.equal((await getBox(glyph)).width, expectedIcon);
          await assertFocused(editor);
          await editor.press('Escape');
          await surface.waitFor({ state: 'hidden' });
        }
      }

      const editor = page.getByRole('combobox', { name: 'Assigned role', exact: true });
      await editor.press('ArrowDown');
      const surface = page.locator(openSurface + '[popover="manual"]');
      const row = surface.getByRole('option', { name: 'Viewer', exact: true });
      await row.locator('svg:visible').waitFor();
      await surface.evaluate((node) => node.style.setProperty('inline-size', '220px', 'important'));
      await row.locator('svg:visible').waitFor({ state: 'hidden' });
      assert.equal(await row.count(), 1);
      assert.equal(
        await editor.getAttribute('aria-activedescendant'),
        await row.getAttribute('id'),
      );
    } finally {
      await touch.close();
    }
  },

  'Folio invite protects drafts and submits accepted recipients, role and expiry': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 2200, height: 900 });
    await page.goto(
      new URL('/?item=07-invite-access-modal&family=frost&scheme=dark&vp=1440', origin).href,
    );
    const invites = page.frameLocator('iframe[title="Folio invitations"]');
    const dialog = invites.getByRole('dialog', {
      name: 'Invite members to Platform Eng',
      exact: true,
    });
    const role = dialog.getByRole('button', { name: 'Default workspace role', exact: true });
    await role.waitFor({ timeout: 20_000 });
    await assertInWorkbenchViewport(page, invites.owner());
    assert.equal(await dialog.evaluate((node) => node.matches(':modal')), true);
    assert.equal(await dialog.evaluate((node) => node.offsetWidth), 548);
    await role.press('ArrowDown');
    const popup = dialog.getByRole('dialog', { name: 'Default workspace role', exact: true });
    const search = popup.getByRole('textbox', { name: 'Search options' });
    await search.fill('viewer');
    await search.press('Escape');
    await popup.waitFor({ state: 'hidden' });
    assert.equal(await dialog.isVisible(), true);
    await assertFocused(role);
    assert.equal(await role.getAttribute('title'), 'Editor');

    await role.press('Enter');
    await search.fill('viewer');
    await search.press('Enter');
    await popup.waitFor({ state: 'hidden' });
    assert.equal(await role.getAttribute('title'), 'Viewer');
    const expiry = dialog.getByRole('button', { name: 'Invite link expiry', exact: true });
    await expiry.click();
    await dialog.getByRole('option', { name: '14 days', exact: true }).click();

    assert.deepEqual(
      await dialog.locator('form').evaluate((form) => {
        const entries = new FormData(form);
        return [entries.getAll('role'), entries.getAll('expiry'), entries.getAll('recipient')];
      }),
      [['viewer'], ['14'], ['platform@example.com', 'reviewer@example.com']],
    );
    const submit = dialog.getByRole('button', { name: 'Send 2 invites' });
    assert.equal(
      await submit.evaluate((node) => node.form?.closest(':modal') === node.closest(':modal')),
      true,
    );
    await assertInWorkbenchViewport(page, submit);
    const draft = dialog.getByRole('textbox', { name: 'Invite by work email', exact: true });
    const notifications = invites.getByRole('region', { name: 'Notifications', exact: true });
    await draft.press('Backspace');
    await assertFocused(dialog.getByRole('button', { name: /^Remove / }).last());
    await page.keyboard.press('Escape');
    await assertFocused(draft);
    assert.equal(await dialog.isVisible(), true);
    await draft.fill('third@example.org');
    await submit.click();
    assert.equal(await dialog.isVisible(), true);
    await assertFocused(draft);
    assert.equal(await notifications.getByText(/invitations prepared/).count(), 0);

    await draft.press('Enter');
    await dialog.getByRole('button', { name: 'Send 3 invites' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await assertFocused(invites.getByRole('button', { name: 'Invite member' }));
    const receipt = 'Workspace role: Viewer. Invite links expire in 14 days.';
    await notifications
      .getByRole('status')
      .filter({ hasText: receipt })
      .waitFor({ state: 'attached' });
    const toast = notifications.getByRole('group', { name: '3 invitations prepared', exact: true });
    await toast.getByText(receipt, { exact: true }).waitFor();
    assert.equal(await toast.count(), 1);
    await assertInWorkbenchViewport(page, toast);
  },

  'Folio properties keeps pickers and scene links in the correct document at 360px': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 1200, height: 650 });
    await page.goto(
      new URL(
        '/?item=06-page-properties-drawer&family=all&scheme=dark&vp=360&scale=120&dir=rtl',
        origin,
      ).href,
    );
    const frame = (id) =>
      page
        .locator(`[data-wb-scene][data-theme="${id}"] iframe[title="Folio page properties"]`)
        .contentFrame();
    const properties = frame('frost-dark');
    const panel = (scope) => scope.getByRole('dialog', { name: 'Document properties & review' });
    const drawer = panel(properties);
    await drawer.waitFor({ timeout: 20_000 });
    await assertInWorkbenchViewport(page, frame('soft-dark').owner());
    await properties.owner().evaluate((node) => node.scrollIntoView({ block: 'center' }));
    assert.deepEqual(
      await drawer.evaluate((node) => ({
        modal: node.matches(':modal'),
        side: node.dataset.unicaDialogSide,
        width: node.ownerDocument.defaultView.innerWidth,
      })),
      { modal: true, side: 'bottom', width: 360 },
    );
    const assertInFrame = async (locator) => {
      assert.equal(
        await locator.evaluate((node) => {
          const box = node.getBoundingClientRect();
          const view = node.ownerDocument.defaultView;
          return (
            box.left >= 0 &&
            box.top >= 0 &&
            box.right <= view.innerWidth &&
            box.bottom <= view.innerHeight
          );
        }),
        true,
      );
    };
    const date = drawer.getByRole('textbox', { name: 'Next verification date' });
    const submit = drawer.getByRole('button', { name: 'Save properties' });
    await date.fill('31/02/2027');
    await submit.click();
    await date.and(drawer.locator('[aria-invalid="true"]')).waitFor();
    await assertFocused(date);
    const calendarToggle = drawer.getByRole('button', { name: 'Choose date' });
    const calendar = drawer.getByRole('dialog', { name: 'Choose date' });
    await calendarToggle.click();
    await assertInFrame(calendar);
    await calendar.locator('button[data-unica-calendar-date="2027-01-20"]').click();
    assert.equal(await date.inputValue(), '20/01/2027');
    await calendar.waitFor({ state: 'hidden' });

    await calendarToggle.click();
    const scope = drawer.getByRole('textbox', { name: 'Verification scope' });
    await scope.click();
    await assertFocused(scope);
    await calendar.waitFor({ state: 'hidden' });
    const body = drawer.locator('.unica-dialog-body');
    assert.ok(
      await body.evaluate((node) => {
        node.scrollTop = node.scrollHeight;
        return node.scrollTop;
      }),
    );

    const reviewer = drawer.getByRole('combobox', { name: 'Backup reviewer' });
    const choices = drawer.getByRole('listbox', { name: 'Matching options', exact: true });
    const picker = drawer.locator(openSurface + '[popover="manual"]:has([role="listbox"])');
    const toast = properties
      .getByRole('region', { name: 'Notifications', exact: true })
      .getByRole('group', { name: 'Document properties saved', exact: true });
    const propertiesButton = properties.getByRole('button', { name: 'Properties', exact: true });
    const reviewerEntries = () =>
      submit.evaluate((button) => new FormData(button.form).getAll('reviewer'));

    await reviewer.fill('Edge reliability');
    await choices.waitFor();
    await assertInFrame(picker);
    await reviewer.press('Escape');
    await choices.waitFor({ state: 'hidden' });
    assert.equal(await drawer.isVisible(), true);
    assert.equal(await reviewer.inputValue(), 'Edge reliability');
    assert.deepEqual(await reviewerEntries(), []);
    assert.equal(await submit.evaluate((button) => !button.form.contains(button)), true);
    await submit.click();
    await assertFocused(reviewer);
    assert.equal(await drawer.isVisible(), true);
    assert.equal(await toast.count(), 0);

    await reviewer.press('ArrowDown');
    await choices
      .getByRole('group', { name: 'Core Infrastructure' })
      .getByRole('option', { name: 'Edge reliability' })
      .click();
    assert.equal(await reviewer.inputValue(), 'Edge reliability');
    assert.deepEqual(await reviewerEntries(), ['edge']);
    const peer = panel(frame('pixel-dark'));
    assert.equal(
      await peer.getByRole('textbox', { name: 'Next verification date' }).inputValue(),
      '15/01/2027',
    );
    assert.equal(
      await peer.getByRole('combobox', { name: 'Backup reviewer' }).inputValue(),
      'Core networking',
    );
    assert.equal(await peer.evaluate((node) => node.matches(':modal')), true);

    await assertInWorkbenchViewport(page, submit);
    await submit.click();
    await drawer.waitFor({ state: 'hidden' });
    await toast.waitFor();
    await assertInWorkbenchViewport(page, toast);
    await propertiesButton.click();
    assert.equal(await date.inputValue(), '20/01/2027');
    assert.equal(await reviewer.inputValue(), 'Edge reliability');

    await reviewer.fill('Core networking');
    await choices.waitFor();
    await reviewer.press('Escape');
    await choices.waitFor({ state: 'hidden' });
    assert.equal(await drawer.isVisible(), true);
    await reviewer.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
    await propertiesButton.click();
    assert.equal(await reviewer.inputValue(), 'Edge reliability');

    await reviewer.fill('Core networking');
    await choices.getByRole('option', { name: 'Core networking' }).click();
    assert.deepEqual(await reviewerEntries(), ['network']);
    await drawer.getByRole('button', { name: 'Cancel' }).click();
    await drawer.waitFor({ state: 'hidden' });
    await propertiesButton.click();
    assert.equal(await reviewer.inputValue(), 'Edge reliability');

    await drawer.getByRole('button', { name: 'Clear selection and search text' }).click();
    assert.deepEqual(await reviewerEntries(), []);
    await submit.click();
    await drawer.waitFor({ state: 'hidden' });
    await propertiesButton.click();
    assert.equal(await reviewer.inputValue(), '');
    await date.fill('31/02/2027');
    await drawer.getByRole('button', { name: 'Cancel' }).click();
    await drawer.waitFor({ state: 'hidden' });
    await properties.getByRole('button', { name: 'Properties', exact: true }).click();
    assert.equal(await date.inputValue(), '20/01/2027');
    await drawer.getByRole('button', { name: 'Cancel' }).click();

    await Promise.all([
      page.waitForURL((url) => url.searchParams.get('item') === '03-document-collection'),
      properties.getByRole('link', { name: 'Runbooks', exact: true }).click(),
    ]);
    const params = new URL(page.url()).searchParams;
    assert.deepEqual(
      ['family', 'scheme', 'vp', 'scale', 'dir'].map((key) => params.get(key)),
      ['all', 'dark', '360', '120', 'rtl'],
    );
    await page
      .locator('[data-wb-scene] iframe.folio-workspace-frame')
      .first()
      .contentFrame()
      .locator('.folio-content-collection')
      .waitFor({ timeout: 20_000 });
    assert.equal(await page.locator('iframe[title="Folio page properties"]').count(), 0);
  },
};

for (const theme of [
  'soft-dark',
  'soft-light',
  'frost-dark',
  'frost-light',
  'pixel-dark',
  'pixel-light',
]) {
  scenarios[`Shared overlay material preserves Popover and calendar radii in ${theme}`] = async ({
    page,
    mount,
  }) => {
    await mount('overlay-material-consumers', { theme });
    const square = theme.startsWith('pixel');

    await page.getByRole('button', { name: 'Open note' }).click();
    const note = page.getByRole('dialog', { name: 'Project note' });
    await note.waitFor();
    assert.equal(await note.getAttribute('popover'), 'auto');
    await assertRadius(note, square ? '0px' : '10px');
    await note.getByRole('button', { name: 'Close popover' }).click();

    for (const name of ['Choose date', 'Choose date range']) {
      await page.getByRole('button', { name, exact: true }).click();
      const calendar = page.getByRole('dialog', { name, exact: true });
      await calendar.getByRole('grid').waitFor();
      assert.equal(await calendar.getAttribute('popover'), 'auto');
      await assertRadius(calendar, square ? '0px' : '12px');
      await page.keyboard.press('Escape');
      await calendar.waitFor({ state: 'hidden' });
    }
  };
}

export default scenarios;
