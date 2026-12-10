import type { KeyboardEvent } from 'react';
import { getLiveView } from '../../core/dom.js';
import type { CommandPaletteSelectDetail, CommandPaletteSelectModifiers } from './types.js';

type Direction = 'next' | 'prev' | 'first' | 'last';
type Listener = () => void;

interface Command {
  readonly value: string;
  readonly onSelect: ((detail: CommandPaletteSelectDetail) => void) | undefined;
}

export interface CommandNavigation {
  readonly attach: (list: HTMLDivElement) => () => void;
  readonly flush: () => void;
  readonly register: (id: string, command: Command) => () => void;
  readonly subscribe: (id: string | null, listener: Listener) => () => void;
  readonly getActiveId: () => string | null;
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
  let observer: MutationObserver | undefined;
  let options: HTMLElement[] = [];
  const positions = new Map<string, number>();
  let active: string | null = null;
  let followFirst = false;
  let keyboard = false;
  let pointer: { x: number; y: number } | null = null;

  function setActive(next: string | null): void {
    if (active === next) {
      return;
    }
    const previous = active;
    active = next;
    // The input tracks every change. Only the two affected rows track this transition.
    listeners.get(null)?.forEach((notify) => notify());
    if (previous !== null) {
      listeners.get(previous)?.forEach((notify) => notify());
    }
    if (next !== null) {
      listeners.get(next)?.forEach((notify) => notify());
    }
  }

  function indexOptions(): void {
    const previous = options;
    options = [];
    positions.clear();
    if (list) {
      for (const option of list.querySelectorAll<HTMLElement>('[data-unica-command-item]')) {
        if (
          !option.hasAttribute('data-unica-command-disabled') &&
          !option.closest('[hidden], [inert], [aria-hidden="true"]')
        ) {
          positions.set(option.id, options.length);
          options.push(option);
        }
      }
    }
    if (followFirst || active === null || !positions.has(active)) {
      setActive(options[0]?.id ?? null);
    }
    if (
      followFirst &&
      options.length > 0 &&
      (options.length !== previous.length || options.some((option, i) => option !== previous[i]))
    ) {
      followFirst = false;
    }
  }

  function flush(): void {
    // React layout effects and synchronous input events can precede observer delivery.
    if (list && (!observer || observer.takeRecords().length > 0)) {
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
      const Observer = getLiveView(element.ownerDocument)?.MutationObserver;
      observer = Observer ? new Observer(indexOptions) : undefined;
      observer?.observe(element, {
        subtree: true,
        childList: true,
        attributeFilter: ['id', 'hidden', 'inert', 'aria-hidden', 'data-unica-command-disabled'],
      });
      indexOptions();
      return () => {
        observer?.disconnect();
        observer = undefined;
        list = null;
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
    getActiveId: () => active,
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
      const command = active !== null ? commands.get(active) : undefined;
      command?.onSelect?.({ value: command.value, modifiers, event });
    },
  };
}
