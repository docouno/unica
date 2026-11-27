import assert from 'node:assert/strict';
import { assertFocused, submitForm } from '../helpers.mjs';

const editor = (scope, name) => scope.getByRole('combobox', { name, exact: true });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const option = (scope, name) => scope.getByRole('option', { name, exact: true });
const formData = (form) => form.evaluate((node) => [...new FormData(node)]);
const requested = (form) =>
  form.evaluate((node) => {
    let entries = null;
    const capture = (event) => {
      event.preventDefault();
      entries = [...new FormData(node)];
    };
    node.addEventListener('submit', capture);
    try {
      node.requestSubmit();
      return entries;
    } finally {
      node.removeEventListener('submit', capture);
    }
  });

async function activateCommand(page, id) {
  await page.locator(`#${id}`).evaluate((node) => node.click());
}

export default {
  'Editable picker text submits freely without an active row and reports only explicit picks':
    async ({ page, mount }) => {
      await mount('editable-picker-text');
      const input = editor(page, 'Document title');
      const form = page.locator('#title-form');
      const trace = async () => JSON.parse(await page.getByTestId('title-trace').textContent());
      await input.focus();
      assert.equal(await input.getAttribute('aria-expanded'), 'false');
      await input.fill('  My new plan  ');
      await page.getByRole('listbox').waitFor();
      assert.equal(await input.getAttribute('aria-activedescendant'), null);
      await form.evaluate((node) => {
        node.addEventListener('submit', () => {
          node.dataset.lastSubmission = JSON.stringify([...new FormData(node)]);
        });
      });
      await input.press('Enter');
      assert.deepEqual(JSON.parse(await form.getAttribute('data-last-submission')), [
        ['title', '  My new plan  '],
      ]);
      assert.equal(await input.getAttribute('aria-expanded'), 'false');
      await input.evaluate((node) => node.setSelectionRange(2, 4));
      assert.deepEqual(
        (await trace()).map(({ event }) => event),
        ['value'],
      );

      await input.press('ArrowDown');
      await input.press('ArrowDown');
      const callout = option(page, 'Callout');
      assert.equal(
        await input.getAttribute('aria-activedescendant'),
        await callout.getAttribute('id'),
      );
      assert.deepEqual(
        await input.evaluate((node) => [node.selectionStart, node.selectionEnd]),
        [2, 4],
      );
      await input.press('Enter');
      assert.equal(await input.inputValue(), '/callout');
      assert.equal(await input.evaluate((node) => node.selectionStart), 8);
      assert.deepEqual(
        (await trace()).slice(-2).map(({ event }) => event),
        ['value', 'select'],
      );
      assert.equal((await trace()).at(-1).detail.insertText, '/callout');
      assert.deepEqual((await trace()).at(-1).entries, ['/callout']);
      assert.deepEqual(JSON.parse(await form.getAttribute('data-last-submission')), [
        ['title', '  My new plan  '],
      ]);
      await input.press('ArrowDown');
      await callout.click();
      assert.equal((await trace()).length, 4);
      assert.equal((await trace()).at(-1).event, 'select');
      await assertFocused(input);

      await activateCommand(page, 'veto-text');
      await input.fill('Rejected text');
      assert.equal(await input.inputValue(), '/callout');
      await input.press('ArrowDown');
      await option(page, 'Code block').click();
      assert.deepEqual(
        (await trace()).slice(-2).map(({ event, entries }) => [event, entries]),
        [
          ['value', ['/callout']],
          ['select', ['/callout']],
        ],
      );
      assert.equal(await input.inputValue(), '/callout');
      assert.deepEqual(await formData(form), [['title', '/callout']]);

      await activateCommand(page, 'error-text');
      await input.press('ArrowDown');
      await page
        .locator('[popover="manual"]:popover-open')
        .getByText('Recent titles are offline.')
        .waitFor();
      assert.equal(await page.getByRole('option').count(), 0);
      assert.deepEqual(await submitForm(form, button(form, 'Save title')), [['title', '/callout']]);
      const beforeReset = await trace();
      const afterNativeReset = await form.evaluate((node) => {
        node.reset();
        return [...new FormData(node)];
      });
      assert.deepEqual(afterNativeReset, [['title', '/callout']]);
      assert.equal(await input.inputValue(), '/callout');
      assert.deepEqual(await trace(), beforeReset);
    },

  'Editable picker text delivers a native edit that repeats its value from before a same-task reset':
    async ({ page, mount }) => {
      await mount('editable-picker-text');
      const form = page.locator('#constraint-form');
      const input = editor(form, 'Constrained text');
      const readTrace = async () => JSON.parse(await page.getByTestId('title-trace').textContent());
      await input.fill('Draft');
      const observed = await input.evaluate((node) => {
        node.form.reset();
        node.select();
        const edited = document.execCommand('insertText', false, 'Draft');
        return {
          edited,
          value: node.value,
          selection: [node.selectionStart, node.selectionEnd],
          entries: [...new FormData(node.form)],
        };
      });
      assert.deepEqual(observed, {
        edited: true,
        value: 'Draft',
        selection: [5, 5],
        entries: [['constraint', 'Draft']],
      });
      assert.equal(await input.inputValue(), 'Draft');
      assert.deepEqual(await readTrace(), [
        { event: 'constraint value', detail: 'Draft', entries: ['Draft'] },
        { event: 'constraint value', detail: 'Draft', entries: ['Draft'] },
      ]);
    },

  'Editable picker text normalizes explicit inserts and preserves native length and pattern checks':
    async ({ page, mount }) => {
      await mount('editable-picker-text');
      const form = page.locator('#constraint-form');
      const input = editor(form, 'Constrained text');
      const trace = async () => JSON.parse(await page.getByTestId('title-trace').textContent());

      await input.selectText();
      await page.keyboard.type('X');
      assert.equal(await input.evaluate((node) => node.validity.tooShort), true);
      assert.equal(await requested(form), null);
      await input.press('ArrowDown');
      await input.press('Enter');
      assert.equal(await input.inputValue(), 'AB');
      assert.deepEqual(await requested(form), [['constraint', 'AB']]);
      assert.deepEqual((await trace()).slice(-2), [
        { event: 'constraint value', detail: 'AB', entries: ['AB'] },
        {
          event: 'constraint select',
          detail: { value: 'short', label: 'Short insertion', insertText: 'A\r\nB' },
          entries: ['AB'],
        },
      ]);
      await input.press('ArrowDown');
      await option(form, 'Long insertion').click();
      assert.equal(await input.inputValue(), '123456');
      assert.equal(await input.evaluate((node) => node.validity.tooLong), false);
      assert.deepEqual(await requested(form), [['constraint', '123456']]);

      await input.press('ArrowDown');
      await option(form, 'Punctuation insertion').click();
      assert.equal(await input.evaluate((node) => node.validity.patternMismatch), true);
      assert.equal(await requested(form), null);
      await input.press('ArrowDown');
      await option(form, 'Empty insertion').click();
      assert.equal(await input.evaluate((node) => node.validity.valueMissing), true);
      assert.deepEqual(await formData(form), [['constraint', '']]);
      assert.equal(await requested(form), null);
    },

  'Editable picker Workbench remote search invalidates old generations on edit and real reset':
    async ({ page, origin }) => {
      await page.goto(
        new URL(
          '/?item=autocomplete&tab=states&block=remote-search&family=soft&scheme=light',
          origin,
        ).href,
      );
      const story = page.locator('[data-wb-block="remote-search"]');
      const input = editor(story, 'Remote document title');
      const reset = button(story, 'Reset title');
      await input.waitFor({ timeout: 20_000 });
      await page.clock.install();

      await input.fill('release');
      await input.fill('outage');
      await page.clock.runFor(2000);
      await option(story, 'Incident follow-up').waitFor();
      assert.equal(await option(story, 'Release readiness review').count(), 0);
      await input.press('ArrowDown');
      await input.press('Enter');
      assert.equal(await input.inputValue(), 'Incident follow-up');

      await input.fill('release');
      await reset.click();
      await page.clock.runFor(2000);
      assert.equal(await input.inputValue(), 'recent');
      await input.press('ArrowDown');
      await option(story, 'Release notes').waitFor();
      assert.equal(await option(story, 'Release readiness review').count(), 0);
      await input.press('Enter');
      assert.equal(await input.inputValue(), 'Release notes');

      await story.getByRole('checkbox', { name: 'Cancel form reset' }).check();
      await input.fill('release');
      await reset.click();
      await page.clock.runFor(2000);
      assert.equal(await input.inputValue(), 'release');
      await input.press('ArrowDown');
      await option(story, 'Release readiness review').waitFor();
      await input.press('Enter');
      assert.equal(await input.inputValue(), 'Release readiness review');
    },
};
