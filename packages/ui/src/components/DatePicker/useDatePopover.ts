import { useCallback, useInsertionEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { composedContains, getDeepActiveElement } from '../../core/dom.js';
import { markKeyboardNavigation, retainFocusOrigin } from '../../core/focus-origin.js';
import { focusElement } from '../../core/overlay/dom.js';
import { anchorIntersectsViewport, positionOverlay } from '../../core/overlay/positioning.js';
import { registerOverlay } from '../../core/overlay/runtime.js';
import { useControllableState } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { calendarActiveControl } from '../Calendar/calendar-focus.js';
import { isVisibleTrigger, trackTabExit } from '../Popover/interaction.js';

interface DatePopoverOptions {
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly field: RefObject<HTMLSpanElement | null>;
  readonly panel: RefObject<HTMLDivElement | null>;
  readonly open: boolean | undefined;
  readonly defaultOpen: boolean | undefined;
  readonly disabled: boolean;
  readonly onOpenChange: ((open: boolean) => void) | undefined;
}

interface DatePopover {
  readonly rendered: boolean;
  readonly open: boolean;
  readonly beginPointerPress: () => void;
  readonly toggle: (keyboard: boolean) => void;
  readonly openFromKeyboard: () => void;
  readonly close: () => void;
}

interface OpenPanel {
  readonly node: HTMLDivElement;
  readonly trigger: HTMLButtonElement;
  readonly stop: () => void;
  readonly close: (returnFocus?: boolean) => void;
}

export function useDatePopover({
  trigger,
  field,
  panel,
  open,
  defaultOpen,
  disabled,
  onOpenChange,
}: DatePopoverOptions): DatePopover {
  const [requested, propose] = useControllableState({
    value: open,
    defaultValue: defaultOpen ?? false,
    onChange: onOpenChange,
  });
  const [opened, setOpened] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const opening = useRef<OpenPanel | null>(null);
  const blockedRef = useRef(false);
  const block = useCallback((value: boolean): void => {
    blockedRef.current = value;
    setBlocked(value);
  }, []);
  const suppressClick = useRef(false);
  const keyboardIntent = useRef<{ from: Element | null } | null>(null);
  const deliver = useRef(propose);
  useInsertionEffect(() => {
    deliver.current = propose;
  });
  useIsoLayoutEffect(() => () => opening.current?.stop(), []);

  useIsoLayoutEffect(() => {
    const node = panel.current;
    const invoker = trigger.current;
    const anchor = field.current;
    const existing = opening.current;
    if (!requested) {
      block(false);
      existing?.close();
      return;
    }
    if (blockedRef.current) {
      return;
    }
    const reject = (): void => {
      block(true);
      existing?.close(false);
      deliver.current(false);
    };
    if (
      !node ||
      !invoker ||
      !anchor ||
      disabled ||
      !isVisibleTrigger(invoker) ||
      !anchorIntersectsViewport(anchor) ||
      (existing && (existing.trigger !== invoker || existing.node !== node))
    ) {
      reject();
      return;
    }
    if (existing) {
      return;
    }

    const { ownerDocument: doc } = node;
    const keyboard = keyboardIntent.current?.from === getDeepActiveElement(doc);
    keyboardIntent.current = null;
    const releaseOrigin = retainFocusOrigin(doc);
    if (keyboard) {
      markKeyboardNavigation(node);
    }
    let active = true;
    const cleanups: (() => void)[] = [];
    const stop = (): void => {
      if (!active) {
        return;
      }
      active = false;
      opening.current = null;
      for (const cleanup of cleanups) {
        cleanup();
      }
      releaseOrigin();
      node.removeAttribute('data-unica-date-picker-positioned');
      overlay.dispose();
    };
    const close = (returnFocus?: boolean): void => {
      overlay.setOpen(false, { returnFocus });
      stop();
      setOpened(false);
    };
    const dismiss = (): void => {
      block(true);
      close(false);
      deliver.current(false);
    };
    const overlay = registerOverlay({
      kind: 'auto',
      activation: 'component',
      element: node,
      trigger: invoker,
      onDismissStart(reason, target) {
        if (reason === 'native' && composedContains(invoker, target)) {
          suppressClick.current = true;
        }
        block(true);
      },
      onOpenChange(isOpen) {
        if (active && !isOpen) {
          block(true);
          stop();
          setOpened(false);
          deliver.current(false);
        }
      },
    });
    opening.current = { node, trigger: invoker, stop, close };
    // Avoid the browser choosing a header button or a text field by default.
    node.setAttribute('autofocus', '');
    overlay.setOpen(true);
    node.removeAttribute('autofocus');
    if (!node.matches(':popover-open')) {
      stop();
      reject();
      return;
    }
    setOpened(true);
    cleanups.push(trackTabExit(node, (target) => composedContains(node, target), dismiss));
    if (keyboard) {
      focusElement(calendarActiveControl(node) ?? node, doc);
    } else if (getDeepActiveElement(doc) !== node) {
      focusElement(node, doc);
    }
    if (!active) {
      return;
    }

    const reveal = (): void => {
      const target = getDeepActiveElement(doc);
      if (!target || target === node || !composedContains(node, target)) {
        return;
      }
      const panelBox = node.getBoundingClientRect();
      const targetBox = target.getBoundingClientRect();
      const top = panelBox.top + node.clientTop + 4;
      const bottom = top + node.clientHeight - 8;
      if (targetBox.top < top) {
        node.scrollTop += targetBox.top - top;
      } else if (targetBox.bottom > bottom) {
        node.scrollTop += targetBox.bottom - bottom;
      }
    };
    node.addEventListener('focusin', reveal);
    cleanups.push(
      () => node.removeEventListener('focusin', reveal),
      positionOverlay({
        anchor: invoker,
        reference: {
          contextElement: anchor,
          getBoundingClientRect: () => anchor.getBoundingClientRect(),
        },
        floating: node,
        side: 'bottom',
        align: 'start',
        gap: 8,
        padding: 8,
        popover: {
          preserveSide: true,
          measureBlockSize: (panel) =>
            panel.getBoundingClientRect().height +
            Math.max(0, panel.scrollHeight - panel.clientHeight),
          isAnchorAvailable: isVisibleTrigger,
          onUnavailable: dismiss,
          onPositioned: () => {
            node.setAttribute('data-unica-date-picker-positioned', '');
            reveal();
          },
        },
      }),
    );
  }, [requested, disabled, trigger, field, panel, blocked, block]);

  const requestOpen = (keyboard: boolean): void => {
    if (disabled || opening.current) {
      return;
    }
    const node = trigger.current;
    keyboardIntent.current =
      keyboard && node ? { from: getDeepActiveElement(node.ownerDocument) } : null;
    if (blockedRef.current) {
      block(false);
    }
    propose(true);
  };

  return {
    rendered: (requested || opened) && !disabled && !blocked,
    open: opened && !disabled,
    beginPointerPress() {
      suppressClick.current = false;
    },
    toggle(keyboard) {
      if (!keyboard && suppressClick.current) {
        suppressClick.current = false;
        return;
      }
      if (opening.current) {
        propose(false);
      } else {
        requestOpen(keyboard);
      }
    },
    openFromKeyboard: () => requestOpen(true),
    close() {
      if (requested && !blockedRef.current) {
        propose(false);
      }
    },
  };
}
