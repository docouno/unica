import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

interface EditorLayout {
  readonly expanded: boolean;
  readonly measure: () => void;
  readonly reset: () => void;
}

function sizeToContent(node: HTMLTextAreaElement): void {
  const scroll = node.scrollTop;
  node.style.height = 'auto';
  node.style.height = `${node.scrollHeight}px`;
  node.scrollTop = scroll;
}

export function useTagsEditorLayout(
  editor: RefObject<HTMLTextAreaElement | null>,
  action: RefObject<HTMLButtonElement | null>,
  projection: string,
  readOnly: boolean,
  hasAction: boolean,
): EditorLayout {
  const [opened, setOpened] = useState(false);
  const refresh = useRef<(() => void) | null>(null);
  const expanded = readOnly || (projection !== '' && (opened || projection.includes('\n')));
  const measure = useCallback(() => refresh.current?.(), []);
  const reset = useCallback(() => setOpened(false), []);

  useIsoLayoutEffect(() => {
    const node = editor.current;
    const tail = node?.parentElement;
    const doc = node?.ownerDocument;
    const view = doc?.defaultView;
    if (!node || !tail || !doc || !view || typeof view.ResizeObserver !== 'function') {
      return;
    }
    const button = action.current;
    const label = button?.firstElementChild as HTMLElement | null | undefined;
    const nativeSizing = view.CSS?.supports('field-sizing', 'content');
    let signature = '';

    function setPixels(element: HTMLElement, key: string, value: number): void {
      const next = `${value}px`;
      if (element.style.getPropertyValue(key) !== next) {
        element.style.setProperty(key, next);
      }
    }
    const dimensions = (): string => {
      const css = view.getComputedStyle(node);
      const buttonCss = button ? view.getComputedStyle(button) : undefined;
      return [
        tail.clientWidth,
        node.offsetWidth,
        node.clientWidth,
        css.font,
        css.letterSpacing,
        css.wordSpacing,
        css.direction,
        css.minHeight,
        css.paddingInlineStart,
        buttonCss?.width,
        buttonCss?.font,
        label?.scrollWidth,
      ].join(':');
    };
    const update = (): void => {
      if (button && label) {
        const css = view.getComputedStyle(button);
        const inlineChrome =
          parseFloat(css.paddingLeft) +
          parseFloat(css.paddingRight) +
          parseFloat(css.borderLeftWidth) +
          parseFloat(css.borderRightWidth);
        setPixels(tail, '--_tags-natural-action', label.scrollWidth + inlineChrome);
        setPixels(
          tail,
          '--_tags-action-width',
          parseFloat(view.getComputedStyle(button).inlineSize),
        );
      }
      if (!nativeSizing) {
        sizeToContent(node);
      }
      const gutter = node.offsetWidth - node.clientWidth;
      setPixels(tail, '--_tags-native-gutter', gutter);
      if (!nativeSizing && expanded && gutter) {
        sizeToContent(node);
      }

      const css = view.getComputedStyle(node);
      const singleRow = Math.max(
        parseFloat(css.minHeight),
        parseFloat(css.lineHeight) + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom),
      );
      if (!readOnly && node.value && node.scrollHeight > singleRow + 1) {
        setOpened(true);
      } else if (!node.value) {
        setOpened(false);
      }
      signature = dimensions();
    };
    const updateIfChanged = (): void => {
      if (signature !== dimensions()) {
        update();
      }
    };

    refresh.current = update;
    update();
    const resize = new view.ResizeObserver(updateIfChanged);
    resize.observe(tail);
    resize.observe(node);
    if (button) {
      resize.observe(button);
    }
    const inherited = new view.MutationObserver(updateIfChanged);
    for (let ancestor: Element | null = node; ancestor; ancestor = ancestor.parentElement) {
      inherited.observe(ancestor, { attributes: true });
    }
    doc.fonts?.addEventListener('loadingdone', update);
    return () => {
      refresh.current = null;
      resize.disconnect();
      inherited.disconnect();
      doc.fonts?.removeEventListener('loadingdone', update);
    };
  }, [action, editor, expanded, hasAction, readOnly]);

  useIsoLayoutEffect(measure, [measure, projection]);
  return { expanded, measure, reset };
}
