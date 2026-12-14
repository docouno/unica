import { useId, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { useEditorAnchor } from '../../internal/editor/anchor.js';
import { ListboxOption } from '../Listbox/index.js';
import { Text } from '../Text/index.js';
import type { SuggestionMenuProps } from './types.js';
import './suggestion-menu.css';

function revealActive(scroll: HTMLElement): void {
  const active = scroll.querySelector<HTMLElement>('[data-unica-suggestion-menu-active]');
  if (!active) {
    return;
  }
  // Keep the surrounding page and editor at their scroll positions.
  const viewport = scroll.getBoundingClientRect();
  const row = active.getBoundingClientRect();
  const zoom = scroll.offsetHeight > 0 ? viewport.height / scroll.offsetHeight : 1;
  if (!zoom) {
    return;
  }
  const pad = Math.max(
    0,
    Math.min(
      (scroll.clientHeight - row.height / zoom) / 2,
      parseFloat(getComputedStyle(scroll).scrollPaddingTop) || 0,
    ),
  );
  const top = (row.top - viewport.top) / zoom - pad;
  const bottom = (row.bottom - viewport.bottom) / zoom + pad;
  if (top < 0) {
    scroll.scrollTop += top;
  } else if (bottom > 0) {
    scroll.scrollTop += bottom;
  }
}

function SuggestionOptions({
  id,
  label,
  emptyMessage,
  options,
  activeKey,
  optionId,
  onChoose,
}: Pick<
  SuggestionMenuProps,
  'id' | 'label' | 'emptyMessage' | 'options' | 'activeKey' | 'optionId' | 'onChoose'
>): ReactElement {
  const reserveIconSpace = options.some((option) => option.icon);
  const hintId = useId();
  return (
    <>
      <div id={id} role="listbox" aria-label={label} className="unica-suggestion-menu-options">
        {options.map(({ key, label: name, description, hint, icon, disabled }, index) => (
          <div className="unica-suggestion-menu-row" role="presentation" key={key}>
            <ListboxOption
              size="s"
              value={key}
              id={optionId(key)}
              label={name}
              description={description}
              aria-describedby={hint ? `${hintId}-${index}` : undefined}
              iconLeft={icon}
              disabled={disabled}
              reserveIconSpace={reserveIconSpace}
              active={activeKey === key}
              data-unica-suggestion-menu-active={dataFlag(activeKey === key)}
              onClick={disabled ? undefined : () => onChoose(key)}
            />
            {hint && (
              <bdi
                className="unica-suggestion-menu-hint"
                id={`${hintId}-${index}`}
                aria-hidden="true"
              >
                {hint}
              </bdi>
            )}
          </div>
        ))}
      </div>
      {options.length === 0 && (
        <Text
          as="p"
          size="body-s"
          color="secondary"
          className="unica-suggestion-menu-empty"
          aria-hidden="true"
        >
          {emptyMessage}
        </Text>
      )}
    </>
  );
}

/** Suggestions for a focused editor, with independent scrolling and optional caret anchoring. */
export function SuggestionMenu({
  open,
  anchor,
  ref,
  options,
  optionId,
  revision,
  onChoose,
  onDismiss,
  label,
  emptyMessage,
  id,
  activeKey,
  className,
  onMouseDown,
  ...props
}: SuggestionMenuProps): ReactElement {
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const panelRef = useMemo(() => mergeRefs(setPanel, ref), [ref]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const editor = anchor?.editor;
  const dismiss = useRef(onDismiss);
  useIsoLayoutEffect(() => {
    dismiss.current = onDismiss;
  });
  useEditorAnchor(panel, anchor, open, false, onDismiss);
  useIsoLayoutEffect(() => {
    if (!open || !editor || !panel) {
      return;
    }
    const doc = editor.ownerDocument;
    let closed = false;
    const close = () => {
      if (!closed) {
        closed = true;
        dismiss.current();
      }
    };
    const outside = (event: PointerEvent): void => {
      const path = event.composedPath();
      if (!path.includes(editor) && !path.includes(panel)) {
        close();
      }
    };
    editor.addEventListener('blur', close);
    doc.addEventListener('pointerdown', outside, true);
    return () => {
      editor.removeEventListener('blur', close);
      doc.removeEventListener('pointerdown', outside, true);
    };
  }, [open, editor, panel]);
  useIsoLayoutEffect(() => {
    const scroll = scrollRef.current;
    const list = scroll?.firstElementChild;
    if (!open || !scroll || !list) {
      return;
    }
    const updateEdges = (): void => {
      scroll.toggleAttribute('data-unica-suggestion-menu-more-above', scroll.scrollTop > 1);
      scroll.toggleAttribute(
        'data-unica-suggestion-menu-more-below',
        scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 1,
      );
    };
    const Observer = scroll.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) {
      return;
    }
    const observer = new Observer(() => {
      revealActive(scroll);
      updateEdges();
    });
    observer.observe(scroll);
    observer.observe(list);
    scroll.addEventListener('scroll', updateEdges);
    updateEdges();
    return () => {
      observer.disconnect();
      scroll.removeEventListener('scroll', updateEdges);
    };
  }, [open, panel]);

  const activeId = activeKey === undefined ? undefined : optionId(activeKey);
  useIsoLayoutEffect(() => {
    const scroll = scrollRef.current;
    if (!open || !scroll || !activeId) {
      return;
    }
    revealActive(scroll);
  }, [open, panel, activeId, options, revision]);
  return (
    <>
      <div
        {...props}
        ref={panelRef}
        popover={anchor ? 'manual' : undefined}
        hidden={!open || props.hidden}
        tabIndex={-1}
        data-surface="overlay"
        className={cx('unica-suggestion-menu unica-overlay-surface', className)}
        onMouseDown={(event) => {
          onMouseDown?.(event);
          if (event.button === 0) {
            event.preventDefault();
          }
        }}
      >
        <div
          ref={scrollRef}
          className="unica-suggestion-menu-scroll unica-scrollbar"
          data-unica-scrollbar="always"
          tabIndex={-1}
        >
          {open && (
            <SuggestionOptions
              {...{ id, options, label, emptyMessage, onChoose, activeKey, optionId }}
            />
          )}
        </div>
      </div>
      <span className="unica-visually-hidden" role="status">
        {open && !options.length ? emptyMessage : ''}
      </span>
    </>
  );
}
