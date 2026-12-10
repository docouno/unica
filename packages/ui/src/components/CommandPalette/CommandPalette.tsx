import { useCallback, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement, ReactNode, RefObject } from 'react';
import { cx } from '../../core/cx.js';
import { getLiveView } from '../../core/dom.js';
import { mergeFamilyMessages, useUnicaMessages } from '../../core/messages.js';
import type { CommandPaletteMessages } from '../../core/messages.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { Modal, ModalContent } from '../Modal/index.js';
import { COMMAND_PALETTE_WIDTH } from './consts.js';
import { CommandPaletteContext } from './context.js';
import type {
  CommandItemRecord,
  CommandPaletteContextValue,
  CommandPaletteNavigation,
} from './context.js';
import type { CommandPaletteProps, CommandPaletteSelectModifiers } from './types.js';
import './command-palette.css';

const DEFAULT_MESSAGES: CommandPaletteMessages = {
  dialogLabel: 'Command palette',
  clearSearch: 'Clear search',
  resultsLabel: 'Search results',
};

interface CommandPaletteSessionProps {
  readonly children: ReactNode;
  readonly messages: CommandPaletteMessages;
  readonly inputRef: RefObject<HTMLInputElement | null>;
}

function CommandPaletteSession({
  children,
  messages,
  inputRef,
}: CommandPaletteSessionProps): ReactElement {
  const defaultListId = useId();
  const [listId, setListIdState] = useState<string>(defaultListId);
  const [hasList, setHasList] = useState<boolean>(false);
  const listCountRef = useRef<number>(0);
  const listElementRef = useRef<HTMLDivElement | null>(null);
  const [listElement, setListElementState] = useState<HTMLDivElement | null>(null);
  const registryRef = useRef<Map<string, CommandItemRecord>>(new Map());
  const activeIdRef = useRef<string | null>(null);
  const activeListenersRef = useRef<Set<() => void>>(new Set());
  const pendingResetRef = useRef(false);
  const lastSignatureRef = useRef<string>('');
  const keyboardNavRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  const subscribeActive = useCallback((listener: () => void): (() => void) => {
    activeListenersRef.current.add(listener);
    return () => {
      activeListenersRef.current.delete(listener);
    };
  }, []);

  const getActiveId = useCallback((): string | null => activeIdRef.current, []);

  const commitActiveId = useCallback((nextId: string | null): void => {
    if (activeIdRef.current === nextId) {
      return;
    }
    activeIdRef.current = nextId;
    for (const listener of activeListenersRef.current) {
      listener();
    }
  }, []);

  const getOrderedEnabledItems = useCallback((): CommandItemRecord[] => {
    const node = listElementRef.current;
    if (node) {
      const elements = node.querySelectorAll<HTMLElement>('[data-unica-command-item]');
      const ordered: CommandItemRecord[] = [];
      for (const element of elements) {
        const record = registryRef.current.get(element.id);
        if (record && !record.disabled) {
          ordered.push(record);
        }
      }
      return ordered;
    }
    const ordered: CommandItemRecord[] = [];
    for (const record of registryRef.current.values()) {
      if (!record.disabled) {
        ordered.push(record);
      }
    }
    return ordered;
  }, []);

  const reconcileActive = useCallback(
    (forceFirst: boolean): void => {
      const enabled = getOrderedEnabledItems();
      const signature = enabled.map((item) => `${item.id}:${item.value}`).join('\0');
      const orderChanged = signature !== lastSignatureRef.current;
      lastSignatureRef.current = signature;

      if (enabled.length === 0) {
        commitActiveId(null);
        return;
      }

      if (pendingResetRef.current) {
        if (orderChanged) {
          pendingResetRef.current = false;
          commitActiveId(enabled[0]!.id);
          return;
        }
        if (forceFirst) {
          commitActiveId(enabled[0]!.id);
        }
        return;
      }

      const current = activeIdRef.current;
      if (!forceFirst && current !== null && enabled.some((item) => item.id === current)) {
        return;
      }
      commitActiveId(enabled[0]!.id);
    },
    [commitActiveId, getOrderedEnabledItems],
  );

  useIsoLayoutEffect(() => {
    reconcileActive(false);
  }, [listElement, reconcileActive]);

  useIsoLayoutEffect(() => {
    if (!listElement) {
      return;
    }
    const view = getLiveView(listElement.ownerDocument);
    if (!view || typeof view.MutationObserver !== 'function') {
      return;
    }
    const observer = new view.MutationObserver(() => {
      reconcileActive(false);
    });
    observer.observe(listElement, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  }, [listElement, reconcileActive]);

  const registerList = useCallback(
    (id: string): (() => void) => {
      const nextId = id || defaultListId;
      listCountRef.current += 1;
      setHasList(true);
      setListIdState((current) => (current === nextId ? current : nextId));
      return () => {
        listCountRef.current = Math.max(0, listCountRef.current - 1);
        if (listCountRef.current === 0) {
          setHasList(false);
          setListIdState(defaultListId);
          commitActiveId(null);
        }
      };
    },
    [commitActiveId, defaultListId],
  );

  const setListElement = useCallback(
    (element: HTMLDivElement | null): void => {
      listElementRef.current = element;
      setListElementState((current) => (current === element ? current : element));
      if (element) {
        reconcileActive(false);
      }
    },
    [reconcileActive],
  );

  const notifyItemsChanged = useCallback((): void => {
    reconcileActive(false);
  }, [reconcileActive]);

  const registerItem = useCallback(
    (record: CommandItemRecord): (() => void) => {
      registryRef.current.set(record.id, record);
      reconcileActive(false);
      return () => {
        if (registryRef.current.get(record.id) === record) {
          registryRef.current.delete(record.id);
        }
        reconcileActive(false);
      };
    },
    [reconcileActive],
  );

  const activateItem = useCallback(
    (id: string): void => {
      const record = registryRef.current.get(id);
      if (record && !record.disabled) {
        pendingResetRef.current = false;
        commitActiveId(id);
      }
    },
    [commitActiveId],
  );

  const setActiveFromPointer = useCallback(
    (id: string, x: number, y: number, trusted: boolean): void => {
      const record = registryRef.current.get(id);
      if (!record || record.disabled) {
        return;
      }
      if (trusted || x !== 0 || y !== 0) {
        const last = lastPointerRef.current;
        if (keyboardNavRef.current) {
          if (last === null) {
            lastPointerRef.current = { x, y };
            return;
          }
          if (last.x === x && last.y === y) {
            return;
          }
        }
        lastPointerRef.current = { x, y };
        keyboardNavRef.current = false;
      }
      pendingResetRef.current = false;
      commitActiveId(id);
    },
    [commitActiveId],
  );

  const moveActive = useCallback(
    (direction: CommandPaletteNavigation): void => {
      const enabled = getOrderedEnabledItems();
      if (enabled.length === 0) {
        commitActiveId(null);
        return;
      }
      const currentIndex = enabled.findIndex((item) => item.id === activeIdRef.current);
      let nextIndex: number;
      if (direction === 'first') {
        nextIndex = 0;
      } else if (direction === 'last') {
        nextIndex = enabled.length - 1;
      } else if (direction === 'next') {
        nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % enabled.length;
      } else {
        nextIndex =
          currentIndex < 0
            ? enabled.length - 1
            : (currentIndex - 1 + enabled.length) % enabled.length;
      }
      const target = enabled[nextIndex]!;
      keyboardNavRef.current = true;
      pendingResetRef.current = false;
      commitActiveId(target.id);
      target.element?.scrollIntoView?.({ block: 'nearest' });
    },
    [commitActiveId, getOrderedEnabledItems],
  );

  const selectActive = useCallback(
    (modifiers: CommandPaletteSelectModifiers, event: KeyboardEvent<HTMLInputElement>): void => {
      const current = activeIdRef.current
        ? registryRef.current.get(activeIdRef.current)
        : undefined;
      const target = current && !current.disabled ? current : getOrderedEnabledItems()[0];
      if (target && !target.disabled) {
        target.onSelect?.({ value: target.value, modifiers, event });
      }
    },
    [getOrderedEnabledItems],
  );

  const resetActive = useCallback((): void => {
    pendingResetRef.current = true;
    reconcileActive(true);
  }, [reconcileActive]);

  const contextValue = useMemo<CommandPaletteContextValue>(
    () => ({
      messages,
      inputRef,
      defaultListId,
      listId,
      hasList,
      registerList,
      setListElement,
      subscribeActive,
      getActiveId,
      registerItem,
      notifyItemsChanged,
      setActiveFromPointer,
      activateItem,
      moveActive,
      selectActive,
      resetActive,
    }),
    [
      messages,
      inputRef,
      defaultListId,
      listId,
      hasList,
      registerList,
      setListElement,
      subscribeActive,
      getActiveId,
      registerItem,
      notifyItemsChanged,
      setActiveFromPointer,
      activateItem,
      moveActive,
      selectActive,
      resetActive,
    ],
  );

  return (
    <CommandPaletteContext value={contextValue}>
      <div className="unica-command-shell">{children}</div>
    </CommandPaletteContext>
  );
}

/** Hosts a top-positioned keyboard-first command palette dialog. */
export function CommandPalette({
  children,
  open = false,
  onOpenChange,
  width = 'm',
  dismissOnBackdrop = true,
  returnFocus,
  messages,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ref,
  ...dialogProps
}: CommandPaletteProps): ReactElement {
  const providerMessages = useUnicaMessages('commandPalette');
  const resolvedMessages = useMemo(
    () => mergeFamilyMessages(DEFAULT_MESSAGES, providerMessages, messages),
    [providerMessages, messages],
  );
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resolvedWidth = Object.hasOwn(COMMAND_PALETTE_WIDTH, width) ? width : 'm';

  return (
    <Modal onOpenChange={onOpenChange} open={open} ref={ref}>
      <ModalContent
        {...dialogProps}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : resolvedMessages.dialogLabel)}
        aria-labelledby={ariaLabelledBy}
        className={cx('unica-command-palette', className)}
        dismissOnBackdrop={dismissOnBackdrop}
        initialFocus={inputRef}
        placement="top"
        returnFocus={returnFocus}
        size="s"
        width={resolvedWidth}
      >
        <CommandPaletteSession inputRef={inputRef} messages={resolvedMessages}>
          {children}
        </CommandPaletteSession>
      </ModalContent>
    </Modal>
  );
}
