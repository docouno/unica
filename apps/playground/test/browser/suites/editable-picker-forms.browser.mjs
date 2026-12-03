import assert from 'node:assert/strict';
import { assertFocused, resetForm, submitForm } from '../helpers.mjs';

const fixture = 'editable-picker-forms';
const editor = (scope, name) => scope.getByRole('combobox', { name, exact: true });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const option = (scope, name) => scope.getByRole('option', { name, exact: true });
const formData = (form) => form.evaluate((node) => [...new FormData(node)]);

async function activateCommand(page, id) {
  await page.locator(`#${id}`).evaluate((node) => node.click());
}

async function observeSubmit(form, { reset = false } = {}) {
  return form.evaluate((owner, reset) => {
    let submission = null;
    const invalid = [];
    const recordInvalid = ({ target }) => {
      if (target.form === owner) {
        invalid.push(target.localName);
      }
    };
    const recordSubmit = (event) => {
      event.preventDefault();
      submission = [...new FormData(owner)];
    };
    owner.ownerDocument.addEventListener('invalid', recordInvalid, true);
    owner.addEventListener('submit', recordSubmit);
    try {
      if (reset) {
        owner.reset();
      }
      const entries = [...new FormData(owner)];
      const valid = owner.checkValidity();
      invalid.length = 0;
      owner.requestSubmit();
      return { entries, valid, submission, invalid };
    } finally {
      owner.ownerDocument.removeEventListener('invalid', recordInvalid, true);
      owner.removeEventListener('submit', recordSubmit);
    }
  }, reset);
}

async function assertSelectionReport(form, entries, reset) {
  assert.deepEqual(await observeSubmit(form, { reset }), {
    entries,
    valid: true,
    submission: entries,
    invalid: [],
  });
}

async function assertDraftReport(form, reset) {
  assert.deepEqual(await observeSubmit(form, { reset }), {
    entries: [],
    valid: false,
    submission: null,
    invalid: ['select'],
  });
}

export default {
  'Editable picker draft persists at the exact old label and Restore recovers a missing ID':
    async ({ page, mount }) => {
      await mount(fixture);
      const form = page.locator('#chosen-form');
      const input = editor(form, 'Optional team');
      const earlier = form.getByRole('textbox', { name: 'Earlier constraint' });
      assert.equal(await input.inputValue(), 'Alpha');
      await input.fill('Alph');
      await input.press('a');
      assert.equal(await input.inputValue(), 'Alpha');
      await form.getByRole('listbox').waitFor();
      assert.equal(await option(form, 'Alpha').count(), 2);
      assert.equal(await input.getAttribute('aria-activedescendant'), null);
      await input.press('Escape');
      assert.equal(await input.inputValue(), 'Alpha');
      assert.equal(await input.getAttribute('aria-controls'), null);
      assert.deepEqual(await formData(form), []);

      await earlier.fill('bad');
      await input.focus();
      assert.equal(await form.evaluate((node) => node.checkValidity()), false);
      await assertFocused(input);
      await button(form, 'Save team').click();
      await assertFocused(earlier);
      await earlier.fill('ok');
      await button(form, 'Save team').click();
      await assertFocused(input);

      await input.evaluate((node) => node.setCustomValidity('Application constraint'));
      await activateCommand(page, 'unavailable-catalog');
      await input.press('ArrowDown');
      await form
        .locator('[popover="manual"]:popover-open')
        .getByText('The directory did not respond.')
        .waitFor();
      await input.press('Escape');
      await button(form, /restore/i).click();
      assert.equal(await input.inputValue(), 'Alpha');
      assert.deepEqual(await formData(form), [['team', 'a']]);
      assert.deepEqual(await observeSubmit(form), {
        entries: [['team', 'a']],
        submission: null,
        valid: false,
        invalid: ['input'],
      });
      await assertFocused(input);
      await input.evaluate((node) => node.setCustomValidity(''));
      assert.deepEqual(await submitForm(form, button(form, 'Save team')), [['team', 'a']]);
    },

  'Editable picker exposes both native reset defaults to same-stack validation and submit': async ({
    page,
    mount,
  }) => {
    await mount(fixture);
    const chosen = page.locator('#chosen-form');
    const selected = editor(chosen, 'Optional team');
    const draft = page.locator('#draft-form');
    const unconfirmed = editor(draft, 'Unconfirmed team');

    // Remove Alpha after replacing it. Native reset still restores its saved ID and label.
    await selected.press('ArrowDown');
    await option(chosen, 'Beta').click();
    await selected.fill('new draft');
    await activateCommand(page, 'unavailable-catalog');
    await assertDraftReport(chosen);
    await assertSelectionReport(chosen, [['team', 'a']], true);
    assert.equal(await selected.inputValue(), 'Alpha');
    assert.equal(await selected.getAttribute('aria-expanded'), 'false');

    // An initial unconfirmed draft has the opposite native reset behavior.
    await unconfirmed.press('ArrowDown');
    await unconfirmed.press('Enter');
    await assertSelectionReport(draft, [['draft', 'b']]);
    await unconfirmed.press('ArrowDown');
    const active = await unconfirmed.getAttribute('aria-activedescendant');
    assert.ok(active);
    await draft.evaluate((form) => {
      form.addEventListener('reset', (event) => event.preventDefault(), { once: true });
      form.reset();
      form.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
    });
    assert.equal(await unconfirmed.getAttribute('aria-activedescendant'), active);
    await assertSelectionReport(draft, [['draft', 'b']]);
    await assertDraftReport(draft, true);
    assert.equal(await unconfirmed.inputValue(), 'Beta');
    assert.equal(await unconfirmed.getAttribute('aria-expanded'), 'false');
    assert.equal(await unconfirmed.getAttribute('aria-activedescendant'), null);
    await assertFocused(unconfirmed);
  },

  'Editable picker distinguishes an empty ID, Clear, and native field availability': async ({
    page,
    mount,
  }) => {
    await mount(fixture);
    const optional = page.locator('#chosen-form');
    const input = editor(optional, 'Optional team');
    await input.fill('scratch');
    await input.fill('');
    await assertDraftReport(optional);
    await button(optional, 'Clear selection and search text').click();
    await assertSelectionReport(optional, []);
    assert.equal(await button(optional, /restore/i).count(), 0);

    const owner = page.locator('#external-form');
    const external = editor(page, 'External required team');
    await assertDraftReport(owner);
    await assertFocused(external);
    await external.press('ArrowDown');
    await option(page, 'Unassigned ID').click();
    await assertSelectionReport(owner, [['external', '']]);
    await assertFocused(external);
    await button(owner, 'Reset external').click();
    assert.equal(await external.inputValue(), '');
    assert.equal(await external.getAttribute('aria-required'), 'true');
    await assertFocused(button(owner, 'Reset external'));
    await assertDraftReport(owner);

    const availability = page.locator('#availability-form');
    await assertSelectionReport(availability, [
      ['legend', 'a'],
      ['read-only', 'b'],
    ]);
    assert.equal(await editor(availability, 'First legend team').isEnabled(), true);
    assert.equal(await editor(availability, 'Disabled team').isDisabled(), true);
    const readOnly = editor(availability, 'Read-only team');
    await readOnly.press('ArrowDown');
    assert.equal(await readOnly.inputValue(), 'Beta');
    assert.equal(await readOnly.getAttribute('aria-expanded'), 'false');
  },

  'Editable picker proposals preserve independent controlled axes and native authority': async ({
    page,
    mount,
  }) => {
    await mount(fixture);
    const owner = page.locator('#authority-form');
    const input = editor(owner, 'Controlled selection');
    const policy = owner.getByRole('combobox', { name: 'Owner response' });
    const trace = async () => JSON.parse(await owner.getByTestId('authority-trace').textContent());

    await policy.selectOption('neither');
    await input.fill('B');
    assert.equal(await input.inputValue(), 'Alpha');
    assert.deepEqual(await trace(), [
      { phase: 'ID', proposal: null, entries: ['a'] },
      { phase: 'draft', proposal: 'B', entries: ['a'] },
    ]);
    await policy.selectOption('id');
    await input.fill('Be');
    assert.equal(await input.inputValue(), '');
    assert.deepEqual((await trace()).slice(-2), [
      { phase: 'ID', proposal: null, entries: ['a'] },
      { phase: 'draft', proposal: 'Be', entries: [] },
    ]);
    await assertDraftReport(owner);
    await policy.selectOption('both');
    await button(owner, /restore/i).click();
    await input.fill('B');
    await policy.selectOption('draft');
    await input.press('ArrowDown');
    await input.press('Enter');
    assert.equal(await input.inputValue(), '');
    assert.deepEqual((await trace()).slice(-2), [
      { phase: 'ID', proposal: 'b', entries: [] },
      { phase: 'draft', proposal: '', entries: [] },
    ]);
    await assertDraftReport(owner);
    await policy.selectOption('remap');
    await input.fill('B');
    await input.press('ArrowDown');
    await input.press('Enter');
    assert.equal(await input.inputValue(), 'Alpha');
    assert.deepEqual((await trace()).slice(-2), [
      { phase: 'ID', proposal: 'b', entries: [] },
      { phase: 'draft', proposal: '', entries: ['a'] },
    ]);
    const beforeReset = await trace();
    await assertSelectionReport(owner, [['controlled', 'a']], true);
    assert.deepEqual(await trace(), beforeReset);

    const mixed = page.locator('#mixed-form');
    const local = editor(mixed, 'Local draft');
    await local.fill('Be');
    await local.press('ArrowDown');
    await local.press('Enter');
    assert.equal(await local.inputValue(), 'Be');
    await assertDraftReport(mixed);
    await activateCommand(page, 'mixed-accept');
    await button(mixed, /restore/i).click();
    await assertSelectionReport(mixed, [['mixed', 'a']]);
    assert.equal(await local.inputValue(), 'Alpha');
  },

  'Editable picker retains the replacement until a deferred owner accepts it': async ({
    page,
    mount,
  }) => {
    await mount(fixture);
    const form = page.locator('#authority-form');
    const input = editor(form, 'Controlled selection');
    const policy = form.getByRole('combobox', { name: 'Owner response' });
    const restore = button(form, /restore/i);

    await policy.selectOption('defer-id');
    await input.fill('Be');
    await restore.waitFor();
    assert.equal(await input.inputValue(), 'Be');
    await assertDraftReport(form);
    await restore.click();
    await page.waitForFunction(
      () => document.querySelector('#authority-form input').value === 'Alpha',
    );
    await assertSelectionReport(form, [['controlled', 'a']]);

    await input.fill('Be');
    await restore.waitFor();
    await policy.selectOption('defer-draft');
    await button(form, /clear/i).click();
    await restore.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.querySelector('#authority-form input').value === '');
    await assertSelectionReport(form, []);
  },

  'Editable picker publishes the first native edit after reset and restores the exact saved pair':
    async ({ page, mount }) => {
      await mount(fixture);
      const form = page.locator('#chosen-form');
      const input = editor(form, 'Optional team');
      await input.fill('Previous draft');
      assert.equal(
        await input.evaluate((node) => {
          node.form.reset();
          node.select();
          return node.ownerDocument.execCommand('insertText', false, 'Next');
        }),
        true,
      );
      const reads = JSON.parse(await form.getByTestId('native-callback-reads').textContent());
      assert.deepEqual(reads.slice(-2), [
        { axis: 'id', proposal: null, text: 'Next', entries: [] },
        { axis: 'draft', proposal: 'Next', text: 'Next', entries: [] },
      ]);
      assert.equal(await input.inputValue(), 'Next');
      await input.press('Escape');
      await activateCommand(page, 'rename-option');
      await button(form, /restore/i).click();
      assert.equal(await input.inputValue(), 'Alpha');
      await assertSelectionReport(form, [['team', 'a']]);

      await assertSelectionReport(form, [['team', 'a']], true);
      assert.equal(await input.inputValue(), 'Alpha renamed');
    },

  'Editable picker SSR preserves its native carrier, input refs, and FormField associations':
    async ({ page, mount, renderFixture }) => {
      await mount('editable-picker-hydration');
      const host = page.getByTestId('editable-picker-server-markup');
      const markup = await renderFixture('editable-picker-ssr');
      await host.evaluate((node, html) => {
        node.innerHTML = html;
      }, markup);
      const form = host.locator('form');
      const team = editor(form, /^Server team/);
      const title = editor(form, 'Server title');
      const carrier = form.locator('select[name="team"]');
      const nodes = await form.evaluateHandle((node) => [
        ...node.querySelectorAll('select, input'),
      ]);
      assert.equal(await team.inputValue(), 'Team with an empty ID');
      assert.equal(await title.inputValue(), 'AB');
      assert.equal(await team.getAttribute('aria-controls'), null);
      assert.equal(await team.getAttribute('aria-required'), 'true');
      const disabledSpinners = form.locator('fieldset .unica-input-spinner');
      assert.deepEqual(
        await disabledSpinners.evaluateAll((nodes) =>
          nodes.map((node) => node.getBoundingClientRect().width),
        ),
        [0, 0],
      );
      const before = [
        ['team', ''],
        ['title', 'AB'],
      ];
      assert.deepEqual(await formData(form), before);
      assert.equal(await form.evaluate((node) => node.checkValidity()), true);
      assert.equal(await carrier.evaluate((node) => node.value), '');
      await button(page, 'Hydrate editable pickers').click();
      assert.equal(await disabledSpinners.count(), 0);
      assert.equal(
        await form.evaluate((node, beforeNodes) => {
          const after = [...node.querySelectorAll('select, input')];
          return (
            after.length === beforeNodes.length &&
            after.every((child, index) => child === beforeNodes[index])
          );
        }, nodes),
        true,
      );
      await nodes.dispose();
      assert.deepEqual(await formData(form), before);
      await title.fill('Client title');
      await resetForm(form);
      assert.equal(await title.inputValue(), 'AB');
      assert.deepEqual(await formData(form), before);
      await team.press('ArrowDown');
      const popup = form.locator('[popover="manual"]:popover-open');
      await popup.waitFor();
      assert.equal(
        await team.getAttribute('aria-controls'),
        await popup.getByRole('listbox', { includeHidden: true }).getAttribute('id'),
      );
    },
};
