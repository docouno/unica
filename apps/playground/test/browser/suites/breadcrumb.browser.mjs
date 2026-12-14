import assert from 'node:assert/strict';
import { assertFocused, getBox, pressKeys, textContrast } from '../helpers.mjs';

const themes = [
  'soft-dark',
  'soft-light',
  'frost-dark',
  'frost-light',
  'pixel-dark',
  'pixel-light',
];

function computed(locator, ...properties) {
  return locator.evaluate(
    (node, keys) => keys.map((key) => getComputedStyle(node).getPropertyValue(key)),
    properties,
  );
}

function colorIn(locator, color) {
  return locator.evaluate((node, colorValue) => {
    const probe = node.appendChild(document.createElement('span'));
    probe.style.color = colorValue;
    const paint = getComputedStyle(probe).color;
    probe.remove();
    return paint;
  }, color);
}

function openWorkbench(page, origin, params) {
  const url = new URL('/', origin);
  url.search = new URLSearchParams(params);
  return page.goto(url.href);
}

function waitForVisibleTrailFocus(page, width = 56) {
  return page.waitForFunction((limit) => {
    const target = document.activeElement;
    const list = target.closest('ol');
    if (!list || list.clientWidth > limit) {
      return false;
    }
    const item = target.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    return item.left >= bounds.left - 1 && item.right <= bounds.right + 1;
  }, width);
}

function resizeSlot(slot, width) {
  return slot.evaluate((element, size) => {
    element.style.setProperty('--example-trail-width', size + 'px');
  }, width);
}

function renameAncestor(page, label, href = '#runbooks') {
  return page.evaluate(
    (detail) => {
      document.dispatchEvent(new CustomEvent('change-ancestor-label', { detail }));
    },
    { label, href },
  );
}

function naturalTrailWidth(nav) {
  return nav.locator(':scope > ol').evaluate((list) => {
    const gap = Number.parseFloat(getComputedStyle(list).columnGap);
    return (
      [...list.children].reduce((width, item) => width + item.getBoundingClientRect().width, 0) +
      gap * (list.children.length - 1)
    );
  });
}

async function assertCompactGeometry(nav, controls, minimum) {
  const rail = await getBox(nav.locator(':scope > ol'));
  const targets = await Promise.all(controls.map((control) => getBox(control)));
  const byPosition = targets.toSorted((a, b) => a.x - b.x);
  for (const [index, target] of byPosition.entries()) {
    assert.ok(target.width >= minimum && target.height >= minimum, JSON.stringify(target));
    assert.ok(target.x >= rail.x - 0.5 && target.x + target.width <= rail.x + rail.width + 0.5);
    assert.ok(Math.abs(target.y - targets[0].y) <= 0.5, 'All targets share one row');
    if (index > 0) {
      assert.ok(byPosition[index - 1].x + byPosition[index - 1].width <= target.x + 0.5);
    }
  }
}

async function assertGeometry(page, target, direction) {
  const nav = page.getByRole('navigation', { name: 'Long trail' });
  await nav.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const report = await nav.evaluate((root) => {
    const rect = (node) => node.getBoundingClientRect().toJSON();
    const list = root.querySelector('ol');
    const [home, ancestor, group, word, current] = list.children;
    const linkBoxes = [...list.querySelectorAll('a')].map(rect);
    const token = word.querySelector('a').firstChild;
    const range = document.createRange();
    range.selectNodeContents(token);
    const lines = [...range.getClientRects()].map((line) => line.toJSON());
    const segments = [...list.children].map((item) => {
      const label = item.lastElementChild;
      const separator = item.querySelector(':scope > [aria-hidden="true"]');
      return {
        item: rect(item),
        label: rect(label),
        separator: separator ? rect(separator) : null,
      };
    });
    return {
      list: rect(list),
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      linkBoxes,
      lines,
      segments,
      token: token.textContent,
      homeScale: getComputedStyle(home.querySelector('svg')).scale,
      caretScale: getComputedStyle(ancestor.querySelector('[aria-hidden="true"] svg')).scale,
      currentMarker: current.querySelector('a').getAttribute('aria-current'),
      groupText: group.textContent,
    };
  });
  assert.equal(report.viewport, 360);
  assert.equal(report.scrollWidth, 360);
  assert.ok(report.list.width <= 320);
  assert.ok(report.lines.length > 1);
  assert.equal(report.token, 'DatabaseReliabilityAndDisasterRecoveryRunbooks');
  assert.equal(report.currentMarker, 'page');
  assert.equal(report.groupText, 'Incident response');
  assert.equal(report.homeScale, 'none');
  assert.equal(report.caretScale, direction === 'rtl' ? '-1 1' : 'none');
  for (const line of report.lines) {
    assert.ok(line.left >= report.list.left - 1 && line.right <= report.list.right + 1);
  }
  for (const { item, label, separator } of report.segments) {
    assert.ok(item.left >= report.list.left && item.right <= report.list.right + 0.5);
    if (separator) {
      assert.equal(separator.top, label.top);
      assert.equal(separator.top, item.top);
      assert.ok(
        direction === 'rtl' ? separator.left >= label.right : separator.right <= label.left,
      );
    }
  }
  for (const [index, box] of report.linkBoxes.entries()) {
    assert.ok(box.width >= target && box.height >= target, JSON.stringify(box));
    for (const next of report.linkBoxes.slice(index + 1)) {
      assert.ok(
        next.left >= box.right || next.right <= box.left || next.top >= box.bottom,
        'Link targets must not overlap',
      );
    }
  }
  for (const link of await nav.getByRole('link').all()) {
    const hit = await link.evaluate((node) => {
      const { left, top, right, bottom } = node.getBoundingClientRect();
      const midX = (left + right) / 2;
      const midY = (top + bottom) / 2;
      return [
        [left + 1, midY],
        [right - 1, midY],
        [midX, top + 1],
        [midX, bottom - 1],
      ].every(([x, y]) => node.contains(document.elementFromPoint(x, y)));
    });
    assert.ok(hit, `Expected all four edges to hit ${await link.getAttribute('data-testid')}`);
  }
}

export default {
  'Breadcrumb responds to a gap change with unchanged item and container sizes': async ({
    page,
    mount,
  }) => {
    await mount('breadcrumb-collapse');
    const nav = page.getByRole('navigation', { name: 'Spaced path' });
    const trigger = nav.getByRole('button', { name: 'Ancestors', exact: true });
    await trigger.waitFor();
    await page.addStyleTag({ content: '[data-density="compact"] { --space-12: 8px }' });
    await nav.evaluate((node) => node.parentElement.setAttribute('data-density', 'compact'));
    await trigger.waitFor({ state: 'detached' });
    await nav.evaluate((node) => {
      node.parentElement.style.inlineSize = '64px';
    });
    await trigger.waitFor();
    const last = nav.getByRole('link', { name: 'D', exact: true });
    await last.focus();
    await waitForVisibleTrailFocus(page, 64);
    await nav.evaluate((node) => node.parentElement.removeAttribute('data-density'));
    await waitForVisibleTrailFocus(page, 64);
    await assertFocused(last);
    for (const dir of ['rtl', 'ltr']) {
      await nav.evaluate((node, value) => node.parentElement.setAttribute('dir', value), dir);
      await waitForVisibleTrailFocus(page, 64);
      await assertFocused(last);
    }
    await nav.evaluate((node) => {
      node.parentElement.style.inlineSize = '150px';
    });
    await trigger.waitFor();
    await nav.evaluate((node) => {
      node.dataset.unicaBreadcrumbSize = 'm';
    });
    await trigger.waitFor({ state: 'detached' });
    assert.equal(await nav.getByRole('link').count(), 4);
  },

  'Breadcrumb transfers focus when a retained link becomes concealed or unavailable': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 700, height: 370 });
    await mount('breadcrumb-collapse');
    const nav = page.getByRole('navigation', { name: 'Growing path' });
    const setCurrent = (detail) =>
      page.evaluate(
        (value) => document.dispatchEvent(new CustomEvent('change-path-count', { detail: value })),
        detail,
      );
    await setCurrent(false);
    const last = nav.getByRole('link', { name: 'Recovery guides' });
    await nav.evaluate((node) => {
      node.parentElement.style.width = '500px';
    });
    await nav.getByRole('link', { name: 'Systems' }).waitFor();
    await last.focus();
    await nav.evaluate((node) => {
      node.parentElement.style.width = '56px';
    });
    await waitForVisibleTrailFocus(page);
    await nav.evaluate((node) => {
      node.parentElement.style.width = '182px';
    });
    await setCurrent(true);
    const trigger = nav.getByRole('button', { name: 'Ancestors', exact: true });
    await trigger.and(page.locator(':focus')).waitFor();
    await trigger.press('Enter');
    const first = nav.getByRole('link', { name: 'Systems' });
    const focused = page.locator(':focus');
    await first.and(focused).waitFor();
    const body = nav.locator('.unica-popover-body');
    await body.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });
    await page.waitForFunction(
      () =>
        document
          .querySelector('.unica-popover-body')
          ?.style.getPropertyValue('--_scrollbar-activity') === '1',
    );
    await page.waitForFunction(
      () =>
        !document
          .querySelector('.unica-popover-body')
          ?.style.getPropertyValue('--_scrollbar-activity'),
    );
    assert.ok(await body.evaluate((node) => node.scrollTop > 0));
    await assertFocused(first);
    await body.evaluate((node) => {
      node.scrollTop = 0;
    });
    await page.addStyleTag({
      content: '[data-concealed] a[href="#systems"] { visibility: hidden }',
    });
    for (const attr of ['hidden', 'inert', 'data-concealed']) {
      const owner =
        attr === 'data-concealed' ? nav.locator('..') : nav.locator('a[href="#systems"]');
      await owner.evaluate((node, name) => node.setAttribute(name, ''), attr);
      await last.and(focused).waitFor();
      if (attr === 'data-concealed') {
        await page.setViewportSize({ width: 700, height: 240 });
      }
      await page.waitForFunction(() => {
        const node = document.activeElement;
        const body = node.closest('.unica-popover-body');
        if (!body || body.scrollTop === 0) {
          return false;
        }
        const item = node.getBoundingClientRect();
        const bounds = body.getBoundingClientRect();
        return (
          item.top >= bounds.top - 1 && item.bottom <= Math.min(innerHeight, bounds.bottom) + 1
        );
      });
      await owner.evaluate((node, name) => node.removeAttribute(name), attr);
      await first.focus();
    }
    await page.evaluate(() => document.dispatchEvent(new Event('remove-path-ancestor')));
    await nav.getByRole('link', { name: 'Recovery guides' }).and(page.locator(':focus')).waitFor();
  },

  'Breadcrumb skips an unavailable first ancestor when the closed disclosure disappears': async ({
    page,
    mount,
  }) => {
    await mount('breadcrumb-collapse');
    const nav = page.getByRole('navigation', { name: 'Spaced path' });
    const trigger = nav.getByRole('button', { name: 'Ancestors', exact: true });
    await trigger.waitFor();
    await nav.locator('a[href="#B"]').evaluate((node) => {
      node.inert = true;
    });
    await trigger.press('Enter');
    const restored = nav.getByRole('link', { name: 'C', exact: true });
    await restored.and(page.locator(':focus')).waitFor();
    await page.keyboard.press('Escape');
    await trigger.and(page.locator(':focus')).waitFor();
    await nav.evaluate((node) => {
      node.parentElement.style.inlineSize = '400px';
    });
    await trigger.waitFor({ state: 'detached' });
    await assertFocused(restored);
  },

  'Breadcrumb hydrates the SSR trail before measuring the compact path': async ({
    page,
    mount,
    renderFixture,
  }) => {
    const markup = await renderFixture('breadcrumb-collapse-ssr');
    await mount('breadcrumb-collapse-hydration');
    const host = page.getByTestId('hydration-root');
    await host.evaluate((element, html) => {
      element.innerHTML = html;
    }, markup);
    const nav = host.getByRole('navigation', { name: 'Engineering path' });
    const disclosure = nav.getByRole('button', { name: 'Ancestors', exact: true });
    const ancestor = nav.getByRole('link', { name: 'Runbooks', exact: true });
    await ancestor.waitFor();
    assert.equal(await disclosure.count(), 0);
    const serverNav = await nav.elementHandle();
    try {
      await page.getByRole('button', { name: 'Connect breadcrumb' }).click();
      await disclosure.waitFor();
      assert.equal(await nav.evaluate((element, server) => element === server, serverNav), true);
      assert.equal(await ancestor.count(), 0);
      assert.equal(await nav.locator('#compact-runbooks').count(), 1);
    } finally {
      await serverNav.dispose();
    }
  },

  'Breadcrumb collapses within its slot and returns focus as the path changes shape': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mount('breadcrumb-collapse');
    const slot = page.getByTestId('compact-slot');
    const nav = page.getByRole('navigation', { name: 'Engineering path' });
    const disclosure = nav.getByRole('button', { name: 'Ancestors', exact: true });
    const panel = nav.getByRole('dialog', { name: 'Ancestors' });
    const ancestor = nav.getByRole('link', { name: 'Runbooks', exact: true });
    const root = nav.getByRole('link', { name: 'Engineering', exact: true });
    const current = nav.locator('[aria-current="page"]');
    await disclosure.waitFor();
    assert.equal(await ancestor.count(), 0);
    assert.equal(await nav.locator('#compact-runbooks').count(), 1);
    assert.equal(await nav.getByRole('listitem').count(), 3);
    await assertCompactGeometry(nav, [root, disclosure], 24);
    const last = await getBox(current);
    const button = await getBox(disclosure);
    assert.ok(last.x >= button.x + button.width);
    assert.equal(await current.textContent(), 'Restore from snapshot backup');

    await resizeSlot(slot, 610);
    await ancestor.waitFor();
    assert.equal(await disclosure.count(), 0);
    await ancestor.focus();
    await resizeSlot(slot, 205);
    await disclosure.waitFor();
    await assertFocused(disclosure);
    await pressKeys(page, 'Space');
    await panel.waitFor();
    await assertFocused(ancestor);
    assert.equal(await nav.locator('#compact-runbooks').count(), 1);
    await resizeSlot(slot, 610);
    await panel.waitFor({ state: 'hidden' });
    await assertFocused(ancestor);

    await resizeSlot(slot, 205);
    await disclosure.waitFor();
    await pressKeys(page, 'Enter');
    await panel.waitFor();
    await pressKeys(page, 'Escape');
    await panel.waitFor({ state: 'hidden' });
    await disclosure.and(nav.locator(':focus')).waitFor();
    await resizeSlot(slot, 610);
    await ancestor.waitFor();
    await assertFocused(ancestor);

    await resizeSlot(slot, 205);
    await disclosure.click();
    await ancestor.click();
    await page.waitForURL((url) => url.hash === '#runbooks');
    await panel.waitFor({ state: 'hidden' });

    await disclosure.focus();
    await resizeSlot(slot, 56);
    await waitForVisibleTrailFocus(page);
    await assertFocused(disclosure);
    const scroll = nav.locator(':scope > ol');
    assert.ok(await scroll.evaluate((element) => element.scrollWidth > element.clientWidth));
    await root.focus();
    await pressKeys(page, 'Tab');
    await assertFocused(disclosure);
    assert.ok(await scroll.evaluate((element) => element.scrollLeft > 0));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 1440);
  },

  'Breadcrumb remeasures concealed text and font changes in an unchanged slot': async ({
    page,
    mount,
  }) => {
    await mount('breadcrumb-collapse');
    const slot = page.getByTestId('compact-slot');
    const nav = page.getByRole('navigation', { name: 'Engineering path' });
    const disclosure = nav.getByRole('button', { name: 'Ancestors', exact: true });
    const short = nav.getByRole('link', { name: 'iiiiiiiiiiiiiiiiii', exact: true });
    await resizeSlot(slot, 650);
    await renameAncestor(page, 'iiiiiiiiiiiiiiiiii');
    await short.waitFor();
    await nav.evaluate((element) => {
      element.style.fontFamily = 'Arial, sans-serif';
    });
    const proportional = await naturalTrailWidth(nav);
    await nav.evaluate((element) => {
      element.style.fontFamily = 'monospace';
    });
    const monospaced = await naturalTrailWidth(nav);
    assert.ok(monospaced > proportional + 5);
    await nav.evaluate((element) => {
      element.style.fontFamily = 'Arial, sans-serif';
    });
    await resizeSlot(slot, Math.ceil((proportional + monospaced) / 2));
    await short.waitFor();
    const initialWidth = (await getBox(slot)).width;

    await renameAncestor(page, 'CrossRegionalDisasterRecoveryAndRestorationRunbooks');
    await disclosure.waitFor();
    await renameAncestor(page, 'iiiiiiiiiiiiiiiiii');
    await disclosure.waitFor({ state: 'hidden' });
    await short.waitFor();
    await nav.evaluate((element) => {
      element.style.fontFamily = 'monospace';
    });
    await disclosure.waitFor();
    await nav.evaluate((element) => {
      element.style.fontFamily = 'Arial, sans-serif';
    });
    await disclosure.waitFor({ state: 'hidden' });
    assert.equal((await getBox(slot)).width, initialWidth);
    assert.equal(await short.count(), 1);
  },

  'Breadcrumb keeps the live authored link, ref and state across disclosure and expansion': async ({
    page,
    mount,
  }) => {
    await mount('breadcrumb-collapse');
    const slot = page.getByTestId('compact-slot');
    const nav = page.getByRole('navigation', { name: 'Engineering path' });
    const disclosure = nav.getByRole('button', { name: 'Ancestors', exact: true });
    const panel = nav.getByRole('dialog', { name: 'Ancestors' });
    const anchor = nav.locator('#compact-runbooks');
    const original = await anchor.elementHandle();
    assert.ok(original);
    const attachments = await anchor.getAttribute('data-ref-attachments');
    const assertLive = async (label, href) => {
      assert.equal(await anchor.count(), 1);
      assert.equal(await anchor.evaluate((link, before) => link === before, original), true);
      assert.equal(await anchor.getAttribute('data-ref-attachments'), attachments);
      assert.equal(await anchor.getAttribute('href'), href);
      assert.equal(await anchor.textContent(), label);
    };
    try {
      await disclosure.waitFor();
      await renameAncestor(page, 'Published recovery runbooks', '#published');
      await disclosure.click();
      const link = panel.getByRole('link', { name: 'Published recovery runbooks' });
      await link.waitFor();
      await assertLive('Published recovery runbooks', '#published');

      await renameAncestor(page, 'Updated recovery runbooks', '#updated');
      await panel.getByRole('link', { name: 'Updated recovery runbooks' }).waitFor();
      await pressKeys(page, 'Escape');
      await panel.waitFor({ state: 'hidden' });
      await disclosure.and(nav.locator(':focus')).waitFor();
      await assertLive('Updated recovery runbooks', '#updated');

      await pressKeys(page, 'Enter');
      await panel.waitFor();
      await resizeSlot(slot, 610);
      await panel.waitFor({ state: 'hidden' });
      await assertFocused(anchor);
      await assertLive('Updated recovery runbooks', '#updated');
    } finally {
      await original.dispose();
    }
  },

  'Breadcrumb transfers focus to a surviving link when an open ancestor is removed': async ({
    page,
    mount,
  }) => {
    await mount('breadcrumb-collapse');
    const form = page.getByRole('form', { name: 'Document form' });
    const disclosure = form.getByRole('button', { name: 'Ancestors', exact: true });
    const panel = form.getByRole('dialog', { name: 'Ancestors' });
    const removed = panel.getByRole('link', { name: 'Accept new location' });
    const surviving = panel.getByRole('link', { name: 'Download guide' });
    await disclosure.click();
    await removed.focus();
    await assertFocused(removed);
    const original = await surviving.elementHandle();
    try {
      await page.evaluate(() => document.dispatchEvent(new Event('remove-path-ancestor')));
      await removed.waitFor({ state: 'detached' });
      await assertFocused(surviving);
      assert.equal(await surviving.evaluate((link, before) => link === before, original), true);
      await pressKeys(page, 'Escape');
      await panel.waitFor({ state: 'hidden' });
      await disclosure.and(form.locator(':focus')).waitFor();
    } finally {
      await original.dispose();
    }
  },

  'Breadcrumb restores lost focus when authored content replaces an open ancestor link': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mount('breadcrumb-collapse');
    const form = page.getByRole('form', { name: 'Document form' });
    const nav = form.getByRole('navigation', { name: 'Document path' });
    const disclosure = nav.getByRole('button', { name: 'Ancestors', exact: true });
    const panel = nav.getByRole('dialog', { name: 'Ancestors' });
    const first = panel.getByRole('link', { name: 'Unconfirmed guide' });
    const staticLabel = panel.getByText('Guide unavailable', { exact: true });
    const next = nav.getByRole('link', { name: 'Accept new location' });
    const focus = page.locator(':focus');
    const replace = (label, link) =>
      page.evaluate(
        (detail) => {
          document.dispatchEvent(new CustomEvent('replace-ancestor-link', { detail }));
        },
        { label, link },
      );

    await disclosure.click();
    await first.and(focus).waitFor();
    const originalItem = await first.evaluateHandle((anchor) => anchor.closest('li'));
    try {
      await replace('Guide unavailable', false);
      await staticLabel.waitFor();
      assert.equal(
        await staticLabel.evaluate(
          (label, original) => label.closest('li') === original,
          originalItem,
        ),
        true,
      );
      await next.and(focus).waitFor();
      await panel.waitFor();
    } finally {
      await originalItem.dispose();
    }

    await replace('Unconfirmed guide', true);
    await first.focus();
    const outside = form.getByRole('button', { name: 'Submit document' });
    await outside.focus();
    await replace('Guide unavailable', false);
    await staticLabel.waitFor();
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );
    await assertFocused(outside);
    await panel.waitFor();

    await resizeSlot(form, 1200);
    await disclosure.waitFor({ state: 'hidden' });
    await resizeSlot(form, Math.ceil(await naturalTrailWidth(nav)) + 16);
    const long = 'Cross-regional guide to reporting, verification, and disaster recovery';
    await replace(long, true);
    await disclosure.focus();
    await pressKeys(page, 'Enter');
    await panel.getByRole('link', { name: long }).and(focus).waitFor();
    await replace('Guide unavailable', false);
    await disclosure.waitFor({ state: 'hidden' });
    await next.and(focus).waitFor();
  },

  'Breadcrumb restores an available ancestor when children remove the disclosure': async ({
    page,
    mount,
  }) => {
    await mount('breadcrumb-collapse');
    const nav = page.getByRole('navigation', { name: 'Engineering path' });
    const disclosure = nav.getByRole('button', { name: 'Ancestors', exact: true });
    const ancestor = nav.getByRole('link', { name: 'Runbooks', exact: true });
    const changePath = (hasPage) =>
      page.evaluate((detail) => {
        document.dispatchEvent(new CustomEvent('change-path-count', { detail }));
      }, hasPage);
    for (const open of [false, true]) {
      await disclosure.focus();
      if (open) {
        await pressKeys(page, 'Enter');
        await ancestor.waitFor();
        await assertFocused(ancestor);
      }
      await changePath(false);
      await disclosure.waitFor({ state: 'hidden' });
      assert.equal(
        await ancestor.evaluate((element) => element === document.activeElement),
        true,
        `Expected focus on the restored link after removing the ${open ? 'open' : 'closed'} disclosure`,
      );
      assert.equal(await nav.locator('[aria-current]').count(), 0);
      await changePath(true);
      await disclosure.waitFor();
    }
  },

  'Breadcrumb keeps native links and a static focus fallback in the disclosure': async ({
    page,
    mount,
    watchPage,
  }) => {
    await mount('breadcrumb-collapse');
    const form = page.getByRole('form', { name: 'Document form' });
    const disclosure = form.getByRole('button', { name: 'Ancestors', exact: true });
    const panel = form.getByRole('dialog', { name: 'Ancestors' });
    const close = panel.getByRole('button', { name: 'Close ancestors' });
    await disclosure.click();
    await panel.waitFor();
    await assertFocused(panel.getByRole('link', { name: 'Unconfirmed guide' }));
    assert.equal(await panel.locator('[role="menuitem"]').count(), 0);
    assert.equal(
      await panel.getByRole('link', { name: 'Archived guides' }).getAttribute('href'),
      null,
    );
    await pressKeys(page, 'Shift+Tab');
    await assertFocused(close);
    await pressKeys(page, 'Tab', 'Tab');
    const routed = panel.getByRole('link', { name: 'Accept new location' });
    await assertFocused(routed);
    const [modified] = await Promise.all([
      page.context().waitForEvent('page'),
      routed.click({ modifiers: ['Control'] }),
    ]);
    watchPage(modified);
    await modified.waitForURL((url) => url.hash === '#routed');
    await modified.close();
    await panel.waitFor();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      panel.getByRole('link', { name: 'Download guide' }).click(),
    ]);
    assert.equal(download.suggestedFilename(), 'guide.html');
    await panel.getByRole('link', { name: 'Unconfirmed guide' }).click();
    await panel.waitFor();
    await panel.getByRole('link', { name: 'Restricted guide' }).click();
    await panel.waitFor();
    assert.equal(new URL(page.url()).hash, '');
    await routed.click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(await form.locator('[aria-current="page"]').textContent(), 'New guide');
    assert.equal(new URL(page.url()).hash, '');
    assert.equal(await page.getByTestId('compact-submits').textContent(), '0');

    const staticTrail = page.getByRole('navigation', { name: 'Static path' });
    const staticButton = staticTrail.getByRole('button', { name: 'Ancestors', exact: true });
    const staticPanel = staticTrail.getByRole('dialog', { name: 'Ancestors' });
    await staticButton.focus();
    await pressKeys(page, 'Enter');
    await staticPanel.waitFor();
    await assertFocused(staticPanel);
    await pressKeys(page, 'Escape');
    await staticPanel.waitFor({ state: 'hidden' });
    await staticButton.and(staticTrail.locator(':focus')).waitFor();
    await resizeSlot(page.getByTestId('static-slot'), 610);
    await staticButton.waitFor({ state: 'hidden' });
    await assertFocused(staticTrail);

    const one = page.getByRole('navigation', { name: 'One location' });
    const two = page.getByRole('navigation', { name: 'Two locations' });
    for (const nav of [one, two]) {
      assert.equal(await nav.getByRole('button').count(), 0);
    }
    assert.equal(await one.getByRole('listitem').count(), 1);
    assert.equal(await two.getByRole('link').count(), 2);
    assert.equal(await two.locator('[aria-current]').count(), 0);
    assert.equal(await page.getByRole('navigation', { name: 'No location' }).count(), 0);
  },

  'Breadcrumb stays within a mobile header next to three actions at 120 percent in RTL': async ({
    page,
    mount,
    watchPage,
  }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await mount('breadcrumb-collapse', { theme: 'frost-dark', textScale: 120, direction: 'rtl' });
    const touch = await page
      .context()
      .browser()
      .newContext({
        viewport: { width: 390, height: 760 },
        hasTouch: true,
      });
    try {
      const mobile = watchPage(await touch.newPage());
      await mobile.goto(page.url());
      const header = mobile.getByTestId('compact-header');
      const nav = header.getByRole('navigation', { name: 'Расположение' });
      const disclosure = nav.getByRole('button', { name: 'Разделы пути', exact: true });
      const root = nav.getByRole('link', { name: 'Инженерный отдел' });
      await disclosure.waitFor();
      await assertCompactGeometry(nav, [root, disclosure], 48);
      assert.deepEqual(await computed(nav, 'direction'), ['rtl']);
      assert.deepEqual(await computed(root, 'direction'), ['ltr']);
      const trail = await getBox(nav);
      const pageWidth = await mobile.evaluate(() => document.documentElement.scrollWidth);
      assert.equal(pageWidth, 390);
      for (const name of ['Search', 'Favorite', 'Settings']) {
        const action = await getBox(header.getByRole('button', { name }));
        assert.ok(action.x + action.width <= trail.x + 0.5);
      }
      await disclosure.tap();
      const dialog = nav.getByRole('dialog', { name: 'Разделы пути' });
      await dialog.waitFor();
      await dialog.getByRole('link', { name: 'Инструкции' }).waitFor();
      await dialog.getByRole('button', { name: 'Закрыть разделы' }).tap();
      await dialog.waitFor({ state: 'hidden' });
    } finally {
      await touch.close();
    }
  },

  'Breadcrumb ships its Usage and current-location examples in the Workbench': async ({
    page,
    origin,
  }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await openWorkbench(page, origin, {
      item: 'breadcrumb',
      tab: 'usage',
      family: 'frost',
      scheme: 'dark',
    });
    await page
      .getByRole('heading', { name: 'Links and router composition' })
      .waitFor({ timeout: 20_000 });
    await openWorkbench(page, origin, {
      item: 'breadcrumb',
      tab: 'states',
      slice: 'current',
      family: 'frost',
      scheme: 'dark',
      bounds: '1',
      raw: '1',
      freeze: '1',
    });
    await page.locator('html[data-wb-ready="1"]').waitFor({ state: 'attached', timeout: 15_000 });
    const currentStates = page.locator('.wb-story-frame[data-wb-slice="current"]');
    const disabled = currentStates.getByRole('link', { name: 'Guide', disabled: true }).first();
    await disabled.waitFor();
    assert.equal(await disabled.getAttribute('aria-current'), 'page');
  },

  'Breadcrumb navigates Folio and fits the narrow editor header': async ({ page, origin }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await openWorkbench(page, origin, {
      item: '04-document-reader',
      family: 'soft',
      scheme: 'dark',
      vp: '1280',
      raw: '1',
    });
    const workspace = page.frameLocator('iframe.folio-workspace-frame');
    const runbooks = workspace
      .getByRole('navigation', { name: 'Breadcrumb', exact: true })
      .getByRole('link', { name: 'Runbooks', exact: true });
    await runbooks.click({ timeout: 15_000 });
    await page.waitForURL((url) => url.searchParams.get('item') === '03-document-collection');
    await page.locator('html[data-wb-ready="1"]').waitFor({ timeout: 20_000 });
    const collectionTrail = workspace.getByRole('navigation', { name: 'Breadcrumb', exact: true });
    assert.equal(await collectionTrail.locator('[aria-current="page"]').textContent(), 'Runbooks');

    await openWorkbench(page, origin, {
      item: '05-rich-editor',
      family: 'pixel',
      scheme: 'light',
      vp: '360',
      scale: '120',
      dir: 'rtl',
      raw: '1',
    });
    await page.locator('html[data-wb-ready="1"]').waitFor({ timeout: 20_000 });
    const editorTrail = workspace.getByRole('navigation', { name: 'Breadcrumb', exact: true });
    assert.equal(
      await editorTrail.locator('[aria-current="page"]').textContent(),
      'ADR-014 Traffic Draining',
    );
    assert.ok(
      await editorTrail.getByRole('link', { name: 'Platform Eng', exact: true }).isVisible(),
    );
    await editorTrail.getByRole('button', { name: 'Ancestors', exact: true }).click();
    await editorTrail
      .getByRole('dialog', { name: 'Ancestors' })
      .getByText('Architecture', { exact: true })
      .waitFor();
  },

  'Breadcrumb keeps an ordered landmark and native link activation inside forms': async ({
    page,
    mount,
    watchPage,
  }) => {
    await mount('breadcrumb');
    const trail = page.getByRole('navigation', { name: 'Document route' });
    assert.equal(await trail.locator('ol > li').count(), 4);
    assert.equal(await trail.locator('[aria-current="page"]').textContent(), 'Guide');
    const snapshot = await trail.ariaSnapshot();
    assert.match(snapshot, /listitem:[\s\S]*link "Workspace"/u);
    assert.match(snapshot, /link "Archive" \[disabled\]/u);
    assert.doesNotMatch(snapshot, /listitem: \/|text: "\/"/u);

    const native = page.getByTestId('native');
    await page.getByTestId('start').focus();
    await pressKeys(page, 'Tab');
    await assertFocused(native);
    await pressKeys(page, 'Tab');
    await assertFocused(page.getByTestId('end'));
    await pressKeys(page, 'Shift+Tab');
    await assertFocused(native);
    await pressKeys(page, 'Space');
    await page.waitForFunction(() => scrollY > 0);
    assert.equal(new URL(page.url()).hash, '');
    await pressKeys(page, 'Enter');
    await page.waitForURL((url) => url.hash === '#destination');
    await assertFocused(page.locator('#destination'));
    assert.equal(await page.getByTestId('submits').textContent(), '0');
    assert.deepEqual(await page.locator('form').evaluate((form) => [...new FormData(form)]), [
      ['entry', 'keep'],
    ]);
    await page.goBack();
    const context = page.context();
    for (const options of [{ modifiers: ['Control'] }, { button: 'middle' }]) {
      const [tab] = await Promise.all([context.waitForEvent('page'), native.click(options)]);
      watchPage(tab);
      await tab.waitForURL((url) => url.hash === '#destination');
      assert.equal(new URL(page.url()).hash, '');
      await tab.close();
    }

    const home = page.getByRole('link', { name: 'Home', exact: true });
    assert.equal(await home.locator('svg').count(), 1);
    assert.equal(await home.getAttribute('aria-describedby'), 'external-note');
    assert.equal(await home.getAttribute('rel'), 'next noopener noreferrer');
    const [popup] = await Promise.all([page.waitForEvent('popup'), home.click()]);
    watchPage(popup);
    await popup.waitForURL((url) => url.hash === '#destination');
    assert.equal(await popup.evaluate(() => window.opener), null);
    await popup.close();
    const download = page.getByRole('link', { name: 'Download guide' });
    assert.equal(await download.getAttribute('rel'), 'license noopener noreferrer');
    const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
    assert.equal(file.suggestedFilename(), 'guide.html');
    assert.equal(await file.failure(), null);
  },

  'Breadcrumb preserves current meaning and suppresses disabled router activation and mounting':
    async ({ page, mount }) => {
      await mount('breadcrumb');
      const route = page.getByRole('link', { name: 'Routed guide' });
      const events = page.getByTestId('events');
      const mounts = page.getByTestId('mounts');
      const toggle = page.getByRole('button', { name: 'Toggle availability' });
      const read = page.getByRole('button', { name: 'Read refs' });
      const assertRefs = async (value) => {
        await read.click();
        assert.equal(await page.getByTestId('refs').textContent(), value);
      };
      await assertRefs('router');
      await route.click();
      assert.equal(await events.textContent(), 'pointer,child');
      assert.equal(new URL(page.url()).hash, '');
      assert.deepEqual(await computed(route, 'text-decoration-line', 'font-weight'), [
        'underline',
        '600',
      ]);

      await toggle.click();
      await assertRefs('fallback');
      assert.equal(await route.getAttribute('aria-current'), 'page');
      assert.equal(await route.getAttribute('aria-disabled'), 'true');
      assert.equal(await route.getAttribute('aria-describedby'), 'availability');
      assert.equal(await route.getAttribute('href'), null);
      assert.equal(await route.locator('span[aria-busy]').count(), 0);
      const box = await getBox(route);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      assert.equal(await events.textContent(), 'pointer,child');
      assert.equal(await mounts.textContent(), '1');
      assert.deepEqual(await computed(route, 'text-decoration-line', 'font-weight'), [
        'none',
        '600',
      ]);
      const disabled = page.getByRole('link', { name: 'Archive' });
      assert.deepEqual(await computed(route, 'color'), await computed(disabled, 'color'));
      assert.equal(
        await page
          .getByRole('link', { name: 'Ordinary unavailable link' })
          .getAttribute('aria-current'),
        null,
      );

      await page.emulateMedia({ forcedColors: 'active' });
      assert.deepEqual(await computed(route, 'color'), [await colorIn(route, 'GrayText')]);
      await toggle.click();
      await assertRefs('router');
      assert.equal(await mounts.textContent(), '2');
      assert.deepEqual(await computed(route, 'color'), [await colorIn(route, 'LinkText')]);
      await page.getByRole('button', { name: 'Toggle cancellation' }).click();
      await route.focus();
      await pressKeys(page, 'Enter');
      await page.waitForURL((url) => url.hash === '#destination');
      assert.equal(await events.textContent(), 'pointer,child,key,child,outer');
      await page.getByRole('button', { name: 'Remove route' }).click();
      await assertRefs('released');
      assert.equal(await page.getByRole('navigation', { name: 'Guide permalink' }).count(), 0);
    },

  'Breadcrumb wraps the complete trail with fine and coarse hit areas in both directions': async ({
    page,
    mount,
    watchPage,
  }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const direction of ['ltr', 'rtl']) {
      await mount('breadcrumb-geometry', { theme: 'frost-dark', textScale: 120, direction });
      await assertGeometry(page, 24, direction);
      await page.getByTestId('geometry-home').focus();
      await pressKeys(page, 'Tab');
      const ancestor = page.getByTestId('geometry-ancestor');
      await assertFocused(ancestor);
      assert.deepEqual(await computed(ancestor, 'outline-width', 'outline-offset'), ['2px', '2px']);
      await pressKeys(page, 'Tab');
      await assertFocused(page.getByTestId('geometry-word'));
      await pressKeys(page, 'Tab');
      await assertFocused(page.getByTestId('geometry-current'));
    }

    const touch = await page
      .context()
      .browser()
      .newContext({
        viewport: { width: 360, height: 780 },
        hasTouch: true,
      });
    try {
      const mobile = watchPage(await touch.newPage());
      for (const direction of ['ltr', 'rtl']) {
        const url = new URL(page.url());
        url.searchParams.set('direction', direction);
        await mobile.goto(url.href);
        assert.equal(await mobile.evaluate(() => matchMedia('(pointer: coarse)').matches), true);
        assert.equal(await mobile.evaluate(() => matchMedia('(hover: none)').matches), true);
        await assertGeometry(mobile, 48, direction);
        assert.deepEqual(
          await computed(mobile.getByTestId('geometry-ancestor'), 'text-decoration-line'),
          ['underline'],
        );
      }
    } finally {
      await touch.close();
    }
  },

  ...Object.fromEntries(
    themes.map((theme) => [
      `Breadcrumb preserves contrast and link feedback in ${theme}`,
      async ({ page, mount }) => {
        for (const surface of ['base', 'overlay']) {
          await mount('breadcrumb-geometry', { theme, surface });
          const ancestor = page.getByTestId('geometry-ancestor');
          const current = page.getByTestId('geometry-current');
          const staticPage = page.getByTestId('geometry-page');
          const stage = page.getByTestId('geometry-stage');
          const overlay = stage.locator('.unica-overlay-surface');
          const painted = surface === 'overlay' ? overlay : stage;
          const background = surface === 'overlay' ? '--bg-overlay' : '--bg-canvas';
          assert.equal(
            await stage.locator('[data-unica-underlay]').count(),
            surface === 'overlay' ? 1 : 0,
          );
          assert.deepEqual(await computed(painted, 'background-color'), [
            await colorIn(painted, `var(${background})`),
          ]);
          await page.evaluate(() => document.fonts.ready);
          await page.mouse.move(0, 0);
          assert.deepEqual(await computed(ancestor, 'text-decoration-line'), ['none']);
          assert.deepEqual(
            await computed(
              current,
              'text-decoration-line',
              'text-decoration-thickness',
              'font-weight',
            ),
            ['underline', '1px', '600'],
          );
          assert.deepEqual(await computed(ancestor, 'color'), [
            await colorIn(ancestor, 'var(--fg-secondary)'),
          ]);
          for (const label of [ancestor, current, staticPage]) {
            const contrast = await textContrast(label);
            assert.ok(
              contrast >= 4.5,
              `${theme} ${surface} ${await label.textContent()}: ${contrast}`,
            );
          }
          const home = page.getByTestId('geometry-home');
          await home.focus();
          await pressKeys(page, 'Tab');
          await assertFocused(ancestor);
          assert.deepEqual(await computed(ancestor, 'text-decoration-line'), ['underline']);
          assert.deepEqual(await computed(ancestor, 'outline-color'), [
            await colorIn(ancestor, 'var(--focus-ring-color)'),
          ]);
          const [duration] = await computed(ancestor, 'transition-duration');
          assert.equal(duration === '0s, 0s', theme.startsWith('pixel'));
        }
      },
    ]),
  ),

  'Breadcrumb follows reduced motion and forced colors': async ({ page, mount }) => {
    await mount('breadcrumb-geometry', { theme: 'frost-dark', reducedMotion: 'reduce' });
    const ancestor = page.getByTestId('geometry-ancestor');
    assert.deepEqual(await computed(ancestor, 'transition-duration'), ['0s']);
    await ancestor.hover();
    assert.deepEqual(await computed(ancestor, 'color', 'text-decoration-line'), [
      await colorIn(ancestor, 'var(--fg-primary)'),
      'underline',
    ]);
    await page.mouse.down();
    assert.deepEqual(await computed(ancestor, 'color'), [
      await colorIn(ancestor, 'var(--accent-soft-fg)'),
    ]);
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await mount('breadcrumb-geometry', { forcedColors: 'active' });
    await page.getByTestId('geometry-home').focus();
    await pressKeys(page, 'Tab');
    const staticPage = page.getByTestId('geometry-page');
    const unavailable = page.getByTestId('geometry-disabled');
    assert.deepEqual(await computed(ancestor, 'color', 'outline-color'), [
      await colorIn(ancestor, 'LinkText'),
      await colorIn(ancestor, 'Highlight'),
    ]);
    assert.deepEqual(await computed(staticPage, 'color'), [
      await colorIn(staticPage, 'CanvasText'),
    ]);
    assert.deepEqual(await computed(unavailable, 'color'), [
      await colorIn(unavailable, 'GrayText'),
    ]);
  },
};
