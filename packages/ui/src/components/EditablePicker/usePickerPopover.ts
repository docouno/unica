import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { getRootNodeSafe, getShadowHostSafe } from '../../core/dom.js';
import { anchorIntersectsViewport, positionOverlay } from '../../core/overlay/positioning.js';
import { registerOverlay } from '../../core/overlay/runtime.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { isVisibleTrigger } from '../Popover/interaction.js';
import { clippingTableContainer } from '../Table/viewport.js';

interface PickerPopoverOptions {
  readonly root: RefObject<HTMLDivElement | null>;
  readonly editor: RefObject<HTMLInputElement | null>;
  readonly anchor: RefObject<HTMLSpanElement | null>;
  readonly panel: RefObject<HTMLDivElement | null>;
  readonly rail: RefObject<HTMLDivElement | null>;
  readonly available: boolean;
  readonly onPositioned: () => void;
}

interface PickerPopover {
  readonly opened: boolean;
  readonly show: () => void;
  readonly close: () => void;
}

function watchPickerExit(
  field: HTMLElement,
  input: HTMLInputElement,
  floating: HTMLElement,
  close: () => void,
): () => void {
  const { ownerDocument: document } = floating;
  const view = document.defaultView;
  const inputRoot = getRootNodeSafe(input);
  const targets = new Set([document, inputRoot]);
  const hosts = new Set<EventTarget>();
  for (
    let host = getShadowHostSafe(inputRoot);
    host;
    host = getShadowHostSafe(getRootNodeSafe(host))
  ) {
    hosts.add(host);
  }
  const deferred = new Map<Event, number>();

  function checkExit(event: Event, inside: readonly EventTarget[]): void {
    const pending = deferred.get(event);
    if (pending !== undefined) {
      view?.clearTimeout(pending);
      deferred.delete(event);
    }
    const path = event.composedPath();
    if (inside.some((element) => path.includes(element))) {
      return;
    }
    const target = path[0];
    if (event.currentTarget === document && target && hosts.has(target) && view) {
      // An outer capture listener cannot distinguish a closed subtree from
      // its host. Let the editor's root classify the event when it reaches
      // that root. A genuine hit on a host or its outer padding never will.
      // A task, unlike a microtask, runs after native dispatch.
      deferred.set(
        event,
        view.setTimeout(() => {
          deferred.delete(event);
          close();
        }, 0),
      );
    } else {
      close();
    }
  }

  const onPointerDown = (event: Event): void => checkExit(event, [field]);
  const onFocus = (event: Event): void => checkExit(event, [input, floating]);
  for (const target of targets) {
    target.addEventListener('pointerdown', onPointerDown, true);
    target.addEventListener('focusin', onFocus, true);
  }
  return () => {
    for (const target of targets) {
      target.removeEventListener('pointerdown', onPointerDown, true);
      target.removeEventListener('focusin', onFocus, true);
    }
    for (const timer of deferred.values()) {
      view?.clearTimeout(timer);
    }
    deferred.clear();
  };
}

export function usePickerPopover({
  root,
  editor,
  anchor,
  panel,
  rail,
  available,
  onPositioned,
}: PickerPopoverOptions): PickerPopover {
  const [requested, setRequested] = useState(false);
  const [opened, setOpened] = useState(false);
  const dispose = useRef<(() => void) | null>(null);

  const close = useCallback((): void => {
    dispose.current?.();
    setRequested(false);
    setOpened(false);
  }, []);
  const show = useCallback((): void => setRequested(true), []);

  useIsoLayoutEffect(() => {
    const field = root.current;
    const input = editor.current;
    const reference = anchor.current;
    const floating = panel.current;
    if (!requested) {
      return;
    }
    if (!available || !field || !input || !reference || !floating) {
      close();
      return;
    }
    const isAnchorAvailable = (): boolean =>
      isVisibleTrigger(input) && !input.readOnly && !clippingTableContainer(reference);
    if (!isAnchorAvailable() || !anchorIntersectsViewport(reference)) {
      close();
      return;
    }
    const { ownerDocument: document } = floating;
    const handle = registerOverlay({
      kind: 'manual',
      element: floating,
      trigger: input,
      returnFocus: false,
      onOpenChange(open) {
        if (!open) {
          close();
        }
      },
    });

    let active = true;
    const cleanups: (() => void)[] = [];
    const stop = (): void => {
      if (!active) {
        return;
      }
      active = false;
      dispose.current = null;
      for (const cleanup of cleanups) {
        cleanup();
      }
      handle.setOpen(false, { returnFocus: false });
      handle.dispose();
      floating.removeAttribute('data-unica-editable-picker-positioned');
    };
    dispose.current = stop;

    handle.setOpen(true);
    if (!handle.isOpen()) {
      close();
      return;
    }
    setOpened(true);
    cleanups.push(watchPickerExit(field, input, floating, close));
    cleanups.push(
      positionOverlay({
        anchor: reference,
        floating,
        side: 'bottom',
        align: 'start',
        gap: 8,
        padding: 16,
        popover: {
          measureBlockSize(panelElement) {
            const height = panelElement.getBoundingClientRect().height;
            const scrolling = rail.current;
            if (!scrolling) {
              return height;
            }
            const rem = Number.parseFloat(
              document.defaultView?.getComputedStyle(document.documentElement).fontSize ?? '16',
            );
            return (
              height +
              Math.max(0, Math.min(scrolling.scrollHeight, 22 * rem) - scrolling.clientHeight)
            );
          },
          preserveSide: true,
          isAnchorAvailable,
          onUnavailable: close,
          onPositioned() {
            floating.setAttribute('data-unica-editable-picker-positioned', '');
            onPositioned();
          },
        },
      }),
    );
    return stop;
  }, [anchor, available, close, editor, onPositioned, panel, rail, requested, root]);

  return { opened: requested && opened && available, show, close };
}
