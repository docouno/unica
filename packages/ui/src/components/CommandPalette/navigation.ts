import type { KeyboardEvent } from 'react';
import { getLiveView } from '../../core/dom.js';
import type { CommandPaletteSelectDetail, CommandPaletteSelectModifiers } from './types.js';

type Direction = 'next' | 'prev' | 'first' | 'last';
type Listener = () => void;

interface Command {
  readonly value: string;
  readonly onSelect: ((detail: CommandPaletteSelectDetail) => void) | undefined;
}

interface InputState {
  readonly listId: string | null;
  readonly activeId: string | null;
}

export interface CommandNavigation {
  readonly attach: (list: HTMLDivElement) => () => void;
  readonly flush: () => void;
  readonly register: (id: string, command: Command) => () => void;
  readonly subscribe: (id: string | null, listener: Listener) => () => void;
  readonly getInputState: () => InputState;
  readonly reset: () => void;
  readonly move: (direction: Direction) => void;
  readonly point: (id: string, x: number, y: number, trusted: boolean) => void;
  readonly activate: (id: string) => boolean;
  readonly select: (
    modifiers: CommandPaletteSelectModifiers,
    event: KeyboardEvent<HTMLInputElement>,
  ) => void;
}

// The DOM owns order and visibility; registration only associates an option with its command.
export function createCommandNavigation(): CommandNavigation {
  const commands = new Map<string, Command>();
  const listeners = new Map<string | null, Set<Listener>>();
  let list: HTMLDivElement | null = null;
  let scope: HTMLElement | null = null;
  let observer: MutationObserver | undefined;
  let options: HTMLElement[] = [];
  const positions = new Map<string, number>();
  let inputState: InputState = { listId: null, activeId: null };
  let followFirst = false;
  let keyboard = false;
  let pointer: { x: number; y: number } | null = null;

  function setActive(next: string | null, listId = inputState.listId): void {
    const previous = inputState.activeId;
    if (previous === next && listId === inputState.listId) {
      return;
    }
    inputState = { listId, activeId: next };
    // The input tracks every change. Only the two affected rows track this transition.
    listeners.get(null)?.forEach((notify) => notify());
    if (previous === next) {
      return;
    }
    if (previous !== null) {
      listeners.get(previous)?.forEach((notify) => notify());
    }
    if (next !== null) {
      listeners.get(next)?.forEach((notify) => notify());
    }
  }

  function isUnavailable(node: Element): boolean {
    const ancestor = node.closest('[hidden], [inert], [aria-hidden="true"]');
    return ancestor !== null && Boolean(scope?.contains(ancestor));
  }

  function indexOptions(): void {
    const previous = options;
    options = [];
    positions.clear();
    const availableList = list && scope?.contains(list) && !isUnavailable(list) ? list : null;
    if (availableList) {
      for (const option of availableList.querySelectorAll<HTMLElement>(
        '[data-unica-command-item]',
      )) {
        if (!option.hasAttribute('data-unica-command-disabled') && !isUnavailable(option)) {
          positions.set(option.id, options.length);
          options.push(option);
        }
      }
    }
    const active = inputState.activeId;
    const next = !followFirst && active !== null && positions.has(active) ? active : options[0]?.id;
    setActive(next ?? null, availableList?.id ?? null);
    if (
      followFirst &&
      options.length > 0 &&
      (options.length !== previous.length || options.some((option, i) => option !== previous[i]))
    ) {
      followFirst = false;
    }
  }

  function observeChanges(records: MutationRecord[]): void {
    const node = list;
    if (
      node &&
      records.some(
        (record) =>
          node.contains(record.target) ||
          record.target.contains(node) ||
          Array.from(record.removedNodes).some((removed) => removed.contains(node)),
      )
    ) {
      indexOptions();
    }
  }

  function flush(): void {
    // React layout effects and synchronous input events can precede observer delivery.
    if (observer) {
      observeChanges(observer.takeRecords());
    } else if (list) {
      indexOptions();
    }
  }

  function activate(id: string): boolean {
    flush();
    if (!positions.has(id)) {
      return false;
    }
    followFirst = false;
    setActive(id);
    return true;
  }

  return {
    attach(element) {
      list = element;
      // A modal dialog escapes inherited inertness. Inspect and observe the same boundary.
      scope = element.closest('dialog') ?? element;
      const Observer = getLiveView(element.ownerDocument)?.MutationObserver;
      observer = Observer ? new Observer(observeChanges) : undefined;
      observer?.observe(scope, {
        subtree: true,
        childList: true,
        attributeFilter: ['id', 'hidden', 'inert', 'aria-hidden', 'data-unica-command-disabled'],
      });
      indexOptions();
      return () => {
        observer?.disconnect();
        observer = undefined;
        list = null;
        scope = null;
        indexOptions();
      };
    },
    flush,
    register(id, command) {
      commands.set(id, command);
      return () => {
        if (commands.get(id) === command) {
          commands.delete(id);
        }
      };
    },
    subscribe(id, listener) {
      const bucket = listeners.get(id) ?? new Set<Listener>();
      listeners.set(id, bucket);
      bucket.add(listener);
      return () => {
        bucket.delete(listener);
        if (!bucket.size) {
          listeners.delete(id);
        }
      };
    },
    getInputState: () => inputState,
    reset() {
      followFirst = true;
      flush();
      setActive(options[0]?.id ?? null);
    },
    move(direction) {
      flush();
      if (!options.length) {
        return;
      }
      const active = inputState.activeId;
      const current = active === null ? undefined : positions.get(active);
      let index: number;
      if (direction === 'first') {
        index = 0;
      } else if (direction === 'last') {
        index = options.length - 1;
      } else if (direction === 'next') {
        index = ((current ?? -1) + 1) % options.length;
      } else {
        index = ((current ?? 0) - 1 + options.length) % options.length;
      }
      keyboard = true;
      followFirst = false;
      const option = options[index]!;
      setActive(option.id);
      option.scrollIntoView?.({ block: 'nearest' });
    },
    point(id, x, y, trusted) {
      if (trusted || x !== 0 || y !== 0) {
        const previous = pointer;
        pointer = { x, y };
        if (keyboard && (!previous || (previous.x === x && previous.y === y))) {
          return;
        }
        keyboard = false;
      }
      activate(id);
    },
    activate,
    select(modifiers, event) {
      flush();
      const active = inputState.activeId;
      const command = active !== null ? commands.get(active) : undefined;
      command?.onSelect?.({ value: command.value, modifiers, event });
    },
  };
}
