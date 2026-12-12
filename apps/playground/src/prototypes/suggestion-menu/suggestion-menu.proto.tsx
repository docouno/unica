import { ListboxOption, Text } from '@docouno/unica';
import type { ListboxOptionProps } from '@docouno/unica';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef, ReactElement } from 'react';
import { useEditorPopover } from '../editor-anchor/editor-anchor.js';
import './suggestion-menu.css';

export interface Suggestion {
  readonly key: string;
  readonly label: string;
  readonly description?: string;
  readonly hint?: string;
  readonly icon?: ListboxOptionProps['iconLeft'];
  readonly disabled?: boolean;
}

interface SuggestionOptionsProps {
  readonly id: string;
  readonly label: string;
  readonly emptyMessage: string;
  readonly options: readonly Suggestion[];
  readonly activeKey?: string | undefined;
  readonly optionId: (key: string) => string;
  readonly onChoose?: ((key: string) => void) | undefined;
}

function SuggestionOptions({
  id,
  label,
  emptyMessage,
  options,
  activeKey,
  optionId,
  onChoose,
}: SuggestionOptionsProps): ReactElement {
  const reserveIconSpace = options.some((option) => option.icon);
  const hintId = useId();
  return (
    <>
      <div id={id} role="listbox" aria-label={label} className="suggestion-menu-preview-options">
        {options.map(({ key, label: name, description, hint, icon, disabled }, index) => (
          <div className="suggestion-menu-preview-row" role="presentation" key={key}>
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
              data-suggestion-active={activeKey === key || undefined}
              onClick={onChoose ? () => onChoose(key) : undefined}
            />
            {hint && (
              <bdi
                className="suggestion-menu-preview-hint"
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
          className="suggestion-menu-preview-empty"
          aria-hidden="true"
        >
          {emptyMessage}
        </Text>
      )}
    </>
  );
}

interface SuggestionMenuProps extends SuggestionOptionsProps {
  readonly open: boolean;
  readonly editor: HTMLElement | null;
  readonly getAnchor: () => DOMRectReadOnly | null;
  readonly onDismiss: () => void;
}

export function SuggestionMenu({
  open,
  editor,
  getAnchor,
  onDismiss,
  ...props
}: SuggestionMenuProps): ReactElement {
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dismiss = useRef(onDismiss);
  useLayoutEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);

  useEditorPopover({
    floating: panel,
    anchor: editor,
    getAnchor,
    open,
    placement: 'below',
    align: 'start',
    onUnavailable: onDismiss,
  });

  useLayoutEffect(() => {
    if (!open || !editor || !panel) {
      return;
    }
    const ownerDocument = editor.ownerDocument;
    const outside = (event: PointerEvent): void => {
      const path = event.composedPath();
      if (!path.includes(editor) && !path.includes(panel)) {
        dismiss.current();
      }
    };

    ownerDocument.addEventListener('pointerdown', outside, true);
    return () => ownerDocument.removeEventListener('pointerdown', outside, true);
  }, [open, editor, panel]);

  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    const list = scroll?.firstElementChild;
    if (!open || !scroll || !list) {
      return;
    }
    const updateEdges = (): void => {
      scroll.toggleAttribute('data-more-above', scroll.scrollTop > 1);
      scroll.toggleAttribute(
        'data-more-below',
        scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 1,
      );
    };
    const observer = new ResizeObserver(updateEdges);
    observer.observe(scroll);
    observer.observe(list);
    scroll.addEventListener('scroll', updateEdges);
    updateEdges();
    return () => {
      observer.disconnect();
      scroll.removeEventListener('scroll', updateEdges);
    };
  }, [open, panel]);

  const activeId = props.activeKey ? props.optionId(props.activeKey) : undefined;
  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    if (!open || !scroll || !activeId) {
      return;
    }
    const active = scroll.ownerDocument.getElementById(activeId);
    if (!active || !scroll.contains(active)) {
      return;
    }

    active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [open, panel, activeId, props.options]);

  return (
    <>
      <div
        ref={setPanel}
        popover="manual"
        tabIndex={-1}
        data-surface="overlay"
        className="suggestion-menu-preview unica-overlay-surface"
        onMouseDown={(event) => {
          // Keep the editor focused through row clicks and native scrollbar drags.
          if (event.button === 0) {
            event.preventDefault();
          }
        }}
      >
        <div
          ref={scrollRef}
          className="suggestion-menu-preview-scroll unica-scrollbar"
          data-unica-scrollbar="always"
          tabIndex={-1}
        >
          {open && <SuggestionOptions {...props} />}
        </div>
      </div>
      <span className="unica-visually-hidden" role="status">
        {open && !props.options.length ? props.emptyMessage : ''}
      </span>
    </>
  );
}

export function SuggestionMenuPreview({
  label,
  emptyMessage,
  options,
  activeKey,
  ...props
}: Omit<SuggestionOptionsProps, 'id' | 'optionId' | 'onChoose'> &
  ComponentPropsWithoutRef<'div'>): ReactElement {
  const id = useId();
  return (
    <div
      {...props}
      inert
      data-surface="overlay"
      className="suggestion-menu-preview unica-overlay-surface"
    >
      <SuggestionOptions
        id={id}
        label={label}
        emptyMessage={emptyMessage}
        options={options}
        activeKey={activeKey}
        optionId={(key) => `${id}-${encodeURIComponent(key)}`}
      />
    </div>
  );
}
