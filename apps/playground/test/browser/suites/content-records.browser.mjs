import assert from 'node:assert/strict';
import { assertFocused } from '../helpers.mjs';

export default {
  'CodeBlock writes exact source and keeps line numbers out of a partial native copy': async ({
    page,
    mount,
  }) => {
    await mount('content-records', { theme: 'frost-dark', direction: 'rtl' });
    await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
    const viewport = page.getByRole('region', { name: 'Script' });
    const button = page.getByRole('button', { name: 'Copy code' });
    await button.click();
    await page.getByText('Copied', { exact: true }).waitFor();
    const clipboard = async () =>
      page.evaluate(async () => (await navigator.clipboard.readText()).replaceAll('\r\n', '\n'));
    assert.equal(await clipboard(), '\tfirst line\nnext line\n' + 'x'.repeat(120) + '\n');
    await page.keyboard.press('Tab');
    await assertFocused(viewport);
    assert.equal(await viewport.getAttribute('dir'), 'ltr');
    await viewport.evaluate((el) => {
      const lines = el.querySelectorAll('em');
      getSelection().setBaseAndExtent(lines[0].firstChild, 1, lines[1].firstChild, 4);
    });
    await page.keyboard.press('Control+c');
    assert.equal(await clipboard(), 'first line\nnext');
    const start = await button.boundingBox();
    await viewport.evaluate((node) => {
      node.scrollLeft = 80;
    });
    assert.ok(await viewport.evaluate((node) => node.scrollLeft > 0));
    assert.deepEqual(await button.boundingBox(), start);
    await button.evaluate((el) => {
      el.parentElement.hidden = true;
    });
    assert.equal(await button.isVisible(), false);
    const heights = await page
      .locator('[data-code-lines] code')
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
    const one = heights[1];
    assert.ok(one > 0);
    assert.deepEqual(heights, [one, one, 2 * one, 2 * one, 3 * one]);
  },
  'Timeline softens the axis and preserves named markers and outcomes': async ({ page, mount }) => {
    await mount('content-records', { theme: 'frost-light', surface: 'overlay' });
    const timeline = page.getByRole('list', { name: 'Events' });
    const colors = await timeline.evaluate((list) => {
      const token = (name) => {
        list.style.color = `var(--${name})`;
        return getComputedStyle(list).color;
      };
      const dots = [...list.querySelectorAll('.unica-status-dot')];
      return {
        axis: getComputedStyle(list.firstElementChild, '::after').borderInlineStartColor,
        dots: dots.map((dot) => getComputedStyle(dot).backgroundColor),
        connector: token('border-default'),
        markers: [token('status-success-signal'), token('border-strong'), token('neutral-signal')],
      };
    });
    assert.equal(colors.axis, colors.connector);
    assert.deepEqual(colors.dots, colors.markers);
    await page.emulateMedia({ forcedColors: 'active' });
    const forced = await timeline.evaluate((list) => {
      list.style.color = 'CanvasText';
      const ink = getComputedStyle(list).color;
      const dots = [...list.querySelectorAll('.unica-status-dot')];
      return dots.every((dot) => getComputedStyle(dot).backgroundColor === ink);
    });
    assert.ok(forced, 'system ink replaces both the axis dots and the signals');
  },
  'DisclosureList retains named controls and returns nested focus without disturbing the timeline':
    async ({ page, mount }) => {
      await mount('content-records', {
        direction: 'rtl',
        theme: 'pixel-light',
        textScale: 120,
        forcedColors: 'active',
        reducedMotion: 'reduce',
      });
      const trigger = page.getByRole('button', { name: 'Archive' });
      const edges = await trigger.evaluate((el) => {
        const header = el.closest('.unica-record-frame-header');
        return ['name', 'signal', 'support'].map(
          (slot) =>
            header.querySelector('.unica-record-frame-' + slot + ' bdi').getBoundingClientRect()
              .right,
        );
      });
      assert.ok(
        edges.every((edge) => Math.abs(edge - edges[0]) < 1),
        'Wrapped status and supporting text align with the title after its icon in RTL',
      );
      const checkbox = page.getByRole('checkbox', { name: 'Select archive' });
      await checkbox.check();
      await page.getByRole('button', { name: 'Pin 0' }).click();
      await page.getByRole('button', { name: 'Pin 1' }).waitFor();
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      await page.getByRole('button', { name: 'Pin 1' }).press('Tab');
      const current = page.getByRole('link', { name: 'Receipt' });
      await assertFocused(current);
      assert.equal(await current.getAttribute('href'), '');
      assert.equal(await current.getAttribute('aria-current'), 'page');
      await trigger.press('Space');
      const draft = page.getByRole('textbox', { name: 'Draft', exact: true });
      const rows = page.getByRole('list', { name: 'Details' }).getByRole('listitem');
      const first = await rows.first().boundingBox();
      const last = await rows.last().boundingBox();
      assert.equal(first.y + first.height, last.y, 'nested branch segments must meet');
      const connectors = await page.getByRole('list', { name: 'Details' }).evaluate((group) => {
        const header = group
          .closest('.unica-record-frame-body')
          .querySelector('.unica-record-frame-header');
        const branch = () => getComputedStyle(header, '::before').content;
        const before = branch();
        for (const child of group.children) {
          child.hidden = true;
        }
        const empty = branch();
        for (const child of group.children) {
          child.hidden = false;
        }
        return [before, empty, branch()];
      });
      assert.deepEqual(connectors, ['""', 'none', '""']);
      const offset = await page.getByRole('link', { name: 'Report' }).evaluate((link) => {
        const row = link.closest('li');
        const label = link.querySelector('bdi').getBoundingClientRect();
        return (
          label.top +
          label.height / 2 -
          row.getBoundingClientRect().top -
          parseFloat(getComputedStyle(row, '::after').blockSize)
        );
      });
      assert.ok(Math.abs(offset) <= 1, 'linked leaf and connector share the first line');
      assert.equal(
        await page
          .getByRole('list', { name: 'Attachments' })
          .evaluate((list) => getComputedStyle(list.firstElementChild, '::after').content),
        'none',
      );
      await draft.fill('kept');
      await draft.press('Escape');
      await assertFocused(trigger);
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      const form = page.getByRole('form');
      assert.equal(await form.evaluate((node) => new FormData(node).get('draft')), 'kept');
      await form.evaluate((node) => node.reset());
      assert.equal(await checkbox.isChecked(), false);
      await trigger.press('Enter');
      assert.equal(await draft.inputValue(), 'initial');
      await page.getByRole('button', { name: 'Inspect' }).press('Tab');
      await assertFocused(page.getByRole('link', { name: 'Previous' }));
      const timeline = page.getByRole('list', { name: 'Events' });
      await timeline.evaluate((el) => {
        for (const item of [...el.children].slice(1)) {
          item.hidden = true;
        }
      });
      assert.equal(await timeline.getByRole('listitem').count(), 1);
      assert.equal(
        await timeline.evaluate((el) => getComputedStyle(el.firstElementChild, '::after').content),
        'none',
      );
      await timeline.getByRole('button').evaluate((el) => {
        el.hidden = true;
      });
      assert.equal(await timeline.getByRole('button').count(), 0);
      await timeline.evaluate((el) => {
        el.hidden = true;
      });
      assert.equal(await timeline.isVisible(), false);
    },
  'SuggestionMenu moves only the list, preserves the editor and accepts exactly one insertion':
    async ({ page, mount }) => {
      await mount('content-records', { theme: 'soft-light', surface: 'overlay' });
      const input = page.getByRole('textbox', { name: 'Section draft' });
      await input.fill('/');
      const list = page.getByRole('listbox');
      await list.waitFor();
      assert.equal(await input.getAttribute('aria-controls'), await list.getAttribute('id'));
      const top = await page.evaluate(() => scrollY);
      const options = list.getByRole('option');
      const n = await options.count();
      for (let i = 0; i < n; i++) {
        await page.keyboard.press('ArrowDown');
      }
      await assertFocused(input);
      assert.equal(
        await input.getAttribute('aria-activedescendant'),
        await options.last().getAttribute('id'),
      );
      assert.equal(await page.evaluate(() => scrollY), top);
      const scroll = page.locator('.unica-suggestion-menu-scroll');
      assert.ok(await scroll.evaluate((el) => el.scrollTop > 0));
      await scroll.evaluate((el) => {
        el.style.maxBlockSize = '96px';
      });
      await page.waitForFunction(() => {
        const owner = document.querySelector('.unica-suggestion-menu-scroll');
        const active = owner.querySelector('[data-unica-suggestion-menu-active]');
        return active.getBoundingClientRect().bottom <= owner.getBoundingClientRect().bottom;
      });
      await scroll.evaluate((el) => {
        el.scrollTop = 0;
      });
      await page.keyboard.press('ArrowDown');
      assert.ok(await scroll.evaluate((el) => el.scrollTop > 0));
      await page.keyboard.press('Escape');
      await list.waitFor({ state: 'hidden' });
      assert.equal(await input.getAttribute('aria-controls'), null);
      await input.fill('/cal');
      await list.waitFor();
      await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
      assert.equal(await input.inputValue(), '/cal');
      await page.keyboard.press('Enter');
      assert.equal(await input.inputValue(), '[Callout] ');
      await input.fill('/');
      await page.getByRole('option', { name: 'Callout' }).click();
      assert.equal(await input.inputValue(), '[Callout] ');
      await assertFocused(input);
      await input.fill('/');
      await list.waitFor();
      await page.keyboard.press('Tab');
      await assertFocused(page.getByRole('textbox', { name: 'Follow-up' }));
      await list.waitFor({ state: 'hidden' });
    },
  'SuggestionMenu moves with layout changes and closes when an ancestor clips the caret': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 900, height: 1250 });
    await mount('content-records');
    const input = page.getByRole('textbox', { name: 'Section draft' });
    const panel = page.getByRole('listbox');
    const boundary = page.locator('[data-suggestion-boundary]');
    await input.fill('/');
    await panel.waitFor();
    const before = await panel.boundingBox();
    await boundary.evaluate((el) => {
      el.style.marginTop = '60px';
    });
    await page.waitForFunction(
      (y) => Math.abs(document.querySelector('[role=listbox]').getBoundingClientRect().y - y) < 1,
      before.y + 60,
    );
    await boundary.evaluate((el) => {
      el.style.overflow = 'hidden';
      el.style.height = '1px';
    });
    await panel.waitFor({ state: 'hidden' });
    assert.equal(await input.getAttribute('aria-controls'), null);
    await assertFocused(input);
  },
  'SuggestionMenu moves with a fixed editor escaping a collapsed scrollport': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 900, height: 1250 });
    await mount('content-records');
    const input = page.getByRole('textbox', { name: 'Section draft' });
    const panel = page.getByRole('listbox');
    await input.fill('/');
    await panel.waitFor();
    await input.evaluate((el) => {
      const parent = el.closest('[data-suggestion-boundary]');
      parent.style.overflow = 'hidden';
      parent.style.height = '0px';
      parent.scrollTop = el.getBoundingClientRect().top - parent.getBoundingClientRect().top + 18;
    });
    await panel.waitFor({ state: 'hidden' });
    assert.equal(await input.getAttribute('aria-controls'), null);
    await input.evaluate((el) => {
      el.style.cssText = 'position: fixed; top: 60px; left: 20px; width: 320px';
    });
    await input.fill('/cal');
    await panel.getByRole('option', { name: 'Callout' }).waitFor();
    await assertFocused(input);
  },
  'SuggestionMenu moves to the larger side when a resize releases its height cap': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1100, height: 300 });
    await mount('content-records');
    const input = page.getByRole('textbox', { name: 'Section draft' });
    const panel = page.locator('[data-suggestion-boundary] [popover]:popover-open');
    await page.locator('[data-suggestion-boundary]').evaluate((el) => {
      el.style.cssText = 'position: fixed; top: calc(100vh - 232px); left: 20px; width: 340px';
    });
    await input.fill('/');
    await panel.waitFor();
    const before = await panel.boundingBox();
    assert.ok(before.y > (await input.boundingBox()).y);
    await page.setViewportSize({ width: 1100, height: 768 });
    await page.waitForFunction((initialHeight) => {
      const box = document
        .querySelector('[data-suggestion-boundary] [popover]:popover-open')
        .getBoundingClientRect();
      return (
        box.height > initialHeight &&
        box.bottom <
          document.querySelector('[data-suggestion-boundary] textarea').getBoundingClientRect()
            .top +
            16
      );
    }, before.height);
    await assertFocused(input);
  },
  'SuggestionMenu moves back into document flow with the formatting toolbar': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 900, height: 1650 });
    await mount('content-records');
    const toggle = page.getByRole('button', { name: 'Change placement' });
    await toggle.click();
    const actions = page.getByRole('toolbar', { name: 'Adaptive actions' });
    const options = page.getByRole('listbox', { name: 'Adaptive options' });
    const boxes = () => Promise.all([actions.boundingBox(), options.boundingBox()]);
    const inline = await boxes();
    await toggle.click();
    await page.locator('[popover]:popover-open').first().waitFor();
    assert.notDeepEqual(await boxes(), inline);
    await toggle.click();
    assert.equal(await page.locator('[popover]:popover-open').count(), 0);
    assert.deepEqual(await boxes(), inline);
  },
  'SuggestionMenu moves out of the way when the editor becomes invisible without resizing': async ({
    page,
    mount,
  }) => {
    await mount('content-records');
    const input = page.getByRole('textbox', { name: 'Section draft' });
    await page.addStyleTag({ content: '[data-concealed] { opacity: 0 !important }' });
    const panel = page.getByRole('listbox');
    for (const host of ['input', 'parent']) {
      const query = host === 'input' ? '/' : '/cal';
      await input.fill(query);
      await panel.waitFor();
      await input.evaluate((el, wrapper) => {
        if (wrapper === 'input') {
          el.style.opacity = '0';
        } else {
          el.parentElement.setAttribute('data-concealed', '');
        }
      }, host);
      await panel.waitFor({ state: 'hidden' });
      assert.equal(await input.getAttribute('aria-activedescendant'), null);
      await input.press('Enter');
      assert.equal(await input.inputValue(), query + '\n');
      await input.evaluate((el) => el.style.removeProperty('opacity'));
    }
  },
  'SuggestionMenu moves into the top layer with a scrolled document and parent popover': async ({
    page,
    mount,
  }) => {
    await mount('content-records');
    const input = page.getByRole('textbox', { name: 'Section draft' });
    const menu = page.getByRole('listbox');
    const boundary = page.locator('[data-suggestion-boundary]');
    await boundary.evaluate((el) => {
      document.documentElement.style.overflow = 'auto';
      document.body.style.paddingBlock = '1500px';
      el.scrollIntoView({ block: 'center' });
    });
    assert.ok(await page.evaluate(() => scrollY > innerHeight));
    await input.fill('/');
    await menu.waitFor();
    await input.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    await boundary.evaluate((el) => {
      const host = el.parentElement;
      host.style.overflow = 'hidden';
      host.style.height = '20px';
      el.popover = 'manual';
      el.showPopover();
      window.scrollTo(0, 0);
    });
    await input.fill('/cal');
    await menu.getByRole('option', { name: 'Callout' }).waitFor();
    await assertFocused(input);
  },
  'FloatingToolbar applies no action once the editor becomes inert': async ({ page, mount }) => {
    await mount('content-records');
    await page.getByRole('button', { name: 'Format selection' }).click();
    const editor = page.getByRole('textbox', { name: 'Draft text' });
    await editor.focus();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('F8');
    const toolbar = page.getByRole('toolbar');
    await assertFocused(toolbar.getByRole('button').first());
    await editor.evaluate((el) => {
      el.inert = true;
    });
    await toolbar.waitFor({ state: 'hidden' });
    assert.equal(await editor.locator('b,strong').count(), 0);
  },
  'FloatingToolbar applies only the selected phrase and consumes one Escape in a dialog': async ({
    page,
    mount,
  }) => {
    await mount('content-records', { theme: 'soft-dark', reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Format selection' }).click();
    const dialog = page.getByRole('dialog');
    const editor = dialog.getByRole('textbox', { name: 'Draft text' });
    await editor.evaluate((node) => {
      node.focus();
      const phrase = Array.from(node.childNodes).find((child) =>
        child.textContent.startsWith('the original'),
      );
      getSelection().setBaseAndExtent(phrase, 0, phrase, 3);
    });
    const toolbar = dialog.getByRole('toolbar');
    await toolbar.waitFor();
    const disabled = toolbar.getByRole('button', { name: 'Italic' });
    assert.ok(await disabled.isDisabled());
    await disabled.click({ force: true });
    await toolbar.waitFor();
    await toolbar.evaluate((el) => {
      el.style.width = '82px';
    });
    await page.waitForFunction(() => {
      const row = document.querySelector('[role=toolbar]');
      return row.scrollWidth > row.clientWidth && row.offsetHeight > row.clientHeight + 2;
    });
    await toolbar.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const bar = await toolbar.boundingBox();
    await page.mouse.click(bar.x + 2, bar.y + bar.height / 2);
    await assertFocused(editor);
    const track = await toolbar.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return (
        rect.top +
        el.clientTop +
        el.clientHeight +
        (el.offsetHeight - el.clientHeight - 2 * el.clientTop) / 2
      );
    });
    await page.mouse.move(bar.x + 16, track);
    await page.mouse.down();
    await page.mouse.move(bar.x + 64, track, { steps: 6 });
    await page.mouse.up();
    await page.waitForFunction(() => document.querySelector('[role=toolbar]').scrollLeft > 0);
    assert.equal(await page.evaluate(() => getSelection().toString()), 'the');
    await toolbar.evaluate((el) => {
      el.style.width = 'auto';
    });
    await assertFocused(editor);
    await page.keyboard.press('F8');
    await assertFocused(toolbar.getByRole('button').first());
    await page.keyboard.press('ArrowRight');
    await assertFocused(toolbar.getByRole('button').nth(2));
    await page.keyboard.press('ArrowRight');
    const last = toolbar.getByRole('button').last();
    await assertFocused(last);
    for (const dir of ['ltr', 'rtl']) {
      await toolbar.evaluate((el, direction) => {
        el.dir = direction;
        el.style.width = '80px';
      }, dir);
      await page.waitForFunction(() => {
        const row = document.activeElement.closest('[role=toolbar]');
        const left = row.getBoundingClientRect().left + row.clientLeft;
        const item = document.activeElement.getBoundingClientRect();
        return item.left >= left + 4 && item.right <= left + row.clientWidth - 4;
      });
      await toolbar.evaluate((el) => {
        el.scrollLeft = 0;
      });
      await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
      await assertFocused(last);
      assert.ok(await toolbar.evaluate((el) => Math.abs(el.scrollLeft) > 0));
      // Let the toolbar observe its natural width between the two 80px cases.
      // Reading layout alone can coalesce both resizes into the same frame.
      await toolbar.evaluate(
        (el) =>
          new Promise((resolve) => {
            const observer = new ResizeObserver(() => {
              if (el.clientWidth > 80) {
                observer.disconnect();
                resolve();
              }
            });
            observer.observe(el);
            el.style.width = 'auto';
          }),
      );
      await assertFocused(last);
    }
    await toolbar.evaluate((el) => {
      el.dir = 'ltr';
      el.style.width = '80px';
    });
    await page.keyboard.press('Escape');
    await toolbar.waitFor({ state: 'hidden' });
    await assertFocused(editor);
    assert.equal(await page.evaluate(() => getSelection().toString()), 'the');
    await page.keyboard.press('F8');
    await toolbar.waitFor();
    await assertFocused(toolbar.getByRole('button').first());
    assert.ok(
      await toolbar.evaluate(
        (el) =>
          document.activeElement.getBoundingClientRect().left >= el.getBoundingClientRect().left,
      ),
    );
    await page.keyboard.press('Enter');
    await assertFocused(editor);
    assert.equal(await editor.locator('b,strong').innerText(), 'the');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  },
};
