import assert from 'node:assert/strict';
import { assertFocused, disableFieldSizing, getBox } from '../helpers.mjs';

const day = (root, iso) => root.locator(`[data-unica-calendar-date="${iso}"]`);
const entries = (form) => form.evaluate((node) => [...new FormData(node)]);
const descriptions = (locator) =>
  locator.evaluate((node) =>
    (node.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => node.getRootNode().getElementById(id)?.textContent?.trim() ?? null),
  );
const feedbackGlyphs = (locator) =>
  locator.evaluate((node) => {
    const field = node.closest('.unica-form-field');
    const glyphs = field.querySelectorAll('.unica-input-status, .unica-form-field-feedback-glyph');
    return [...glyphs].map((glyph) => {
      const { display, visibility } = glyph.ownerDocument.defaultView.getComputedStyle(glyph);
      return display !== 'none' && visibility === 'visible';
    });
  });
const initialEntries = [
  ['day', 'neighbor'],
  ['review', '2026-03-04'],
  ['day', '2026-09-11'],
  ['day', '2026-09-13'],
];
const dateField = (editor) => editor.locator('..');
const dateRoot = (editor) => dateField(editor).locator('..');

async function mountDateWidths(page, mount, fallback, options) {
  if (fallback) {
    await page.addInitScript(disableFieldSizing);
  }
  await mount('date-picker-width', options);
  if (fallback) {
    await page.evaluate(disableFieldSizing);
  }
  await page.evaluate(() => document.fonts.ready);
}

export default {
  'Date actions keep the gap beside the editor and the two targets adjacent': async ({
    page,
    mount,
  }) => {
    for (const direction of ['ltr', 'rtl']) {
      await mountDateWidths(page, mount, false, { direction });
      for (const id of ['inline-date', 'inline-range']) {
        const field = dateField(page.locator('#' + id));
        const [clear, calendar] = await field.locator('.unica-date-picker-action').all();
        const a = await getBox(clear);
        const b = await getBox(calendar);
        const editor = await getBox(page.locator('#' + id));
        assert.ok(a.width >= 24 && b.width >= 24);
        assert.equal(
          direction === 'ltr' ? a.x + a.width : b.x + b.width,
          direction === 'ltr' ? b.x : a.x,
        );
        assert.ok(
          (direction === 'ltr' ? a.x - editor.x - editor.width : editor.x - a.x - a.width) >= 4,
        );
        assert.deepEqual(
          await clear.evaluate((node) => [
            getComputedStyle(node).backgroundClip,
            getComputedStyle(node).borderWidth,
          ]),
          ['padding-box', '2px'],
        );
      }
    }
  },

  'Date width fills a flex row and preserves the first calendar click during normalization':
    async ({ page, mount }) => {
      for (const fallback of [false, true]) {
        await mountDateWidths(page, mount, fallback);
        const form = page.getByTestId('date-width-form');
        await form.getByRole('button', { name: 'Populate owned range' }).click();
        for (const [kind, draft] of [
          ['date', '3/4/2026'],
          ['range', '3/4/2026 – 3/6/2026'],
        ]) {
          const input = form.getByRole('textbox', { name: 'Compact ' + kind });
          const trigger = dateRoot(input).locator('[aria-haspopup="dialog"]');
          await input.fill(draft);
          const box = await getBox(trigger);
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { delay: 75 });
          await form.getByRole('dialog').waitFor();
          await page.keyboard.press('Escape');
          await form.getByRole('dialog').waitFor({ state: 'hidden' });
          await assertFocused(trigger);
        }
        await form.evaluate((node) => {
          Object.assign(node.style, { display: 'flex', flexWrap: 'wrap', inlineSize: '560px' });
        });
        for (const kind of ['date', 'range']) {
          const full = form.getByRole('textbox', { name: 'Full ' + kind });
          assert.equal((await getBox(dateRoot(full))).width, 560);
        }
      }
    },

  'Date width follows the displayed value, draft, calendar selection and form reset': async ({
    page,
    mount,
  }) => {
    for (const fallback of [false, true]) {
      await mountDateWidths(page, mount, fallback);
      const form = page.getByTestId('date-width-form');
      const full = form.getByRole('textbox', { name: 'Full date' });
      const compact = form.getByRole('textbox', { name: 'Compact date' });
      const field = dateField(compact);
      const width = async () => (await getBox(field)).width;
      const range = form.getByRole('textbox', { name: 'Compact range' });
      const fullRange = form.getByRole('textbox', { name: 'Full range' });
      const panel = form.getByRole('dialog', { name: 'Choose date', exact: true });
      const positionedPanel = panel.and(page.locator('[data-side]'));
      const root = dateRoot(compact);
      const initialWidth = await width();
      const clear = root.getByRole('button', { name: 'Clear date' });
      const calendar = root.getByRole('button', { name: 'Choose date', exact: true });
      const rangeRoot = dateRoot(range);

      assert.equal((await getBox(form)).width, 320);
      assert.equal((await getBox(dateField(full))).width, 320);
      assert.equal((await getBox(dateField(fullRange))).width, 320);
      assert.ok(initialWidth < 300);
      const emptyRangeWidth = (await getBox(rangeRoot)).width;
      assert.ok(emptyRangeWidth > initialWidth && emptyRangeWidth < 320);
      assert.equal((await getBox(root)).width, initialWidth);
      const fieldBox = await getBox(field);
      const calendarBox = await getBox(calendar);
      assert.ok(calendarBox.x + calendarBox.width <= fieldBox.x + fieldBox.width);
      assert.ok(fieldBox.x + fieldBox.width - calendarBox.x - calendarBox.width <= 16);
      assert.equal(
        await field.evaluate((node) => getComputedStyle(node).display),
        fallback ? 'inline-grid' : 'inline-flex',
      );

      await full.press('Alt+ArrowDown');
      await positionedPanel.waitFor();
      const panelWidth = (await getBox(panel)).width;
      await page.keyboard.press('Escape');
      await compact.press('Alt+ArrowDown');
      await positionedPanel.waitFor();
      assert.equal((await getBox(panel)).width, panelWidth);
      await page.keyboard.press('Escape');
      await assertFocused(calendar);

      await compact.fill('0');
      const singleDigit = await width();
      await compact.fill('03/');
      assert.equal(await compact.inputValue(), '03/');
      assert.ok((await width()) > singleDigit);
      assert.ok((await width()) < initialWidth);
      assert.deepEqual(await entries(form), []);
      await compact.blur();
      const error = root.getByRole('status');
      await error.waitFor();
      assert.ok((await width()) < initialWidth);
      assert.equal((await getBox(error)).width, await width());
      await calendar.press('Enter');
      await positionedPanel.waitFor();
      await day(panel, '2026-03-19').click();
      await assertFocused(calendar);
      assert.equal(await compact.inputValue(), '03/19/2026');
      assert.equal(await width(), initialWidth);
      assert.deepEqual(await entries(form), [['review', '2026-03-19']]);

      await clear.click();
      assert.equal(await compact.inputValue(), '');
      assert.equal(await clear.count(), 0);
      assert.ok((await width()) < initialWidth);
      assert.deepEqual(await entries(form), []);
      if (fallback) {
        assert.equal(await field.locator('.unica-input-sizer').textContent(), 'MM/DD/YYYY');
        assert.equal(
          await dateField(range).locator('.unica-input-sizer').textContent(),
          'MM/DD/YYYY – MM/DD/YYYY',
        );
      }
      await form.getByRole('button', { name: 'Reset field widths' }).click();
      assert.equal(await compact.inputValue(), '03/04/2026');
      // The native reset restores the text before React commits the clear action.
      await clear.waitFor();
      assert.equal(await width(), initialWidth);

      await compact.focus();
      await compact.evaluate((node) => {
        node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
        const preedit = '03/04/202624';
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(
          node,
          preedit,
        );
        node.dispatchEvent(
          new InputEvent('input', {
            bubbles: true,
            inputType: 'insertCompositionText',
            isComposing: true,
            data: preedit,
          }),
        );
      });
      assert.equal(await compact.inputValue(), '03/04/202624');
      assert.ok((await width()) > initialWidth);
      assert.deepEqual(await entries(form), []);
      await form.evaluate((node) => node.reset());
      assert.equal(await width(), initialWidth);

      await form.getByRole('button', { name: 'Populate owned range' }).click();
      assert.equal(await range.inputValue(), '03/04/2026 – 03/06/2026');
      assert.ok((await getBox(rangeRoot)).width > initialWidth);
      await form.getByRole('button', { name: 'Switch date locale' }).click();
      assert.equal(await compact.inputValue(), '04.03.2026');
      assert.equal(await range.inputValue(), '04.03.2026 – 06.03.2026');
      if (fallback) {
        assert.equal(await field.locator('.unica-input-sizer').textContent(), '04.03.2026');
        assert.equal(
          await dateField(range).locator('.unica-input-sizer').textContent(),
          '04.03.2026 – 06.03.2026',
        );
      }
      const ownedWidth = (await getBox(rangeRoot)).width;
      await range.fill('2026-03-07 – 2026-03-09');
      assert.equal(await range.inputValue(), '04.03.2026 – 06.03.2026');
      assert.equal((await getBox(rangeRoot)).width, ownedWidth);
      await range.fill('04.03');
      assert.ok((await getBox(rangeRoot)).width < ownedWidth);
      assert.deepEqual(await entries(form), [['review', '2026-03-04']]);
      await form.evaluate((node) => node.reset());
      assert.equal(await range.inputValue(), '04.03.2026 – 06.03.2026');
      assert.equal((await getBox(rangeRoot)).width, ownedWidth);
      assert.deepEqual(await entries(form), [
        ['review', '2026-03-04'],
        ['from', '2026-03-04'],
        ['through', '2026-03-06'],
      ]);
    }
  },

  'Full date fields fill their block slot within authored inline margins': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await mountDateWidths(page, mount, false);
    const device = await page.context().newCDPSession(page);
    await device.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const slot = page.getByTestId('inset-date-fields');
    for (const [label, actionName] of [
      ['Inset date', 'Choose date'],
      ['Inset range', 'Choose date range'],
    ]) {
      const editor = slot.getByRole('textbox', { name: label });
      const root = dateRoot(editor);
      const slotBox = await getBox(slot);
      const rootBox = await getBox(root);
      const fieldBox = await getBox(dateField(editor));
      assert.equal(slotBox.width, 180);
      assert.equal(rootBox.x, slotBox.x + 12);
      assert.equal(rootBox.width, slotBox.width - 24);
      assert.equal(fieldBox.x, rootBox.x);
      assert.equal(fieldBox.width, rootBox.width);

      const actions = await root.getByRole('button').all();
      assert.equal(actions.length, 2);
      for (const action of actions) {
        const box = await getBox(action);
        assert.deepEqual([box.width, box.height], [44, 44]);
        assert.ok(box.x >= fieldBox.x && box.x + box.width <= fieldBox.x + fieldBox.width);
      }

      const calendar = root.getByRole('button', { name: actionName, exact: true });
      await calendar.click({ position: { x: 41, y: 22 } });
      await root.getByRole('dialog', { name: actionName, exact: true }).waitFor();
      await page.keyboard.press('Escape');
      await assertFocused(calendar);
    }
    await device.detach();
  },

  'Compact date properties honor their slot and keep coarse actions at 120% text': async ({
    page,
    mount,
  }) => {
    await mountDateWidths(page, mount, false);
    const wide = page.getByTestId('wide-date-properties');
    for (const [kind, name] of [
      ['date', 'Verified on'],
      ['range', 'Reporting window'],
    ]) {
      const inline = wide.getByRole('textbox', { name });
      const wideLabel = await getBox(wide.locator(`label[for="inline-${kind}"]`));
      const wideEditor = await getBox(inline);
      assert.ok(wideEditor.x > wideLabel.x + wideLabel.width);
      assert.ok(wideEditor.y < wideLabel.y + wideLabel.height);
    }

    await page.setViewportSize({ width: 390, height: 720 });
    await mountDateWidths(page, mount, true, { textScale: 120, direction: 'rtl' });
    const device = await page.context().newCDPSession(page);
    await device.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const properties = page.getByTestId('compact-date-properties');
    const propertiesWidth = (await getBox(properties)).width;
    for (const locale of ['en-US', 'ru-RU']) {
      if (locale === 'ru-RU') {
        await page.getByRole('button', { name: 'Switch date locale' }).click();
      }
      for (const [kind, name] of [
        ['date', 'Choose date'],
        ['range', 'Choose date range'],
      ]) {
        const root = properties.getByTestId(`${kind}-property-editor`);
        const editor = root.getByRole('textbox');
        const label = properties.locator(`label[for="property-${kind}"]`);
        const rootBox = await getBox(root);
        const slot = await getBox(root.locator('..'));
        const labelBox = await getBox(label);
        assert.ok(rootBox.y >= labelBox.y + labelBox.height);
        assert.equal(slot.width, propertiesWidth);
        assert.ok(rootBox.x >= slot.x && rootBox.x + rootBox.width <= slot.x + slot.width);
        assert.ok((await getBox(editor)).width >= 28);
        const parts = [];
        const actions = await root.getByRole('button').all();
        assert.equal(actions.length, 2);
        for (const action of actions) {
          const box = await getBox(action);
          assert.deepEqual([box.width, box.height], [44, 44]);
          assert.equal(
            await action.evaluate((node) => {
              const box = node.getBoundingClientRect();
              return node.contains(
                document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
              );
            }),
            true,
          );
          parts.push(box);
        }
        for (const part of [
          editor,
          root.locator('.unica-input-status'),
          root.locator('.unica-input-spinner'),
        ]) {
          parts.push(await getBox(part));
        }
        parts.sort((left, right) => left.x - right.x);
        for (const [i, part] of parts.entries()) {
          assert.ok(part.x >= rootBox.x && part.x + part.width <= rootBox.x + rootBox.width);
          if (i > 0) {
            assert.ok(part.x >= parts[i - 1].x + parts[i - 1].width);
          }
        }
        await editor.press('End');
        const text = await editor.inputValue();
        await editor.press('Backspace');
        assert.equal(await editor.inputValue(), text.slice(0, -1));
        const calendar = root.getByRole('button', { name, exact: true });
        await calendar.click();
        const panel = root.getByRole('dialog', { name, exact: true });
        await panel.and(page.locator('[data-side]')).waitFor();
        const bounds = await getBox(panel);
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390);
        await page.keyboard.press('Escape');
        await assertFocused(calendar);
        await editor.fill(text);
        await editor.blur();
      }
    }
    await device.detach();
  },

  'Date and range picker actions keep their touch targets at every field size': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 360, height: 720 });
    await mount('date-picker-sizes');
    const device = await page.context().newCDPSession(page);
    for (const coarse of [false, true]) {
      await device.send('Emulation.setTouchEmulationEnabled', { enabled: coarse });
      assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), coarse);
      for (const [size, desktop] of Object.entries({ s: 24, m: 28, l: 34 })) {
        const actions = page.getByTestId(size).getByRole('button');
        assert.equal(await actions.count(), 4);
        for (const action of await actions.all()) {
          const box = await getBox(action);
          const target = coarse ? 44 : desktop;
          assert.deepEqual([box.width, box.height], [target, target], size);
        }
      }
    }
    await device.detach();
  },

  'Date fields preserve pending confirmation and reset native text, validity and FormData synchronously':
    async ({ page, mount }) => {
      await mount('date-pickers');
      const form = page.getByTestId('date-form');
      const input = page.getByRole('textbox', { name: 'Review date', exact: true });
      const range = page.getByRole('textbox', { name: 'Review period' });
      assert.equal(await page.getByRole('textbox', { name: 'Reminder date' }).inputValue(), '');
      assert.deepEqual(await entries(form), initialEntries);
      await input.fill('03/04/202');
      await page
        .getByRole('button', { name: 'Use US format' })
        .evaluate((button) => button.click());
      await input.press('6');
      assert.equal(await input.inputValue(), '03/04/2026');
      assert.equal(await input.evaluate((node) => node.checkValidity()), false);
      assert.deepEqual(
        (await entries(form)).filter(([name]) => name === 'review'),
        [],
      );
      await input.blur();
      assert.equal(await input.getAttribute('aria-invalid'), 'true');
      assert.equal(await page.getByText('Date available', { exact: true }).count(), 0);
      assert.equal(await page.getByText('Use the review calendar.').count(), 1);
      assert.equal(await page.getByText('Local time', { exact: true }).count(), 1);
      const reason = page.getByText(/^Available through /);
      await reason.waitFor();
      assert.deepEqual(await descriptions(input), [
        'Use the review calendar.',
        (await reason.textContent()).trim(),
        'Local time',
      ]);
      assert.deepEqual(await feedbackGlyphs(input), [true, false]);

      const sameSpelling = await form.evaluate((node) => {
        const editor = [...node.elements].find(
          (control) => control.localName === 'input' && control.type === 'text',
        );
        node.addEventListener('reset', (event) => event.preventDefault(), { once: true });
        node.reset();
        const canceled = { ok: editor.checkValidity(), entries: [...new FormData(node)] };
        node.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
        const synthetic = editor.checkValidity();
        node.reset();
        return {
          canceled,
          synthetic,
          value: editor.value,
          ok: editor.checkValidity(),
          entries: [...new FormData(node)],
        };
      });
      assert.equal(sameSpelling.canceled.ok, false);
      assert.equal(
        sameSpelling.canceled.entries.some(([name]) => name === 'review'),
        false,
      );
      assert.equal(sameSpelling.synthetic, false);
      assert.equal(sameSpelling.value, '03/04/2026');
      assert.equal(sameSpelling.ok, true);
      assert.deepEqual(sameSpelling.entries, initialEntries);
      await page.getByText('Date available', { exact: true }).waitFor();
      assert.deepEqual(await descriptions(input), [
        'Use the review calendar.',
        'Date available',
        'Local time',
      ]);
      assert.deepEqual(await feedbackGlyphs(input), [true, false]);

      await range.fill('2026-09-14 – 2026-09-20');
      assert.deepEqual(await entries(form), initialEntries.slice(0, 2));
      await page
        .getByRole('button', { name: 'Toggle range interiors' })
        .evaluate((button) => button.click());
      await page.getByText('Press Enter to confirm this date range.').waitFor();
      assert.deepEqual(await entries(form), initialEntries.slice(0, 2));
      assert.equal(await page.getByTestId('changes').textContent(), '[]');

      // The trigger must not confirm the newly available text. Reset keeps panel focus.
      const trigger = page.getByRole('button', { name: 'Choose date range', exact: true });
      await trigger.press('Enter');
      const panel = page.getByRole('dialog', { name: 'Choose date range' });
      await assertFocused(day(panel, '2026-09-11'));
      assert.deepEqual(await entries(form), initialEntries.slice(0, 2));
      assert.deepEqual(
        await form.evaluate((node) => {
          node.reset();
          return [...new FormData(node)];
        }),
        initialEntries,
      );
      await assertFocused(day(panel, '2026-09-11'));
      await page.keyboard.press('Escape');

      await input.fill('wrong');
      const fields = page.getByTestId('external-fields');
      await fields.evaluate((node) => {
        node.disabled = true;
      });
      await page.waitForFunction(
        () => document.querySelector('fieldset input[type=text]').value === '03/04/2026',
      );
      assert.deepEqual(
        await fields.evaluate((node) => {
          node.disabled = false;
          return [...new FormData(document.querySelector('form'))];
        }),
        initialEntries.filter(([name]) => name !== 'review'),
      );
      assert.equal(await input.inputValue(), 'wrong');
      await page.getByRole('button', { name: 'Reset dates' }).click();
      assert.deepEqual(await entries(form), initialEntries);
    },

  'A real reset retires an IME final input that arrives after compositionend': async ({
    page,
    mount,
  }) => {
    await mount('date-pickers');
    const input = page.getByRole('textbox', { name: 'Review date', exact: true });
    const result = await input.evaluate((node) => {
      const form = node.form;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      node.focus();
      node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      setter.call(node, '2026-03-15');
      node.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          isComposing: true,
          inputType: 'insertCompositionText',
        }),
      );
      const during = [...new FormData(form)];
      node.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true, data: '2026-03-15' }),
      );
      form.reset();
      setter.call(node, '2026-03-15');
      node.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '2026-03-15' }),
      );
      return { during, after: [...new FormData(form)], visible: node.value };
    });
    assert.deepEqual(
      result.during,
      initialEntries.filter(([name]) => name !== 'review'),
    );
    assert.deepEqual(result.after, initialEntries);
    assert.equal(result.visible, '04/03/2026');
    assert.equal(await page.getByTestId('changes').textContent(), '[]');
    const afterPaste = await input.evaluate((node) => {
      const form = node.form;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      setter.call(node, '2026-03-15');
      node.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          isComposing: true,
          inputType: 'insertCompositionText',
        }),
      );
      node.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true, data: '2026-03-15' }),
      );
      form.reset();
      node.dispatchEvent(
        new InputEvent('beforeinput', {
          bubbles: true,
          cancelable: true,
          inputType: 'insertFromPaste',
          data: '2026-03-16',
        }),
      );
      setter.call(node, '2026-03-16');
      node.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          inputType: 'insertFromPaste',
          data: '2026-03-16',
        }),
      );
      // The retired composition may still deliver its stale insert after the paste.
      setter.call(node, '2026-03-15');
      node.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '2026-03-15' }),
      );
      return { value: node.value, entries: [...new FormData(form)] };
    });
    assert.equal(afterPaste.value, '2026-03-16');
    assert.equal(afterPaste.entries.find(([name]) => name === 'review')?.[1], '2026-03-16');
    assert.deepEqual(JSON.parse(await page.getByTestId('changes').textContent()), [
      ['single', '2026-03-16'],
    ]);
  },

  'Calendar keeps one roving target, mirrors arrows and accepts only a complete allowed range':
    async ({ page, mount }) => {
      await mount('date-pickers', {
        direction: 'rtl',
        textScale: 120,
        forcedColors: 'active',
        reducedMotion: 'reduce',
      });
      const calendar = page.getByTestId('range-calendar');
      assert.equal(await calendar.getByRole('grid').count(), 2);
      assert.equal(await calendar.locator('[role="grid"] button[tabindex="0"]').count(), 1);
      await day(calendar, '2026-09-14').focus();
      await page.keyboard.press('ArrowRight');
      await assertFocused(day(calendar, '2026-09-13'));
      await page.keyboard.press('Home');
      await assertFocused(day(calendar, '2026-09-07'));
      await day(calendar, '2026-09-14').press('Enter');
      assert.equal(await calendar.locator('[role=tooltip]:popover-open').count(), 0);
      assert.equal(
        await day(calendar, '2026-09-11').locator('..').getAttribute('aria-selected'),
        'true',
      );
      await day(calendar, '2026-09-18').press('Enter');
      await calendar
        .locator('[role=tooltip]:popover-open')
        .filter({ hasText: 'Review team unavailable' })
        .waitFor();
      assert.equal(await page.getByTestId('changes').textContent(), '[]');
      await day(calendar, '2026-09-17').hover();
      assert.equal(
        await day(calendar, '2026-09-17').locator('..').getAttribute('aria-selected'),
        'false',
      );
      await day(calendar, '2026-09-17').press('Enter');
      assert.deepEqual(JSON.parse(await page.getByTestId('changes').textContent()), [
        ['calendar', ['2026-09-14', '2026-09-17']],
      ]);
    },

  'Nested date panel, tooltip and period selector each consume their own Escape and repair lost focus':
    async ({ page, mount }) => {
      await page.setViewportSize({ width: 800, height: 690 });
      await mount('date-pickers');
      await page.getByRole('button', { name: 'Open date drawer' }).click();
      const drawer = page.getByRole('dialog', { name: 'Review settings' });
      const trigger = drawer.getByRole('button', { name: 'Choose date', exact: true });
      await trigger.click();
      const panel = drawer.getByRole('dialog', { name: 'Choose date', exact: true });
      assert.equal(await panel.getAttribute('popover'), 'auto');
      const selector = panel.getByRole('button', { name: 'Choose month, September' });
      await selector.click();
      await panel.getByRole('grid', { name: 'Choose month, September' }).waitFor();
      await page.keyboard.press('Escape');
      await assertFocused(selector);
      await day(panel, '2026-09-17').focus();
      await page.keyboard.press('ArrowRight');
      await panel.locator('[role=tooltip]:popover-open').waitFor();
      await page.keyboard.press('Escape');
      await panel.locator('[role=tooltip]:popover-open').waitFor({ state: 'hidden' });
      await panel.getByRole('grid').waitFor();
      await assertFocused(day(panel, '2026-09-18'));

      const today = panel.getByRole('button', { name: 'Today', exact: true });
      await today.focus();
      await drawer
        .getByRole('button', { name: 'Restrict in drawer' })
        .evaluate((button) => button.click());
      await today.waitFor({ state: 'detached' });
      await assertFocused(day(panel, '2026-09-15'));
      await page.keyboard.press('ArrowLeft');
      await assertFocused(day(panel, '2026-09-14'));
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden' });
      await assertFocused(trigger);
      await page.keyboard.press('Escape');
      await drawer.waitFor({ state: 'hidden' });
    },

  'Calendar keeps the active date when drilling the year and respects a same-stack explicit blur':
    async ({ page, mount }) => {
      await mount('date-pickers');
      const year = page.getByTestId('year-calendar');
      await day(year, '2026-12-31').focus();
      await year.getByRole('button', { name: 'Choose year, 2026' }).click();
      await year.getByRole('button', { name: '2027', exact: true }).click();
      await assertFocused(day(year, '2027-12-31'));

      const active = await page
        .getByRole('button', { name: 'Blur then restrict' })
        .evaluate((button) => {
          button.click();
          return document.activeElement?.tagName;
        });
      assert.equal(active, 'BODY');
    },

  'Alt Down shows the keyboard focus ring and reason after a pointer enters the editor': async ({
    page,
    mount,
  }) => {
    await mount('date-pickers');
    const input = page.getByRole('textbox', { name: 'Unavailable review date' });
    await input.click();
    await input.press('Alt+ArrowDown');
    const panel = page.getByRole('dialog', { name: 'Choose date', exact: true });
    const active = day(panel, '2026-09-18');
    await assertFocused(active);
    const outline = await active.evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.outlineStyle, style.outlineWidth, style.outlineOffset];
    });
    assert.deepEqual(outline, ['solid', '2px', '1px']);
    const reason = panel.locator('[role=tooltip]:popover-open');
    await reason.filter({ hasText: 'Review team unavailable' }).waitFor();
    await page.keyboard.press('Escape');
    await reason.waitFor({ state: 'hidden' });
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    const field = input.locator('../..');
    await field.getByRole('button', { name: 'Choose date', exact: true }).click();
    await panel.waitFor();
    assert.equal(await active.evaluate((node) => node.matches(':focus')), false);
  },

  'Range picker reserves the footer before the first point': async ({ page, mount }) => {
    await page.setViewportSize({ width: 800, height: 720 });
    await mount('date-pickers', { textScale: 120 });
    await page.getByRole('textbox', { name: 'Review period' }).press('Alt+ArrowDown');
    const panel = page.getByRole('dialog', { name: 'Choose date range' });
    await panel.and(page.locator('[data-side]')).waitFor();
    const first = day(panel, '2026-09-12');
    const before = await panel.evaluate((node) => node.getBoundingClientRect().height);
    await first.click();
    await panel.getByText(/First date/).waitFor();
    assert.equal(await panel.evaluate((node) => node.getBoundingClientRect().height), before);
    await day(panel, '2026-09-17').hover();
    assert.equal(await panel.evaluate((node) => node.getBoundingClientRect().height), before);
  },

  'Calendar and early date input hydrate in a shadow or same-origin frame despite different Intl projections':
    async ({ page, mount, renderFixture }) => {
      const html = await renderFixture('date-ssr');
      for (const framed of [false, true]) {
        await mount('date-hydration');
        const host = framed
          ? page.locator('iframe[title="Date hydration frame"]')
          : page.getByTestId('shadow-date-root');
        const before = await host.evaluate(
          (node, { html, framed }) => {
            let root;
            if (framed) {
              root = node.contentDocument.body;
            } else {
              root = document.createElement('div');
              node.attachShadow({ mode: 'open' }).append(root);
            }
            root.innerHTML = html;
            const form = root.querySelector('form');
            const input = form.querySelector('input');
            input.identityBeforeHydration = true;
            input.value = '12/02/2027';
            const nativeDateTimeFormat = Intl.DateTimeFormat;
            Intl.DateTimeFormat = new Proxy(nativeDateTimeFormat, {
              construct(target, [locale, options]) {
                return new target(locale === 'en-GB' ? 'en-US' : locale, options);
              },
            });
            Object.defineProperty(Intl.Locale.prototype, 'getWeekInfo', {
              configurable: true,
              value: () => ({ firstDay: 7 }),
            });
            const unavailable = form.querySelector('[data-testid="ssr-unavailable-date"] input');
            return {
              entries: [...new FormData(form)],
              firstDay: root.querySelector('[role=columnheader]').getAttribute('aria-label'),
              unavailableDescriptions: unavailable
                .getAttribute('aria-describedby')
                .split(/\s+/)
                .map((id) => unavailable.getRootNode().getElementById(id)?.textContent ?? null),
            };
          },
          { html, framed },
        );
        assert.deepEqual(before.entries, [['review', '2027-02-10']]);
        assert.equal(before.firstDay, 'Monday');
        assert.deepEqual(before.unavailableDescriptions, [
          'Use the official publication stamp.',
          'Published dates use the archive window.',
          'Local calendar',
        ]);
        await page
          .getByRole('button', {
            name: framed ? 'Hydrate framed date fields' : 'Hydrate shadow date fields',
          })
          .click();
        const scope = framed ? page.frameLocator('iframe[title="Date hydration frame"]') : page;
        const form = scope.getByTestId('ssr-date-form');
        await form.and(scope.locator('[data-hydrated]')).waitFor();
        assert.equal(
          await form.evaluate((node) => node.querySelector('input').identityBeforeHydration),
          true,
        );
        assert.equal(await scope.getByTestId('ssr-answer').textContent(), '2027-02-12');
        assert.deepEqual(await entries(form), [['review', '2027-02-12']]);
        const publishedDate = form.getByRole('textbox', { name: 'Published date' });
        const reason = form.getByText(/^Available from /);
        await reason.waitFor();
        assert.deepEqual(await descriptions(publishedDate), [
          'Use the official publication stamp.',
          (await reason.textContent()).trim(),
          'Local calendar',
        ]);
        assert.equal(await page.getByTestId('date-hydration-errors').textContent(), '');
        assert.equal(
          await form.getByRole('columnheader').first().getAttribute('aria-label'),
          'Sunday',
        );
      }
    },

  'Date width hydrates measured dates and follows pre-hydration drafts in the fallback layout':
    async ({ page, mount, renderFixture }) => {
      const html = await renderFixture('date-ssr');
      await page.addInitScript(disableFieldSizing);
      await mount('date-hydration');
      await page.evaluate(disableFieldSizing);
      const host = page.getByTestId('date-ssr-root');
      await host.evaluate((node, source) => {
        node.innerHTML = source;
      }, html);

      const form = host.getByTestId('ssr-date-form');
      const single = form.getByRole('textbox', { name: 'Server review date' });
      const range = form.getByRole('textbox', { name: 'Server review period' });
      const sample = (input) => dateField(input).locator('.unica-input-sizer');
      const initialSingle = await getBox(dateRoot(single));
      const initialRange = await getBox(dateRoot(range));
      assert.equal(await sample(single).textContent(), '10/02/2027');
      assert.equal(await sample(range).textContent(), '10/02/2027 – 12/02/2027');
      assert.ok(initialRange.width > initialSingle.width);

      await single.fill('12/02');
      await range.fill('12/02/2027');
      await page.getByRole('button', { name: 'Hydrate local date fields' }).click();
      await form.and(page.locator('[data-hydrated]')).waitFor();
      assert.equal(await single.inputValue(), '12/02');
      assert.equal(await range.inputValue(), '12/02/2027');
      assert.equal(await sample(single).textContent(), '12/02');
      assert.equal(await sample(range).textContent(), '12/02/2027');
      assert.ok((await getBox(dateRoot(single))).width < initialSingle.width);
      assert.ok((await getBox(dateRoot(range))).width < initialRange.width);
      assert.deepEqual(await entries(form), []);
      assert.equal(await page.getByTestId('date-hydration-errors').textContent(), '');
    },
};
