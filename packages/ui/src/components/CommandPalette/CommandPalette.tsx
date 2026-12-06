import { useCallback, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { cx } from '../../core/cx.js';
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
import type { CommandPaletteProps, CommandPaletteSelectDetail } from './types.js';
import './command-palette.css';

const DEFAULT_MESSAGES: CommandPaletteMessages = {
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
  const listElementRef = useRef<HTMLDivElement | null>(null);
  const registryRef = useRef<Map<string, CommandItemRecord>>(new Map());
  const [activeId, setActiveIdState] = useState<string | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const [itemsTick, setItemsTick] = useState(0);
  const [resetTick, setResetTick] = useState(0);
  const keyboardNavRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  const commitActiveId = useCallback((nextId: string | null): void => {
    activeIdRef.current = nextId;
    setActiveIdState((current) => (current === nextId ? current : nextId));
  }, []);

  const getOrderedEnabledItems = useCallback((): CommandItemRecord[] => {
    const listElement = listElementRef.current;
    if (listElement) {
      const nodes = listElement.querySelectorAll<HTMLElement>('[data-unica-command-item]');
      const ordered: CommandItemRecord[] = [];
      for (const node of nodes) {
        const record = registryRef.current.get(node.id);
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
    (preferFirst: boolean): void => {
      const enabled = getOrderedEnabledItems();
      if (enabled.length === 0) {
        commitActiveId(null);
        return;
      }
      const current = activeIdRef.current;
      if (!preferFirst && current !== null && enabled.some((item) => item.id === current)) {
        return;
      }
      commitActiveId(enabled[0]!.id);
    },
    [commitActiveId, getOrderedEnabledItems],
  );

  useIsoLayoutEffect(() => {
    reconcileActive(false);
  }, [itemsTick, reconcileActive]);

  useIsoLayoutEffect(() => {
    if (resetTick > 0) {
      reconcileActive(true);
    }
  }, [resetTick, reconcileActive]);

  const setListId = useCallback(
    (id: string): void => {
      setListIdState(id || defaultListId);
    },
    [defaultListId],
  );

  const setListElement = useCallback((element: HTMLDivElement | null): void => {
    listElementRef.current = element;
    if (element) {
      setItemsTick((tick) => tick + 1);
    }
  }, []);

  const notifyItemsChanged = useCallback((): void => {
    setItemsTick((tick) => tick + 1);
  }, []);

  const registerItem = useCallback((record: CommandItemRecord): (() => void) => {
    registryRef.current.set(record.id, record);
    setItemsTick((tick) => tick + 1);
    return () => {
      if (registryRef.current.get(record.id) === record) {
        registryRef.current.delete(record.id);
      }
      setItemsTick((tick) => tick + 1);
    };
  }, []);

  const activateItem = useCallback(
    (id: string): void => {
      const record = registryRef.current.get(id);
      if (record && !record.disabled) {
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
      if (trusted) {
        const last = lastPointerRef.current;
        const moved = last === null || last.x !== x || last.y !== y;
        if (keyboardNavRef.current && !moved) {
          return;
        }
        lastPointerRef.current = { x, y };
        keyboardNavRef.current = false;
      }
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
      commitActiveId(target.id);
      target.element?.scrollIntoView?.({ block: 'nearest' });
    },
    [commitActiveId, getOrderedEnabledItems],
  );

  const selectActive = useCallback(
    (detail: CommandPaletteSelectDetail): void => {
      const current = activeIdRef.current
        ? registryRef.current.get(activeIdRef.current)
        : undefined;
      const target = current && !current.disabled ? current : getOrderedEnabledItems()[0];
      if (target && !target.disabled) {
        target.onSelect?.(detail);
      }
    },
    [getOrderedEnabledItems],
  );

  const resetActive = useCallback((): void => {
    setResetTick((tick) => tick + 1);
  }, []);

  const contextValue = useMemo<CommandPaletteContextValue>(
    () => ({
      messages,
      inputRef,
      listId,
      setListId,
      setListElement,
      activeId,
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
      listId,
      setListId,
      setListElement,
      activeId,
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
  open,
  defaultOpen,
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
    <Modal defaultOpen={defaultOpen} onOpenChange={onOpenChange} open={open} ref={ref}>
      <ModalContent
        {...dialogProps}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : resolvedMessages.resultsLabel)}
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
