import assert from 'node:assert/strict';
import { assertFocused, pressKeys } from '../helpers.mjs';

const update = (page, patch) =>
  page.evaluate((patch) => window.workspaceNavigationProbe(patch), patch);
const row = (page, name) => page.getByRole('treeitem', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const events = (page) => page.getByTestId('events').textContent();
const settleClick = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

export default {
  'Workspace navigation keeps disabled branches discoverable and their commands inert': async ({
    page,
    mount,
  }) => {
    await mount('workspace-navigation');
    await button(page, 'Before tree').focus();
    await pressKeys(page, 'Tab', 'ArrowDown', 'ArrowRight', 'ArrowRight');
    await assertFocused(row(page, 'File'));
    assert.equal(await row(page, 'File').getAttribute('aria-disabled'), 'true');
    assert.equal(await row(page, 'Archive').getAttribute('aria-disabled'), 'true');
    await pressKeys(page, 'Enter', 'Space', 'ArrowLeft', 'Enter', 'ArrowLeft');
    await assertFocused(row(page, 'Folder'));
    await row(page, 'Folder').locator('.unica-tree-disclosure').click({ force: true });
    await row(page, 'File').click({ force: true });
    assert.equal(await events(page), '');
    assert.equal(await row(page, 'Folder').getAttribute('aria-expanded'), 'true');
    await update(page, { disabled: false });
    assert.equal(await row(page, 'File').getAttribute('aria-disabled'), null);
    assert.equal(await row(page, 'Locked').getAttribute('aria-disabled'), 'true');
    await row(page, 'Start').focus();
    await row(page, 'Start').evaluate((node) =>
      node.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    await pressKeys(page, 'Shift+Enter', 'Control+Space');
    assert.equal(await events(page), '');
    await pressKeys(page, 'f', 'f', 'Space', 'Enter');
    await assertFocused(row(page, 'File'));
    assert.equal(await events(page), 'select file|activate file|activate file');
    assert.equal(await row(page, 'File').getAttribute('aria-selected'), 'true');
    await pressKeys(page, 'f');
    await assertFocused(row(page, 'Folder'));
    await pressKeys(page, 'End', 'ArrowDown');
    await assertFocused(row(page, 'End'));
    await pressKeys(page, 'Home', 'ArrowUp');
    await assertFocused(row(page, 'Start'));
    assert.equal(await page.locator('[role="treeitem"][tabindex="0"]').count(), 1);
    await pressKeys(page, 'Tab');
    await assertFocused(button(page, 'After tree'));
  },

  'Workspace navigation restores focus after collection edits without taking an outside focus':
    async ({ page, mount }) => {
      await mount('workspace-navigation', {
        direction: 'rtl',
        forcedColors: 'active',
        textScale: 120,
      });
      await update(page, { disabled: false });
      await row(page, 'Folder').focus();
      await pressKeys(page, 'ArrowLeft', 'ArrowLeft');
      await assertFocused(row(page, 'File'));
      await update(page, { expanded: ['folder'] });
      await assertFocused(row(page, 'Archive'));
      await update(page, { expanded: ['folder', 'archive'], refuse: true });
      await row(page, 'Archive').locator('.unica-tree-disclosure').click();
      assert.equal(await row(page, 'Archive').getAttribute('aria-expanded'), 'true');
      await pressKeys(page, 'ArrowLeft', 'Enter');
      await assertFocused(row(page, 'File'));
      assert.equal(await row(page, 'Start').getAttribute('aria-selected'), 'true');
      await update(page, { reverse: true, omitLeaf: true });
      await assertFocused(row(page, 'Archive'));
      await update(page, { empty: true });
      await assertFocused(page.getByRole('group', { name: 'Files' }));
      assert.equal(await page.getByText('Nothing in this collection').count(), 1);
      await update(page, { empty: false });
      await row(page, 'End').focus();
      await button(page, 'Outside').focus();
      await update(page, { empty: true });
      await assertFocused(button(page, 'Outside'));
    },

  'Workspace navigation preserves the last displayed order when the tab stop is removed outside the tree':
    async ({ page, mount }) => {
      await mount('workspace-navigation');
      await update(page, { disabled: false, expanded: [] });
      await row(page, 'Folder').press('Enter');
      await pressKeys(page, 'Tab');
      const outside = button(page, 'After tree');
      await assertFocused(outside);

      await update(page, { reverse: true });
      await update(page, { omitFolder: true });
      await assertFocused(outside);
      assert.equal(await row(page, 'Start').getAttribute('tabindex'), '0');
      assert.equal(await row(page, 'End').getAttribute('tabindex'), '-1');
      assert.equal(await page.locator('[aria-selected="true"]').count(), 0);

      await update(page, { omitFolder: false });
      assert.equal(await row(page, 'Folder').getAttribute('aria-selected'), 'true');
      await assertFocused(outside);
      await pressKeys(page, 'Shift+Tab');
      await assertFocused(row(page, 'Start'));

      await pressKeys(page, 'Tab');
      await update(page, { empty: true });
      await update(page, { empty: false });
      await assertFocused(outside);
      await pressKeys(page, 'Shift+Tab');
      await assertFocused(row(page, 'Folder'));
      assert.equal(await events(page), 'select folder|activate folder');
    },

  'Workspace navigation remembers the latest parent of a moved row when focus is outside': async ({
    page,
    mount,
  }) => {
    await mount('workspace-navigation');
    await row(page, 'File').focus();
    const outside = button(page, 'After tree');
    await outside.focus();
    await update(page, { moveLeaf: true });
    await update(page, { omitLeaf: true });
    await assertFocused(outside);
    await pressKeys(page, 'Shift+Tab');
    await assertFocused(row(page, 'Folder'));
    assert.equal(await row(page, 'Start').getAttribute('aria-selected'), 'true');
    assert.equal(await events(page), '');
  },

  'Workspace navigation gives each identically named clipped row its own keyboard hint': async ({
    page,
    mount,
  }) => {
    await mount('workspace-navigation', { direction: 'rtl', textScale: 120 });
    await update(page, { twins: true });
    const label = 'Reference materials and verification records for the complete delivery process';
    assert.equal(await row(page, label).count(), 2);
    await button(page, 'Before tree').focus();
    await pressKeys(page, 'Tab');
    const hint = (id) => page.locator(id).locator('..').locator('[role="tooltip"]:popover-open');
    await hint('#first-reference').waitFor();
    assert.equal(await hint('#first-reference').textContent(), label);
    await pressKeys(page, 'ArrowDown');
    await assertFocused(page.locator('#second-reference'));
    await hint('#second-reference').waitFor();
    assert.equal(await hint('#first-reference').count(), 0);
    await pressKeys(page, 'Enter');
    assert.equal(await events(page), 'select ref-2|activate ref-2');
  },

  'Workspace navigation restores the nearest available disclosure and respects a controlled refusal':
    async ({ page, mount }) => {
      await mount('workspace-navigation');
      const regions = button(page, 'Regions');
      await button(page, 'Inbox').press('Enter');
      assert.equal(await events(page), 'local inbox');
      await update(page, { refuse: true });
      await regions.press('Enter');
      assert.equal(await regions.getAttribute('aria-expanded'), 'true');
      assert.equal(await button(page, 'Inbox').getAttribute('aria-current'), 'page');
      await page.getByRole('link', { name: 'Canceled' }).focus();
      await update(page, { navOpen: false });
      await assertFocused(regions);
      await pressKeys(page, 'Tab');
      await assertFocused(page.getByRole('link', { name: 'Bookmark' }));
      await update(page, { navOpen: true });
      await button(page, 'Inbox').focus();
      await update(page, { navDisabled: true, navOpen: false });
      await assertFocused(page.getByRole('navigation', { name: 'Workspace' }));
      await button(page, 'Outside').focus();
      await update(page, { navOpen: true, navDisabled: false });
      await update(page, { navOpen: false });
      await assertFocused(button(page, 'Outside'));
    },

  'Workspace navigation preserves native modifiers, real link targets and canceled defaults':
    async ({ page, mount }) => {
      await mount('workspace-navigation');
      const canceled = page.getByRole('link', { name: 'Canceled' });
      const bookmark = page.getByRole('link', { name: 'Bookmark' });
      await canceled.click();
      await settleClick(page);
      assert.equal(new URL(page.url()).hash, '');
      await page.getByRole('link', { name: 'Other window' }).click();
      await bookmark.click({ modifiers: ['Control'] });
      await page.evaluate(() => {
        const base = document.createElement('base');
        base.target = 'navigation-target';
        document.head.append(base);
      });
      await bookmark.click();
      await settleClick(page);
      assert.equal(await events(page), '');
      assert.equal(await button(page, 'Inbox').getAttribute('aria-current'), 'page');
      await page.evaluate(() => document.querySelector('base[target]').remove());
      await bookmark.press('Enter');
      await page.waitForFunction(
        () =>
          location.hash === '#bookmark' &&
          document.querySelector('[aria-current="page"]')?.textContent === 'Bookmark',
      );
      assert.equal(await events(page), 'route bookmark');
      await button(page, 'Inbox').press('Space');
      assert.equal(await events(page), 'route bookmark|route inbox|local inbox');
    },
};
