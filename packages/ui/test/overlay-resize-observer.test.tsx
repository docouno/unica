import { cleanup, render, screen } from '@testing-library/react';
import { afterAll, afterEach, expect, it } from 'vitest';

const openNodes = new WeakSet<Element>();
const originalRO = Object.getOwnPropertyDescriptor(window, 'ResizeObserver');
const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
const originalShowPopover = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover');
const originalHidePopover = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidePopover');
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

Reflect.deleteProperty(window, 'ResizeObserver');
Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
  configurable: true,
  value(this: HTMLDialogElement) {
    this.open = true;
    openNodes.add(this);
  },
});
Object.defineProperty(HTMLDialogElement.prototype, 'close', {
  configurable: true,
  value(this: HTMLDialogElement) {
    this.open = false;
    openNodes.delete(this);
  },
});
Object.defineProperty(HTMLElement.prototype, 'showPopover', {
  configurable: true,
  value(this: HTMLElement) {
    openNodes.add(this);
  },
});
Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
  configurable: true,
  value(this: HTMLElement) {
    openNodes.delete(this);
  },
});
Object.defineProperty(Element.prototype, 'matches', {
  configurable: true,
  value(this: Element, selector: string): boolean {
    if (selector === ':modal' || selector === ':popover-open') {
      return openNodes.has(this);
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

afterEach(cleanup);

afterAll(() => {
  if (originalMatches) {
    Object.defineProperty(Element.prototype, 'matches', originalMatches);
  }
  if (originalBoundingRect) {
    Object.defineProperty(Element.prototype, 'getBoundingClientRect', originalBoundingRect);
  }
  if (originalClientRects) {
    Object.defineProperty(Element.prototype, 'getClientRects', originalClientRects);
  }
  if (originalRO) {
    Object.defineProperty(window, 'ResizeObserver', originalRO);
  }
  if (originalShowModal) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }
  if (originalClose) {
    Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  }
  if (originalShowPopover) {
    Object.defineProperty(HTMLElement.prototype, 'showPopover', originalShowPopover);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
  }
  if (originalHidePopover) {
    Object.defineProperty(HTMLElement.prototype, 'hidePopover', originalHidePopover);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
  }
});

it('opens and disposes modal and popover overlays safely when ResizeObserver is absent on defaultView', async () => {
  expect(window.ResizeObserver).toBeUndefined();

  const { registerOverlay } = await import('../src/core/overlay/runtime.js');
  const {
    Modal,
    ModalBody,
    ModalContent,
    ModalTitle,
    Popover,
    PopoverBody,
    PopoverContent,
    PopoverTrigger,
  } = await import('../src/index.js');

  const trigger = document.body.appendChild(document.createElement('button'));
  const dialog = document.body.appendChild(document.createElement('dialog'));
  const popover = document.body.appendChild(document.createElement('div'));
  const modalHandle = registerOverlay({
    kind: 'modal',
    element: dialog,
    trigger,
    onOpenChange: () => {},
  });
  const popoverHandle = registerOverlay({
    kind: 'auto',
    element: popover,
    trigger,
    onOpenChange: () => {},
  });

  try {
    expect(() => modalHandle.setOpen(true)).not.toThrow();
    expect(modalHandle.isOpen()).toBe(true);
    expect(() => modalHandle.setOpen(false)).not.toThrow();
    expect(modalHandle.isOpen()).toBe(false);

    expect(() => popoverHandle.setOpen(true)).not.toThrow();
    expect(popoverHandle.isOpen()).toBe(true);
    expect(() => popoverHandle.setOpen(false)).not.toThrow();
    expect(popoverHandle.isOpen()).toBe(false);
  } finally {
    modalHandle.dispose();
    popoverHandle.dispose();
    trigger.remove();
    dialog.remove();
    popover.remove();
  }

  const modalView = render(
    <Modal defaultOpen>
      <ModalContent>
        <ModalTitle>Confirm</ModalTitle>
        <ModalBody>Safe without ResizeObserver</ModalBody>
      </ModalContent>
    </Modal>,
  );
  expect(screen.getByText('Safe without ResizeObserver')).toBeTruthy();
  modalView.unmount();

  const popoverView = render(
    <Popover defaultOpen>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent aria-label="Details">
        <PopoverBody>Popover without ResizeObserver</PopoverBody>
      </PopoverContent>
    </Popover>,
  );
  expect(screen.getByText('Popover without ResizeObserver')).toBeTruthy();
  popoverView.unmount();
});
