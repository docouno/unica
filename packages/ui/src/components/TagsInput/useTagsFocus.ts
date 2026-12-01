import { useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, RefObject } from 'react';
import { getDeepActiveElement, isInertElement } from '../../core/dom.js';
import { markKeyboardNavigation, subscribeFocusOrigin } from '../../core/focus-origin.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { isModifiedTagKey } from '../Tag/Tag.js';
import { sameTags } from './values.js';

interface FocusedTag {
  readonly value: string;
  readonly button: HTMLButtonElement;
}

interface TagsFocus {
  readonly shell: RefObject<HTMLDivElement | null>;
  readonly add: RefObject<HTMLButtonElement | null>;
  readonly addFocused: boolean;
  readonly focusEditor: () => void;
  readonly active: () => Element | null;
  readonly stillOwns: (origin: Element | null) => boolean;
  readonly keepRemove: (value: string, node: HTMLButtonElement | null) => void;
  readonly onRemoveFocus: (value: string, button: HTMLButtonElement) => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
  readonly onAddFocus: () => void;
  readonly onEditorKey: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  readonly onTagKey: (event: KeyboardEvent<HTMLElement>, value: string, remove: () => void) => void;
}

export function useTagsFocus(
  editor: RefObject<HTMLTextAreaElement | null>,
  tags: readonly string[],
  disabled: boolean,
  readOnly: boolean,
  loading: boolean,
  canAdd: boolean,
  pointerRemoval: (tag: string) => boolean,
): TagsFocus {
  const shell = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const [addFocused, setAddFocused] = useState(false);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const focused = useRef<FocusedTag | null>(null);
  const previous = useRef(tags);
  const active = (): Element | null => {
    const node = editor.current;
    return node ? getDeepActiveElement(node.ownerDocument) : null;
  };
  const stillOwns = (origin: Element | null): boolean => {
    const node = editor.current;
    if (!node || isInertElement(node)) {
      return false;
    }
    const current = active();
    return current === origin || current === node.ownerDocument.body || current === null;
  };
  const focusEditor = (): void => editor.current?.focus({ preventScroll: true });
  const focusTag = (value: string): void => buttons.current.get(value)?.focus();

  useIsoLayoutEffect(() => {
    const node = shell.current;
    if (node) {
      return subscribeFocusOrigin(node, (origin) => {
        if (origin) {
          node.setAttribute('data-unica-tags-input-focus-origin', origin);
        } else {
          node.removeAttribute('data-unica-tags-input-focus-origin');
        }
      });
    }
  }, []);

  useIsoLayoutEffect(() => {
    const before = previous.current;
    previous.current = tags;
    const entry = focused.current;
    if (entry && !stillOwns(entry.button)) {
      focused.current = null;
    } else if (entry && disabled) {
      focused.current = null;
    } else if (entry && readOnly) {
      focused.current = null;
      focusEditor();
    } else if (entry && !sameTags(before, tags)) {
      if (tags.includes(entry.value)) {
        if (active() !== entry.button) {
          focusTag(entry.value);
        }
      } else {
        const index = before.indexOf(entry.value);
        const next =
          before.slice(index + 1).find((tag) => tags.includes(tag)) ??
          before.slice(0, index).findLast((tag) => tags.includes(tag));
        focused.current = null;
        if (pointerRemoval(entry.value) || next === undefined) {
          focusEditor();
        } else {
          focusTag(next);
        }
      }
    }

    if (addFocused && (disabled || readOnly || (!loading && !canAdd))) {
      if (!disabled && stillOwns(add.current)) {
        focusEditor();
      }
      setAddFocused(false);
    }
  });

  const onBlur = (event: FocusEvent<HTMLElement>): void => {
    const entry = focused.current;
    if (entry?.button === event.target) {
      if (event.relatedTarget) {
        focused.current = null;
      } else {
        // DOM reordering can temporarily blur a retained button during a commit.
        queueMicrotask(() => {
          if (focused.current === entry && active() !== entry.button) {
            focused.current = null;
          }
        });
      }
    }
    if (event.target === add.current) {
      setAddFocused(false);
    }
  };

  const isBackward = (key: string, node: HTMLElement): boolean => {
    const rtl = node.ownerDocument.defaultView?.getComputedStyle(node).direction === 'rtl';
    return key === (rtl ? 'ArrowRight' : 'ArrowLeft');
  };
  const onEditorKey = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    const node = event.currentTarget;
    const last = tags.at(-1);
    if (
      last === undefined ||
      loading ||
      disabled ||
      readOnly ||
      isInertElement(node) ||
      isModifiedTagKey(event) ||
      node.selectionStart !== 0 ||
      node.selectionEnd !== 0
    ) {
      return;
    }
    if ((event.key === 'Backspace' && node.value === '') || isBackward(event.key, node)) {
      event.preventDefault();
      if (!event.repeat) {
        markKeyboardNavigation(node);
        focusTag(last);
      }
    }
  };
  const onTagKey: TagsFocus['onTagKey'] = (event, value, remove) => {
    if (event.target !== buttons.current.get(value) || event.defaultPrevented) {
      return;
    }
    if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) {
      // Sequential focus navigation starts from the editor in both directions.
      focusEditor();
      return;
    }
    if (isModifiedTagKey(event)) {
      return;
    }
    const { key } = event;
    if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      focusEditor();
    } else if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault();
      if (!event.repeat) {
        remove();
      }
    } else if (key === 'Home' || key === 'End' || key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      const index = tags.indexOf(value);
      const next =
        key === 'Home'
          ? 0
          : key === 'End'
            ? tags.length - 1
            : index + (isBackward(key, event.currentTarget) ? -1 : 1);
      if (next >= tags.length) {
        focusEditor();
      } else {
        focusTag(tags[Math.max(next, 0)] ?? value);
      }
    }
  };

  return {
    shell,
    add,
    addFocused,
    focusEditor,
    active,
    stillOwns,
    onBlur,
    onAddFocus: () => setAddFocused(true),
    keepRemove(value, node) {
      if (node) {
        buttons.current.set(value, node);
      } else {
        buttons.current.delete(value);
      }
    },
    onRemoveFocus(value, button) {
      focused.current = { value, button };
    },
    onEditorKey,
    onTagKey,
  };
}
