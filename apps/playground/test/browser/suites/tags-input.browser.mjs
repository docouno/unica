import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

const region = (page, mode) => page.getByRole('region', { name: 'Authority ' + mode, exact: true });
const textbox = (scope, name) => scope.getByRole('textbox', { name, exact: true });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const remove = (scope, value) => button(scope, 'Remove ' + value);
const data = (form, name = 'tag') =>
  form.evaluate((node, key) => new FormData(node).getAll(key), name);
const observations = async (scope) => JSON.parse(await scope.locator('output').textContent());
const live = (scope) => scope.locator('[aria-live="polite"]');
const activateWithoutFocus = (scope, name) => button(scope, name).evaluate((node) => node.click());
const paste = (input, next) =>
  input.evaluate((node, text) => {
    const contents = new DataTransfer();
    contents.setData('text/plain', text);
    node.dispatchEvent(
      new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: contents }),
    );
  }, next);

export default {
  'TagsInput keeps native form data and validity synchronous across all authorities': async ({
    page,
    mount,
  }) => {
    await mount('tags-input');
    for (const mode of ['local', 'list', 'draft', 'both']) {
      const scope = region(page, mode);
      const form = scope.getByRole('form', { name: 'Form ' + mode, exact: true });
      const editor = textbox(scope, 'Tags ' + mode);
      assert.equal(await editor.getAttribute('aria-required'), 'true');
      await editor.fill('C');
      assert.equal(await form.evaluate((node) => node.checkValidity()), false);
      await button(scope, 'Send').click();
      await assertFocused(editor);
      assert.equal(await editor.getAttribute('aria-invalid'), 'true');
      const descriptions = await editor.evaluate((node) =>
        node
          .getAttribute('aria-describedby')
          .split(' ')
          .map((id) => document.getElementById(id)?.textContent),
      );
      assert.deepEqual(descriptions, [
        'Separate topics with a new line.',
        'External note',
        'Add or clear the draft before continuing.',
        '2 / 4',
      ]);
      await editor.press('Enter');
      await remove(scope, 'C').waitFor();
      assert.equal(await editor.inputValue(), '');
      assert.deepEqual(await data(form), ['subject', 'A', 'B', 'C']);
      const scenarioLog = await observations(scope);
      assert.deepEqual(scenarioLog.slice(-2), [
        [
          'list',
          ['A', 'B', 'C'],
          mode === 'local' || mode === 'draft' ? ['subject', 'A', 'B', 'C'] : ['subject', 'A', 'B'],
        ],
        ['draft', '', ['subject', 'A', 'B', 'C']],
      ]);
      const result = await form.evaluate((node) => {
        let submits = 0;
        node.addEventListener(
          'submit',
          () => {
            submits++;
          },
          { once: true },
        );
        node.reset();
        const valid = node.checkValidity();
        node.requestSubmit();
        return {
          valid,
          submits,
          entries: new FormData(node).getAll('tag'),
          draft: node.querySelector('textarea').value,
        };
      });
      assert.deepEqual(result, {
        valid: mode !== 'local',
        submits: mode === 'local' ? 0 : 1,
        entries:
          mode === 'list' || mode === 'both' ? ['subject', 'A', 'B', 'C'] : ['subject', 'A', 'B'],
        draft: mode === 'local' ? 'Initial draft' : '',
      });
    }
  },

  'TagsInput preserves a pending draft through cancelled and synthetic reset and follows the new form owner':
    async ({ page, mount }) => {
      await mount('tags-input');
      const scope = region(page, 'list');
      const editor = textbox(scope, 'Tags list');
      const form = scope.getByRole('form', { name: 'Form list', exact: true });
      await editor.fill('Unadded');
      await button(scope, 'Send').click();
      const before = await observations(scope);
      await form.evaluate((node) => {
        node.addEventListener('reset', (event) => event.preventDefault(), { once: true });
        node.reset();
        node.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
      });
      assert.equal(await editor.inputValue(), 'Unadded');
      assert.equal(await editor.getAttribute('aria-invalid'), 'true');
      assert.deepEqual(await observations(scope), before);
      await button(scope, 'Move outside form').click();
      await editor.fill('Outside');
      await button(scope, 'Change form owner').click();
      const other = scope.getByRole('form', { name: 'External form list' });
      assert.deepEqual(await data(form), ['subject']);
      assert.deepEqual(await data(other), ['A', 'B']);
      await form.evaluate((node) => node.reset());
      assert.equal(await editor.inputValue(), 'Outside');
      const reset = await other.evaluate((node) => {
        node.reset();
        return [node.checkValidity(), ...new FormData(node).getAll('tag')];
      });
      assert.deepEqual(reset, [true, 'A', 'B']);
      assert.equal(await editor.inputValue(), '');

      const local = region(page, 'local');
      const localEditor = textbox(local, 'Tags local');
      const localForm = local.getByRole('form', { name: 'Form local', exact: true });
      await remove(local, 'A').click();
      await localEditor.fill('A');
      await localEditor.press('Enter');
      assert.deepEqual(await data(localForm), ['subject', 'B', 'A']);
      assert.deepEqual(
        await localForm.evaluate((node) => {
          node.reset();
          return new FormData(node).getAll('tag');
        }),
        ['subject', 'A', 'B'],
      );
    },

  'TagsInput checks accepted required values and draft in native focus order and preserves implicit submit':
    async ({ page, mount }) => {
      await mount('tags-input');
      const ordered = page.getByRole('form', { name: 'Validation order' });
      const before = textbox(ordered, 'Required before');
      const after = textbox(ordered, 'Required after');
      const editor = textbox(ordered, 'Required topics');
      const send = button(ordered, 'Send ordered form');
      assert.equal(await editor.getAttribute('aria-required'), 'true');
      assert.equal(await editor.getAttribute('aria-invalid'), null);
      await editor.fill('First');
      await after.focus();
      assert.equal(await ordered.evaluate((node) => node.checkValidity()), false);
      await assertFocused(after);
      await send.click();
      await assertFocused(before);
      await before.fill('Before');
      await send.click();
      await assertFocused(editor);
      await ordered.getByText('Add or clear the draft before continuing.').waitFor();
      await editor.fill('');
      await send.click();
      await assertFocused(editor);
      await ordered.getByText('Add at least one tag.').waitFor();
      await editor.fill('First');
      await editor.press('Enter');
      await send.click();
      await assertFocused(after);
      assert.equal(await editor.getAttribute('aria-invalid'), null);

      const implicit = page.getByRole('form', { name: 'Implicit form' });
      const subject = textbox(implicit, 'Implicit subject');
      const implicitEditor = textbox(implicit, 'Implicit tags');
      await subject.press('Enter');
      assert.equal(await implicit.getAttribute('data-submits'), '1');
      await implicitEditor.fill('B');
      await subject.press('Enter');
      await assertFocused(implicitEditor);
      assert.equal(await implicit.getAttribute('data-submits'), '1');
      await button(page, 'Read only implicit').click();
      await subject.press('Enter');
      assert.equal(await implicit.getAttribute('data-submits'), '2');
      assert.equal(await implicitEditor.inputValue(), 'A');
      await implicit.getByRole('group', { name: 'Unadded draft' }).getByText('B').waitFor();
      assert.deepEqual(await data(implicit), ['A']);
      await button(page, 'Disable implicit').click();
      await subject.press('Enter');
      assert.equal(await implicit.getAttribute('data-submits'), '3');
      assert.deepEqual(await data(implicit), []);
    },

  'TagsInput retains the exact failed paste and only reacts to controlled confirmation in the first commit':
    async ({ page, mount }) => {
      await mount('tags-input');
      const scope = region(page, 'both');
      const editor = textbox(scope, 'Tags both');
      const form = scope.getByRole('form', { name: 'Form both', exact: true });
      await editor.fill('Prefix suffix');
      await editor.evaluate((node) => node.setSelectionRange(6, 6));
      await paste(editor, '\r\nblank\r\n');
      assert.equal(await editor.inputValue(), 'Prefix\nblank\n suffix');
      assert.equal(await editor.evaluate((node) => node.selectionStart), 13);
      assert.equal(await editor.getAttribute('aria-invalid'), 'true');
      assert.deepEqual(await data(form), ['subject', 'A', 'B']);
      await scope
        .locator('.unica-form-field-feedback')
        .getByText(/Line 2: Each tag/)
        .waitFor();

      await editor.fill('ok');
      await editor.evaluate((node) => node.setSelectionRange(2, 2));
      await activateWithoutFocus(scope, 'Hold owned draft');
      await paste(editor, '\nbad');
      assert.equal(await editor.inputValue(), 'ok');
      assert.equal(await editor.getAttribute('aria-invalid'), null);
      assert.match(await live(scope).textContent(), /Line 2/);
      await activateWithoutFocus(scope, 'Hold owned draft');
      await activateWithoutFocus(scope, 'Decline');
      await editor.fill('');
      await paste(editor, 'one\ntwo');
      assert.equal(await editor.inputValue(), 'one\ntwo');
      assert.deepEqual((await observations(scope)).slice(-2), [
        ['list', ['A', 'B', 'one', 'two'], ['subject', 'A', 'B']],
        ['draft', 'one\ntwo', ['subject', 'A', 'B']],
      ]);
      await activateWithoutFocus(scope, 'Apply later');
      assert.deepEqual(await data(form), ['subject', 'A', 'B', 'one', 'two']);
      assert.equal(await editor.inputValue(), 'one\ntwo');
      assert.doesNotMatch(await live(scope).textContent(), /added\.$/);

      await activateWithoutFocus(scope, 'Keep only B');
      await activateWithoutFocus(scope, 'Commit and replace draft');
      await editor.fill('Replacement candidate');
      await editor.press('Enter');
      assert.equal(await editor.inputValue(), 'New owner draft');
      assert.deepEqual((await observations(scope)).slice(-2), [
        ['list', ['B', 'Replacement candidate'], ['subject', 'B']],
        ['flushed', ['B', 'Replacement candidate'], ['subject', 'B', 'Replacement candidate']],
      ]);
      await activateWithoutFocus(scope, 'Hold owned draft');
      await activateWithoutFocus(scope, 'Commit inside callback');
      await editor.press('Enter');
      assert.equal(await editor.inputValue(), 'New owner draft');
      assert.deepEqual(await data(form), [
        'subject',
        'B',
        'Replacement candidate',
        'New owner draft',
      ]);
      assert.equal(await form.evaluate((node) => node.checkValidity()), false);
    },

  'TagsInput keeps native undo for retained pastes and publishes only the committed batch': async ({
    page,
    mount,
  }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await mount('tags-input');
    const pasteFromClipboard = async (text) => {
      await page.evaluate((value) => navigator.clipboard.writeText(value), text);
      await page.keyboard.press('Control+v');
    };
    for (const mode of ['list', 'both']) {
      const scope = region(page, mode);
      const editor = textbox(scope, 'Tags ' + mode);
      const form = scope.getByRole('form', { name: 'Form ' + mode, exact: true });
      await editor.fill('pre');
      await editor.evaluate((node) => node.setSelectionRange(3, 3));
      await pasteFromClipboard('\nbad');
      assert.equal(await editor.inputValue(), 'pre\nbad');
      assert.equal(await editor.getAttribute('aria-invalid'), 'true');
      assert.deepEqual(await data(form), ['subject', 'A', 'B']);
      await page.keyboard.press('Control+z');
      assert.equal(await editor.inputValue(), 'pre');
      assert.equal(await editor.getAttribute('aria-invalid'), null);

      const before = (await observations(scope)).length;
      await pasteFromClipboard('\none');
      assert.equal(await editor.inputValue(), '');
      assert.deepEqual(await data(form), ['subject', 'A', 'B', 'pre', 'one']);
      assert.deepEqual(
        (await observations(scope)).slice(before).map(([type, value]) => [type, value]),
        [
          ['list', ['A', 'B', 'pre', 'one']],
          ['draft', ''],
        ],
      );

      await activateWithoutFocus(scope, 'Keep only B');
      await activateWithoutFocus(scope, 'Decline');
      await pasteFromClipboard('C\nD');
      assert.equal(await editor.inputValue(), 'C\nD');
      assert.deepEqual(await data(form), ['subject', 'B']);
      await page.keyboard.press('Control+z');
      assert.equal(await editor.inputValue(), '');
    }
  },

  'TagsInput keyboard navigation restores local focus across loading, removal, reordering and RTL':
    async ({ page, mount }) => {
      await mount('tags-input', { direction: 'rtl', forcedColors: 'active' });
      const scope = region(page, 'list');
      const editor = textbox(scope, 'Tags list');
      const add = button(scope, 'Add tags');
      const changeLoading = () => activateWithoutFocus(scope, 'Toggle loading');
      await editor.fill('C');
      const shell = scope.locator('[data-unica-tags-input-status="warning"]');
      assert.deepEqual(
        await shell.evaluate((node) => {
          const style = getComputedStyle(node);
          return [
            style.getPropertyValue('--_tags-edge').trim(),
            style.getPropertyValue('--_tags-focus').trim(),
          ];
        }),
        ['ButtonText', 'Highlight'],
      );
      await editor.press('Tab');
      await assertFocused(add);
      await changeLoading();
      await assertFocused(add);
      assert.equal(await add.getAttribute('aria-disabled'), 'true');
      assert.equal(await editor.getAttribute('aria-busy'), 'true');
      assert.equal(await scope.locator('[data-unica-activity-spinner]').count(), 1);
      await add.press('Enter');
      assert.equal(await editor.inputValue(), 'C');
      await activateWithoutFocus(scope, 'Toggle capacity');
      await changeLoading();
      await assertFocused(editor);
      assert.ok(await add.isDisabled());

      await editor.fill('');
      await editor.press('Backspace');
      await assertFocused(remove(scope, 'B'));
      await page.keyboard.press('ArrowRight');
      await assertFocused(remove(scope, 'A'));
      await page.keyboard.press('Shift+Tab');
      await assertFocused(textbox(scope, 'Subject'));
      await editor.press('Backspace');
      await page.keyboard.press('Tab');
      await assertFocused(textbox(scope, 'After editor'));

      await editor.press('Backspace');
      await changeLoading();
      await assertFocused(remove(scope, 'B'));
      const forcedColor = await remove(scope, 'B').evaluate((node) => {
        const sample = node.ownerDocument.createElement('span');
        sample.style.color = 'GrayText';
        node.ownerDocument.body.append(sample);
        const colors = [getComputedStyle(node).color, getComputedStyle(sample).color];
        sample.remove();
        return colors;
      });
      assert.equal(forcedColor[0], forcedColor[1]);
      await remove(scope, 'B').press('Delete');
      assert.ok(await remove(scope, 'B').isVisible());
      await page.keyboard.press('ArrowRight');
      await assertFocused(remove(scope, 'A'));
      await page.keyboard.press('Escape');
      await assertFocused(editor);
      await editor.fill('Live draft');
      await editor.evaluate((node) => node.setSelectionRange(1, 4));
      // Playwright's semantic click skips disabled actions. Use actual pointer coordinates.
      for (const target of [add, remove(scope, 'A')]) {
        await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await assertFocused(editor);
        assert.deepEqual(
          await editor.evaluate((node) => [node.selectionStart, node.selectionEnd]),
          [1, 4],
        );
      }
      await changeLoading();
      await editor.fill('');
      await editor.press('Backspace');
      await assertFocused(remove(scope, 'B'));
      await activateWithoutFocus(scope, 'Reorder');
      await assertFocused(remove(scope, 'B'));
      await page.keyboard.press('ArrowLeft');
      await assertFocused(remove(scope, 'A'));
      await activateWithoutFocus(scope, 'Keep only B');
      await assertFocused(remove(scope, 'B'));
      await activateWithoutFocus(scope, 'Toggle read only');
      await assertFocused(editor);
      assert.equal(await editor.inputValue(), 'B');
    },

  'TagsInput restores draft authority when a native paste changes loading in its first commit':
    async ({ page, mount }) => {
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await mount('tags-input');
      await page.evaluate(() => navigator.clipboard.writeText('one\ntwo'));
      for (const [mode, decision, expected] of [
        ['both', 'Commit and load', ['subject', 'A', 'B', 'one', 'two']],
        ['list', 'Decline and load', ['subject', 'A', 'B']],
      ]) {
        const scope = region(page, mode);
        const form = scope.getByRole('form', { name: 'Form ' + mode, exact: true });
        const editor = textbox(scope, 'Tags ' + mode);
        await activateWithoutFocus(scope, decision);
        await editor.focus();
        await page.keyboard.press('Control+v');
        assert.equal(await editor.getAttribute('aria-busy'), 'true');
        assert.equal(await editor.inputValue(), '');
        assert.equal(await form.evaluate((node) => node.checkValidity()), true);
        assert.deepEqual(await data(form), expected);
        assert.deepEqual(
          (await observations(scope)).map(([type]) => type),
          ['list'],
        );
        await activateWithoutFocus(scope, 'Toggle loading');
        assert.equal(await editor.inputValue(), '');
        assert.equal(await form.evaluate((node) => node.checkValidity()), true);
      }
    },

  'TagsInput keeps IME preedit out of form values and ignores stale composition after reset':
    async ({ page, mount }) => {
      await mount('tags-input');
      const scope = region(page, 'both');
      const editor = textbox(scope, 'Tags both');
      const form = scope.getByRole('form', { name: 'Form both', exact: true });
      await activateWithoutFocus(scope, 'Hold owned draft');
      await editor.focus();
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.imeSetComposition', { text: '文', selectionStart: 1, selectionEnd: 1 });
      assert.equal(await editor.inputValue(), '文');
      assert.equal(await form.evaluate((node) => node.checkValidity()), false);
      assert.deepEqual(await data(form), ['subject', 'A', 'B']);
      await editor.evaluate((node) => {
        node.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Enter',
            keyCode: 229,
            isComposing: true,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      assert.equal((await observations(scope)).filter(([type]) => type === 'list').length, 0);
      const reset = await editor.evaluate((node) => {
        node.form.reset();
        const valid = node.form.checkValidity();
        const setValue = Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          'value',
        ).set;
        node.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '文' }));
        setValue.call(node, '文');
        node.dispatchEvent(
          new InputEvent('input', {
            bubbles: true,
            inputType: 'insertCompositionText',
            data: '文',
            isComposing: false,
          }),
        );
        return [valid, node.form.checkValidity(), node.value];
      });
      assert.deepEqual(reset, [true, true, '']);
      await cdp.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
      await activateWithoutFocus(scope, 'Hold owned draft');
      await cdp.send('Input.imeSetComposition', { text: '続', selectionStart: 1, selectionEnd: 1 });
      assert.deepEqual(
        await editor.evaluate((node) => {
          node.form.reset();
          return [node.form.checkValidity(), node.value];
        }),
        [false, '続'],
      );
      await cdp.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
      await activateWithoutFocus(scope, 'Clear owned draft');
      await editor.fill('完了');
      await editor.press('Enter');
      assert.deepEqual(await data(form), ['subject', 'A', 'B', '完了']);
      assert.equal((await observations(scope)).filter(([type]) => type === 'list').length, 1);
    },

  'TagsInput keeps the native fieldset exception and does not steal long press from selectable tags':
    async ({ page, mount, origin, watchPage }) => {
      await mount('tags-input');
      const form = page.getByRole('form', { name: 'Fieldset form' });
      assert.ok(await textbox(form, 'Body topics').isDisabled());
      assert.equal(await textbox(form, 'Legend topics').isDisabled(), false);
      assert.deepEqual(await data(form, 'legend'), ['In legend']);
      assert.deepEqual(await data(form, 'body'), []);
      await button(form, 'Toggle fieldset').click();
      assert.equal(await textbox(form, 'Body topics').isDisabled(), false);
      assert.deepEqual(await data(form, 'body'), ['In body']);

      const context = await page
        .context()
        .browser()
        .newContext({ hasTouch: true, viewport: { width: 360, height: 780 } });
      try {
        const mobile = watchPage(await context.newPage());
        mobile.setDefaultTimeout(5000);
        await mobile.goto(
          new URL('/test/browser/index.html?fixture=tags-input&theme=soft-dark', origin).href,
        );
        const label = mobile
          .locator('[data-unica-tag-part=label]')
          .getByText('Selectable value', { exact: true });
        const menu = mobile.getByRole('menu', { name: 'Topic actions' });
        const contact = await context.newCDPSession(mobile);
        async function hold(target) {
          await target.scrollIntoViewIfNeeded();
          const box = await target.boundingBox();
          await contact.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
          });
        }
        await hold(label);
        await mobile.waitForTimeout(720);
        assert.equal(await menu.isVisible(), false);
        await contact.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await mobile.evaluate(() => getSelection()?.removeAllRanges());
        await hold(mobile.getByTestId('context-background'));
        await menu.waitFor();
        await contact.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } finally {
        await context.close();
      }
    },

  'TagsInput reserves localized Add width while typing, scrolling and loading on a narrow RTL field':
    async ({ page, mount }) => {
      await mount('tags-input', {
        theme: 'pixel-dark',
        textScale: 120,
        direction: 'rtl',
        forcedColors: 'active',
        reducedMotion: 'reduce',
      });
      const scope = page.getByRole('region', { name: 'Geometry' });
      const editor = textbox(scope, 'Localized topics');
      const add = button(scope, 'Empfänger zur Einladung hinzufügen');
      const geometry = () =>
        editor.evaluate((node) => {
          const row = node.parentElement;
          const shell = row.parentElement.getBoundingClientRect();
          const button = row.querySelector('button');
          const label = button.firstElementChild;
          const action = button.getBoundingClientRect();
          const labelBox = label.getBoundingClientRect();
          const spinner = button
            .querySelector('[data-unica-activity-spinner]')
            ?.getBoundingClientRect();
          const input = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          const usable =
            node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          const bottomRowCenter =
            input.bottom - parseFloat(style.paddingBottom) - parseFloat(style.lineHeight) / 2;
          return {
            usable,
            reserve: parseFloat(style.paddingLeft),
            gutter: node.offsetWidth - node.clientWidth,
            action: [action.x, action.y, action.width, action.height],
            scrollbarGap: action.left - (input.left + node.clientLeft),
            spinner: spinner
              ? {
                  labelEdge: spinner.left - labelBox.left,
                  labelCenter:
                    spinner.top + spinner.height / 2 - (labelBox.top + labelBox.height / 2),
                  bottomRow: spinner.top + spinner.height / 2 - bottomRowCenter,
                  fitsLine: spinner.top >= labelBox.top && spinner.bottom <= labelBox.bottom,
                }
              : null,
            inside: action.left >= shell.left && action.right <= shell.right,
            disjoint:
              input.left + node.clientLeft + parseFloat(style.paddingLeft) >= action.right - 1,
            ellipsis:
              label.scrollWidth > label.clientWidth &&
              getComputedStyle(label).textOverflow === 'ellipsis',
            scroll: node.scrollHeight > node.clientHeight,
            outline: getComputedStyle(row.parentElement).outlineStyle,
            transition: getComputedStyle(button).transitionDuration,
          };
        });
      const pause = () => activateWithoutFocus(scope, 'Pause geometry');
      const checkBusy = async (idle) => {
        await pause();
        assert.equal(await add.getAttribute('aria-disabled'), 'true');
        const busy = await geometry();
        assert.deepEqual(busy.action, idle.action);
        assert.equal(busy.reserve, idle.reserve);
        assert.ok(busy.spinner, 'Loading indicator should be mounted');
        assert.ok(
          Math.abs(busy.spinner.labelEdge) <= 1,
          `Loading indicator should share Add's content edge (delta: ${busy.spinner.labelEdge}px)`,
        );
        assert.ok(Math.abs(busy.spinner.labelCenter) <= 1);
        assert.ok(Math.abs(busy.spinner.bottomRow) <= 1);
        assert.ok(busy.spinner.fitsLine, 'Loading indicator fits with custom font scales');
      };
      const compact = await geometry();
      assert.ok(compact.inside && compact.ellipsis && compact.disjoint && compact.usable > 80);
      assert.equal(compact.transition, '0s');
      await checkBusy(compact);
      await pause();
      await editor.click();
      assert.equal((await geometry()).outline, 'none');
      await editor.press('Escape');
      assert.equal((await geometry()).outline, 'solid');
      await editor.fill('A\nB\nC\nD\nE\nF\nG');
      const multiline = await geometry();
      assert.ok(
        multiline.inside &&
          multiline.ellipsis &&
          multiline.disjoint &&
          multiline.scroll &&
          multiline.gutter > 0 &&
          multiline.scrollbarGap >= 0 &&
          multiline.scrollbarGap <= 5 &&
          multiline.usable > 80,
      );
      await editor.evaluate((node) => {
        node.scrollTop = 40;
      });
      assert.deepEqual((await geometry()).action, multiline.action);
      await checkBusy(multiline);
      await editor.fill('A');
      const shrunk = await geometry();
      assert.equal(shrunk.scroll, false);
      assert.equal(shrunk.gutter, 0);
      assert.ok(shrunk.inside && shrunk.disjoint);

      await pause();
      await editor.evaluate((node) => {
        node.closest('[data-theme]').style.setProperty('--font-scale', '0.5');
      });
      await checkBusy(await geometry());
    },

  'TagsInput sizes the native editor through the fallback and remeasures inherited font and width':
    async ({ page, mount }) => {
      await page.addInitScript(() => {
        const nativeSupports = CSS.supports.bind(CSS);
        CSS.supports = (property, value) =>
          property === 'field-sizing'
            ? false
            : value === undefined
              ? nativeSupports(property)
              : nativeSupports(property, value);
      });
      await mount('tags-input');
      await page.addStyleTag({
        content: '.unica-tags-input-editor { field-sizing: fixed !important }',
      });
      const host = page.getByTestId('measure-field');
      const editor = textbox(host, 'Localized topics');
      const measure = () =>
        editor.evaluate((node) => ({
          height: node.clientHeight,
          gutter: node.offsetWidth - node.clientWidth,
          textarea: node.style.height,
          width: node.clientWidth,
          scrollHeight: node.scrollHeight,
          maxHeight: getComputedStyle(node).maxHeight,
          font: getComputedStyle(node).font,
          padding: getComputedStyle(node).padding,
          expanded: node.parentElement.hasAttribute('data-unica-tags-input-expanded'),
        }));
      assert.ok((await measure()).textarea.endsWith('px'));
      const before = await measure();
      await editor.fill('word '.repeat(30));
      const bounded = await measure();
      assert.ok(bounded.height > before.height && bounded.gutter > 0 && bounded.expanded);
      await editor.evaluate((node) => node.setSelectionRange(1, 4));
      await host.evaluate((node) => {
        node.style.inlineSize = '760px';
        node.style.setProperty('--font-family-base', 'monospace');
      });
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const widened = await measure();
      assert.equal(widened.gutter, 0, JSON.stringify(widened));
      assert.deepEqual(
        await editor.evaluate((node) => [node.selectionStart, node.selectionEnd]),
        [1, 4],
      );
      await assertFocused(editor);
      await editor.fill('');
      assert.equal((await measure()).expanded, false);
    },

  'TagsInput SSR accepts early typing but holds submission until every editable field connects':
    async ({ page, mount, renderFixture }) => {
      const html = await renderFixture('tags-input-ssr');
      await mount('tags-input-hydration');
      const root = page.getByTestId('ssr-root');
      await root.evaluate((node, markup) => {
        node.innerHTML = markup;
        const form = node.querySelector('form');
        window.originalEditors = [...form.querySelectorAll('textarea')];
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          form.dataset.submits = String(Number(form.dataset.submits ?? 0) + 1);
        });
      }, html);
      const form = root.getByRole('form', { name: 'Hydration form' });
      const empty = textbox(form, 'SSR empty draft');
      const preset = textbox(form, 'SSR preset draft');
      const owned = textbox(form, 'SSR controlled draft');
      const send = button(form, 'Send server form');
      const expected = [
        ['subject', 'subject'],
        ['empty', 'A'],
        ['preset', 'B'],
        ['controlled', 'C'],
        ['readonly', 'E'],
      ];
      assert.deepEqual(await form.evaluate((node) => [...new FormData(node)]), expected);
      await form.evaluate((node) => node.reset());
      await send.click();
      assert.equal(await form.getAttribute('data-submits'), null);
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Control+Space');
      await send.click();
      assert.equal(await form.getAttribute('data-submits'), null);
      await empty.fill('Early draft');
      await preset.fill('');
      await owned.fill('Unowned edit');
      await send.click();
      assert.equal(await form.getAttribute('data-submits'), null);
      await empty.focus();
      await empty.evaluate((node) => node.setSelectionRange(2, 7));
      await activateWithoutFocus(page, 'Connect TagsInput');
      await form
        .locator('output')
        .filter({ hasText: /Early draft/ })
        .waitFor();
      assert.equal(await empty.inputValue(), 'Early draft');
      assert.equal(await preset.inputValue(), '');
      assert.equal(await owned.inputValue(), '');
      assert.deepEqual(
        await empty.evaluate((node) => [node.selectionStart, node.selectionEnd]),
        [2, 7],
      );
      assert.equal(
        await form.evaluate((node) =>
          [...node.querySelectorAll('textarea')].every(
            (editor, index) => editor === window.originalEditors[index],
          ),
        ),
        true,
      );
      assert.equal(await form.getAttribute('data-submits'), null);
      await send.click();
      await assertFocused(empty);
      await empty.fill('');
      await send.click();
      assert.equal(await form.getAttribute('data-submits'), '1');
      assert.deepEqual(
        await form.evaluate((node) => {
          node.reset();
          return [node.checkValidity(), ...new FormData(node)];
        }),
        [false, ...expected],
      );
      assert.equal(await preset.inputValue(), 'Draft');
    },
};
