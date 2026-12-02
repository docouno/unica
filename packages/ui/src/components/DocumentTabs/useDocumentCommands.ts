import { useReducer, useRef } from 'react';
import type { RefObject } from 'react';
import {
  composedAncestors,
  composedContains,
  getDeepActiveElement,
  getRootNodeSafe,
  matchesSafe,
} from '../../core/dom.js';
import { isLiveFocusElement, observeFocusTransfer } from '../../core/focus-transfer.js';
import { useStateAuthority } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { nextDocument } from './documents.js';
import type { DocumentTabItem, DocumentTabsProps } from './types.js';

type Command =
  | {
      kind: 'close';
      value: string;
      removedFrom?: readonly DocumentTabItem[];
      removedCurrent?: boolean;
      accepted?: boolean;
    }
  | { kind: 'add'; initial: ReadonlySet<string>; created?: string };

interface Pending {
  readonly command: Command;
  readonly origin: HTMLElement;
  focus: 'origin' | 'nav' | 'away' | 'window-blurred';
  stopTracking?: (() => void) | undefined;
  finish?: (() => void) | undefined;
}

function activeInDocument(element: HTMLElement): Element | null {
  const doc = element.ownerDocument;
  return getDeepActiveElement(doc, getRootNodeSafe(element)) ?? getDeepActiveElement(doc);
}

function modalHoldsFocus(active: Element | null, nav: HTMLElement): boolean {
  for (const ancestor of composedAncestors(active)) {
    if (matchesSafe(ancestor, 'dialog:modal')) {
      return !composedContains(ancestor, nav);
    }
  }
  return false;
}

function trackFocus(request: Pending, nav: HTMLElement): () => void {
  const doc = nav.ownerDocument;
  const root = getRootNodeSafe(nav);
  const scopes = root === doc ? [doc] : [doc, root];
  const checkReturn = (): void => {
    if (request.finish) {
      // Native close can briefly focus the opener before the owner's modal
      // applies its explicit returnFocus in the same commit.
      queueMicrotask(request.finish);
    }
  };
  const observeFocus = (): void => {
    const active = activeInDocument(nav);
    if (active === nav) {
      // The owner targets the landmark to hand an accepted command back.
      request.focus = 'nav';
    } else if (active !== request.origin || request.focus !== 'origin') {
      // A native dialog can restore its opener even after an unrelated task.
      // Only uninterrupted focus on the initiating button carries its claim.
      request.focus = 'away';
    }
    checkReturn();
  };
  const stopBlur = observeFocusTransfer(nav, (target, transfer) => {
    if (request.focus === 'origin' && target === request.origin && transfer.destination === null) {
      queueMicrotask(() => {
        // Removing or hiding the source also blurs it. A deliberate blur of
        // a still usable command gives up its pending claim on focus.
        if (
          request.focus === 'origin' &&
          getDeepActiveElement(doc) === doc.body &&
          isLiveFocusElement(request.origin)
        ) {
          request.focus = 'away';
        }
      });
    }
    if (transfer.destination === null) {
      checkReturn();
    }
    return false;
  });
  const leaveDocument = (): void => {
    // Completing the operation still updates selection. This request no
    // longer follows focus, including a later return from its modal.
    request.focus = 'window-blurred';
    request.stopTracking?.();
    request.stopTracking = undefined;
    request.finish?.();
  };
  doc.defaultView?.addEventListener('blur', leaveDocument);
  // An internal transfer in a shadow tree can be invisible on the document
  // when both ends of the event retarget to the same host.
  for (const scope of scopes) {
    scope.addEventListener('focusin', observeFocus, true);
    scope.addEventListener('close', checkReturn, true);
  }
  return () => {
    stopBlur();
    doc.defaultView?.removeEventListener('blur', leaveDocument);
    for (const scope of scopes) {
      scope.removeEventListener('focusin', observeFocus, true);
      scope.removeEventListener('close', checkReturn, true);
    }
  };
}

export function useDocumentCommands(
  root: RefObject<HTMLElement | null>,
  documents: readonly DocumentTabItem[],
  { value, defaultValue, onValueChange, onAdd, onCloseRequest }: DocumentTabsProps,
  focusDocument: (value: string | null) => void,
): {
  current: string | null;
  select: (next: string) => void;
  add: (origin: HTMLElement) => void;
  close: (origin: HTMLElement, value: string) => void;
} {
  const [current, selection] = useStateAuthority<string | null>({
    value,
    defaultValue: defaultValue === undefined ? (documents[0]?.value ?? null) : defaultValue,
    onChange: (next) => {
      if (next !== null) {
        onValueChange?.(next);
      }
    },
  });
  const previous = useRef(documents);
  const pending = useRef<Pending | null>(null);
  const [, reconcile] = useReducer((generation: number) => generation + 1, 0);

  useIsoLayoutEffect(
    () => () => {
      pending.current?.stopTracking?.();
      pending.current = null;
    },
    [],
  );

  useIsoLayoutEffect(() => {
    const before = previous.current;
    previous.current = documents;
    const contains = (key: string): boolean => documents.some((item) => item.value === key);
    const request = pending.current;
    const command = request?.command;
    if (command?.kind === 'close' && !command.removedFrom && !contains(command.value)) {
      command.removedFrom = before;
      command.removedCurrent = value === undefined && current === command.value;
    }
    if (
      value === undefined &&
      current !== null &&
      !contains(current) &&
      before.some((item) => item.value === current)
    ) {
      selection.restore(nextDocument(current, before, documents));
    }

    if (!request || !command) {
      return;
    }
    request.finish = undefined;
    let destination: string | null;
    if (command.kind === 'close') {
      if (!command.accepted || !command.removedFrom || contains(command.value)) {
        return;
      }
      destination = nextDocument(command.value, command.removedFrom, documents);
      if (command.removedCurrent && value === undefined) {
        command.removedCurrent = false;
        // An external removal repairs the local current silently. Only its
        // accepted Close request announces a new document to the application.
        selection.restore(destination);
        if (destination !== null) {
          onValueChange?.(destination);
        }
      }
    } else {
      if (!command.created || !contains(command.created)) {
        return;
      }
      destination = command.created;
      if (current !== destination) {
        if (value === undefined && selection.read() !== destination) {
          selection.propose(destination);
        }
        return;
      }
    }

    const finish = (): void => {
      if (pending.current !== request || request.finish !== finish) {
        return;
      }
      const { origin } = request;
      const doc = origin.ownerDocument;
      const active = activeInDocument(root.current ?? origin);
      if (
        (request.focus === 'nav' && active === root.current) ||
        (request.focus === 'origin' &&
          (active === origin || (!origin.isConnected && active === doc.body)))
      ) {
        cancel(request);
        focusDocument(destination);
      } else if (
        request.focus === 'window-blurred' ||
        !root.current ||
        !modalHoldsFocus(active, root.current)
      ) {
        cancel(request);
      }
      // A blocking modal can outlive both the callback and the collection
      // update. Its presence only keeps the request waiting for an explicit
      // handoff to the nav, regardless of which workflow opened the modal.
    };
    request.finish = finish;
    if (request.focus === 'origin') {
      finish();
    } else {
      queueMicrotask(finish);
    }
  });

  function begin(command: Command, origin: HTMLElement): Pending {
    const active = activeInDocument(origin);
    pending.current?.stopTracking?.();
    const request: Pending = {
      command,
      origin,
      focus:
        active === origin ||
        (active === origin.ownerDocument.body && matchesSafe(origin, ':active'))
          ? 'origin'
          : 'away',
    };
    pending.current = request;
    if (root.current) {
      request.stopTracking = trackFocus(request, root.current);
    }
    return request;
  }

  function cancel(request: Pending): void {
    if (pending.current === request) {
      request.stopTracking?.();
      pending.current = null;
    }
  }

  function add(origin: HTMLElement): void {
    if (!onAdd) {
      return;
    }
    const command: Extract<Command, { kind: 'add' }> = {
      kind: 'add',
      initial: new Set(documents.map((item) => item.value)),
    };
    const request = begin(command, origin);
    const settle = (created: string | null): void => {
      if (pending.current !== request) {
        return;
      }
      if (created === null || command.initial.has(created)) {
        cancel(request);
      } else {
        command.created = created;
        reconcile();
      }
    };
    try {
      const result = onAdd();
      if (typeof result === 'string' || result === null) {
        settle(result);
      } else {
        void result.then(settle, () => cancel(request));
      }
    } catch (error) {
      cancel(request);
      throw error;
    }
  }

  function close(origin: HTMLElement, key: string): void {
    if (!onCloseRequest) {
      return;
    }
    const command: Extract<Command, { kind: 'close' }> = { kind: 'close', value: key };
    const request = begin(command, origin);
    const settle = (accepted: boolean): void => {
      if (pending.current !== request) {
        return;
      }
      if (accepted) {
        command.accepted = true;
        reconcile();
      } else {
        cancel(request);
      }
    };
    try {
      const result = onCloseRequest(key);
      if (typeof result === 'boolean') {
        settle(result);
      } else {
        void result.then(settle, () => cancel(request));
      }
    } catch (error) {
      cancel(request);
      throw error;
    }
  }

  function select(next: string): void {
    if (pending.current) {
      cancel(pending.current);
    }
    if (selection.read() !== next) {
      selection.propose(next);
    }
  }
  return { current, select, add, close };
}
