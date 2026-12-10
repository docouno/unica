import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import postcss from 'postcss';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  defineGlyph,
} from '../src/index.js';
import type { GlyphSvgProps } from '../src/index.js';

const TestGlyph = defineGlyph((props: GlyphSvgProps) => <svg {...props} viewBox="0 0 16 16" />);

const openPopovers = new WeakSet<Element>();
let restoreDom: (() => void) | undefined;

beforeAll(() => {
  const originalShow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover');
  const originalHide = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidePopover');
  const originalMatches = Object.getOwnPropertyDescriptor(Element.prototype, 'matches');
  const originalClientRects = Object.getOwnPropertyDescriptor(Element.prototype, 'getClientRects');
  const originalBoundingRect = Object.getOwnPropertyDescriptor(
    Element.prototype,
    'getBoundingClientRect',
  );
  const rect = {
    x: 0,
    y: 0,
    width: 120,
    height: 32,
    top: 0,
    right: 120,
    bottom: 32,
    left: 0,
    toJSON: () => ({}),
  } as DOMRect;

  const originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
  const originalClientHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'clientHeight',
  );
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return this === document.documentElement ? 1024 : 120;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this === document.documentElement ? 768 : 32;
    },
  });

  Object.defineProperty(HTMLElement.prototype, 'showPopover', {
    configurable: true,
    value(this: HTMLElement) {
      openPopovers.add(this);
      this.style.display = 'flex';
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
    configurable: true,
    value(this: HTMLElement) {
      openPopovers.delete(this);
      this.style.display = '';
    },
  });
  Object.defineProperty(Element.prototype, 'matches', {
    configurable: true,
    value(this: Element, selector: string): boolean {
      if (selector === ':popover-open') {
        return openPopovers.has(this);
      }
      if (selector === ':popover-open:not([data-unica-menu-positioned])') {
        return openPopovers.has(this) && !this.hasAttribute('data-unica-menu-positioned');
      }
      return Reflect.apply(originalMatches!.value as (this: Element, s: string) => boolean, this, [
        selector,
      ]);
    },
  });
  Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
    configurable: true,
    value(): DOMRect {
      return rect;
    },
  });
  Object.defineProperty(Element.prototype, 'getClientRects', {
    configurable: true,
    value(): DOMRectList {
      return {
        length: 1,
        0: rect,
        item: (index: number) => (index === 0 ? rect : null),
        [Symbol.iterator]: function* () {
          yield rect;
        },
      } as DOMRectList;
    },
  });

  restoreDom = () => {
    if (originalMatches) {
      Object.defineProperty(Element.prototype, 'matches', originalMatches);
    }
    if (originalBoundingRect) {
      Object.defineProperty(Element.prototype, 'getBoundingClientRect', originalBoundingRect);
    }
    if (originalClientRects) {
      Object.defineProperty(Element.prototype, 'getClientRects', originalClientRects);
    }
    if (originalShow) {
      Object.defineProperty(HTMLElement.prototype, 'showPopover', originalShow);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
    }
    if (originalHide) {
      Object.defineProperty(HTMLElement.prototype, 'hidePopover', originalHide);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
    }
    if (originalClientWidth) {
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalClientWidth);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    }
    if (originalClientHeight) {
      Object.defineProperty(HTMLElement.prototype, 'clientHeight', originalClientHeight);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
    }
  };
});

afterEach(cleanup);

afterAll(() => {
  restoreDom?.();
});

it('unifies the leading rail when mixing MenuRadioGroup and icon MenuItem rows', () => {
  const { container } = render(
    <Menu>
      <MenuTrigger>Theme</MenuTrigger>
      <MenuContent aria-label="Theme">
        <MenuRadioGroup defaultValue="light">
          <MenuRadioItem value="light">Light</MenuRadioItem>
          <MenuRadioItem value="dark">Dark</MenuRadioItem>
        </MenuRadioGroup>
        <MenuItem icon={TestGlyph}>Preferences</MenuItem>
        <MenuItem>About</MenuItem>
        <MenuSub>
          <MenuSubTrigger>More</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem>Plain child</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>,
  );

  fireEvent.click(container.querySelector('button')!);
  const rootScroll = container.querySelector('.unica-menu-level > .unica-menu-scroll')!;
  expect(rootScroll.hasAttribute('data-unica-menu-leading')).toBe(true);
  expect(rootScroll.hasAttribute('data-unica-menu-dual-leading')).toBe(false);

  const radioRow = container.querySelector('[role="menuitemradio"]')!;
  expect(radioRow.querySelector('.unica-menu-mark')?.hasAttribute('data-unica-menu-mark')).toBe(
    true,
  );
  expect(radioRow.querySelector('.unica-menu-icon')?.hasAttribute('data-unica-menu-icon')).toBe(
    false,
  );
  expect(radioRow.querySelector('.unica-menu-icon')?.hasAttribute('data-unica-menu-spacer')).toBe(
    false,
  );

  const rows = Array.from(container.querySelectorAll('[role="menuitem"]'));
  const iconRow = rows.find((row) => row.textContent?.includes('Preferences'))!;
  expect(iconRow.querySelector('.unica-menu-mark')?.hasAttribute('data-unica-menu-mark')).toBe(
    false,
  );
  expect(iconRow.querySelector('.unica-menu-icon')?.hasAttribute('data-unica-menu-icon')).toBe(
    true,
  );
  expect(iconRow.querySelector('.unica-menu-icon')?.hasAttribute('data-unica-menu-spacer')).toBe(
    false,
  );

  const plainRow = rows.find((row) => row.textContent?.includes('About'))!;
  expect(plainRow.querySelector('.unica-menu-mark')?.hasAttribute('data-unica-menu-mark')).toBe(
    false,
  );
  expect(plainRow.querySelector('.unica-menu-icon')?.hasAttribute('data-unica-menu-icon')).toBe(
    false,
  );
  expect(plainRow.querySelector('.unica-menu-icon')?.hasAttribute('data-unica-menu-spacer')).toBe(
    true,
  );

  // Nested submenu with plain rows does not inherit leading column attributes.
  const subScroll = container.querySelectorAll('.unica-menu-level > .unica-menu-scroll')[1]!;
  expect(subScroll.hasAttribute('data-unica-menu-leading')).toBe(false);
  expect(subScroll.hasAttribute('data-unica-menu-dual-leading')).toBe(false);
});

it('allocates a dual leading rail only when a visible row renders both a mark and an icon', () => {
  const { container } = render(
    <Menu>
      <MenuTrigger>View</MenuTrigger>
      <MenuContent aria-label="View">
        <MenuCheckboxItem defaultChecked icon={TestGlyph}>
          Preview
        </MenuCheckboxItem>
        <MenuItem>Reset</MenuItem>
      </MenuContent>
    </Menu>,
  );

  fireEvent.click(container.querySelector('button')!);
  const scroll = container.querySelector('.unica-menu-level > .unica-menu-scroll')!;
  expect(scroll.hasAttribute('data-unica-menu-leading')).toBe(true);
  expect(scroll.hasAttribute('data-unica-menu-dual-leading')).toBe(true);
});

it('keeps both leading rails collapsed for plain text menus and handles shortcuts without ResizeObserver', () => {
  const originalRO = Object.getOwnPropertyDescriptor(window, 'ResizeObserver');
  Reflect.deleteProperty(window, 'ResizeObserver');
  try {
    const { container } = render(
      <Menu>
        <MenuTrigger>Edit</MenuTrigger>
        <MenuContent aria-label="Edit">
          <MenuItem shortcut="⌘C">Copy</MenuItem>
          <MenuItem shortcut="⌘V">Paste</MenuItem>
        </MenuContent>
      </Menu>,
    );

    fireEvent.click(container.querySelector('button')!);
    const scroll = container.querySelector('.unica-menu-level > .unica-menu-scroll')!;
    expect(scroll.hasAttribute('data-unica-menu-leading')).toBe(false);
    expect(scroll.hasAttribute('data-unica-menu-dual-leading')).toBe(false);
  } finally {
    if (originalRO) {
      Object.defineProperty(window, 'ResizeObserver', originalRO);
    }
  }
});

it('scopes menu leading rail variables cleanly on .unica-menu-scroll so nested levels reset', () => {
  const css = readFileSync(resolve(import.meta.dirname, '../src/components/Menu/menu.css'), 'utf8');
  const root = postcss.parse(css);
  const rules = new Map<string, Map<string, string>>();
  root.walkRules((rule) => {
    const selector = rule.selector.trim();
    const map = rules.get(selector) ?? new Map<string, string>();
    rule.walkDecls((decl) => {
      map.set(decl.prop, decl.value.trim());
    });
    rules.set(selector, map);
  });
  expect(rules.get('.unica-menu-scroll')?.get('--_menu-slot-display')).toBe('none');
  expect(rules.get('.unica-menu-scroll')?.get('--_menu-plain-spacer-display')).toBe('none');
  expect(rules.get('.unica-menu-scroll')?.get('--_menu-dual-spacer-display')).toBe('none');
  expect(
    rules.get('.unica-menu-scroll[data-unica-menu-leading]')?.get('--_menu-slot-display'),
  ).toBe('flex');
  expect(
    rules.get('.unica-menu-scroll[data-unica-menu-leading]')?.get('--_menu-dual-spacer-display'),
  ).toBeUndefined();
  expect(
    rules
      .get('.unica-menu-scroll[data-unica-menu-dual-leading]')
      ?.get('--_menu-dual-spacer-display'),
  ).toBe('flex');
});

it('preserves root leading columns when an inline submenu mutates and when returning via Back', async () => {
  const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('pointer: coarse'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })),
  });

  try {
    const view = (extraChild: boolean) => (
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent aria-label="Actions">
          <MenuRadioGroup defaultValue="light">
            <MenuRadioItem value="light">Light</MenuRadioItem>
            <MenuRadioItem value="dark">Dark</MenuRadioItem>
          </MenuRadioGroup>
          <MenuItem icon={TestGlyph}>Preferences</MenuItem>
          <MenuSub>
            <MenuSubTrigger>More</MenuSubTrigger>
            <MenuSubContent>
              <MenuCheckboxItem defaultChecked>Auto-save</MenuCheckboxItem>
              {extraChild && <MenuItem>Added dynamically</MenuItem>}
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>
    );

    const { container, rerender } = render(view(false));

    // Open root menu: root scroll has leading column attribute.
    fireEvent.click(container.querySelector('button')!);
    const rootLevel = container.querySelector('.unica-menu-level')!;
    const rootScroll = rootLevel.querySelector(':scope > .unica-menu-scroll')!;
    expect(rootScroll.hasAttribute('data-unica-menu-leading')).toBe(true);

    // Drill into inline submenu (coarse pointer forces inline mode).
    const subTrigger = Array.from(container.querySelectorAll('[role="menuitem"]')).find((el) =>
      el.textContent?.includes('More'),
    )!;
    fireEvent.click(subTrigger);
    expect(rootLevel.hasAttribute('data-unica-menu-inactive')).toBe(true);
    expect(container.querySelector('[data-unica-menu-back]')).not.toBeNull();

    // Mutate the active inline submenu while root row frames are [hidden].
    rerender(view(true));
    await act(async () => {
      await Promise.resolve();
    });

    // Root scroll must keep its leading column intact (not stripped while inactive).
    expect(rootScroll.hasAttribute('data-unica-menu-leading')).toBe(true);
    expect(rootLevel.hasAttribute('data-unica-menu-inactive')).toBe(true);

    // Click Back to return to root and confirm leading column remains intact.
    const backBtn = container.querySelector<HTMLButtonElement>('[data-unica-menu-back]')!;
    fireEvent.click(backBtn);
    await act(async () => {
      await Promise.resolve();
    });
    expect(rootLevel.hasAttribute('data-unica-menu-inactive')).toBe(false);
    expect(rootScroll.hasAttribute('data-unica-menu-leading')).toBe(true);
  } finally {
    if (originalMatchMedia) {
      Object.defineProperty(window, 'matchMedia', originalMatchMedia);
    } else {
      Reflect.deleteProperty(window, 'matchMedia');
    }
  }
});
