import assert from 'node:assert/strict';

async function checkVisibility(locator, openDisplay) {
  const states = await locator.evaluate((node) => {
    const display = () => window.getComputedStyle(node).display;
    node.hidden = true;
    const hidden = display();
    node.hidden = false;
    node.popover = 'manual';
    const closed = display();
    node.showPopover();
    const open = display();
    node.hidePopover();
    const dismissed = display();
    node.removeAttribute('popover');
    return { hidden, closed, open, dismissed };
  });
  assert.deepEqual(
    [states.hidden, states.closed, states.dismissed],
    ['none', 'none', 'none'],
    String(locator),
  );
  assert.notEqual(states.open, 'none', String(locator));
  if (openDisplay) {
    assert.equal(states.open, openDisplay, String(locator));
  }
}

export default {
  'Workspace roots respect native hidden, fragment reveal and popover visibility': async ({
    page,
    mount,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mount('app-shell');
    for (const part of [
      'app-shell',
      'app-shell-top-rail',
      'app-shell-left-rail',
      'app-shell-stage',
      'app-shell-header',
      'app-shell-subbar',
      'document-tabs',
    ]) {
      await checkVisibility(page.locator(`.unica-${part}`), 'flex');
    }
    const aside = page.getByTestId('inspector');
    await checkVisibility(aside, 'flex');
    await aside.evaluate((node) => {
      node.id = 'workspace-inspector';
      node.setAttribute('hidden', 'until-found');
      location.hash = node.id;
    });
    await page.waitForFunction(
      () => !document.getElementById('workspace-inspector').hasAttribute('hidden'),
    );
    assert.equal(await aside.evaluate((node) => getComputedStyle(node).display), 'flex');

    await mount('workspace-navigation');
    await checkVisibility(page.getByRole('navigation', { name: 'Workspace' }));
    await checkVisibility(page.getByRole('link', { name: 'Bookmark' }).locator('..'));
    await checkVisibility(page.getByRole('tree', { name: 'Files' }), 'grid');
    await checkVisibility(page.getByRole('treeitem', { name: 'Start' }), 'flex');
  },
};
