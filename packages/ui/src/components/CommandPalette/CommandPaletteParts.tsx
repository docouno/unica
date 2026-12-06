import { useCallback, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent, MouseEvent, PointerEvent, ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { getDefaultView, getOwnerDocument, isElementNode } from '../../core/dom.js';
import { defineGlyph } from '../../core/glyph.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CloseGlyph, SearchGlyph } from '../../internal/glyphs/index.js';
import { IconButton } from '../Button/index.js';
import { Icon } from '../Icon/index.js';
import { Input } from '../Input/index.js';
import { COMMAND_PALETTE_HINT_ALIGN } from './consts.js';
import { useCommandPaletteContext } from './context.js';
import type { CommandItemRecord } from './context.js';
import type {
  CommandPaletteEmptyProps,
  CommandPaletteFooterProps,
  CommandPaletteGroupProps,
  CommandPaletteHintProps,
  CommandPaletteInputProps,
  CommandPaletteItemProps,
  CommandPaletteListProps,
} from './types.js';
import './command-palette.css';

const defaultSearchGlyph = /* @__PURE__ */ defineGlyph(SearchGlyph, 'native');
const clearGlyph = /* @__PURE__ */ defineGlyph(CloseGlyph, 'native');

/** Borderless search input bar that drives keyboard navigation in a CommandPalette. */
export function CommandPaletteInput({
  icon,
  value,
  defaultValue,
  onChange,
  onKeyDown,
  onClear,
  clearLabel,
  trailing,
  placeholder,
  disabled,
  readOnly,
  autoComplete = 'off',
  spellCheck = false,
  className,
  style,
  dir,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ref,
  ...inputProps
}: CommandPaletteInputProps): ReactElement {
  const { inputRef, messages, activeId, hasList, listId, resetActive, moveActive, selectActive } =
    useCommandPaletteContext('CommandPaletteInput');
  const localRef = useRef<HTMLInputElement | null>(null);
  const mergedRef = useMemo(
    () => mergeRefs<HTMLInputElement>(localRef, inputRef, ref),
    [inputRef, ref],
  );
  const [uncontrolledHasValue, setUncontrolledHasValue] = useState<boolean>(() =>
    Boolean(defaultValue && defaultValue.length > 0),
  );
  const controlled = value !== undefined;
  const hasValue = controlled ? value.length > 0 : uncontrolledHasValue;
  const showClear = hasValue && !disabled && !readOnly;

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>): void => {
      if (!controlled) {
        setUncontrolledHasValue(event.currentTarget.value.length > 0);
      }
      resetActive();
      onChange?.(event);
    },
    [controlled, onChange, resetActive],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>): void => {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        event.nativeEvent.isComposing ||
        event.nativeEvent.keyCode === 229
      ) {
        return;
      }
      const noModifiers = !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;
      if (event.key === 'ArrowDown' && noModifiers) {
        event.preventDefault();
        moveActive('next');
      } else if (event.key === 'ArrowUp' && noModifiers) {
        event.preventDefault();
        moveActive('prev');
      } else if (event.key === 'Home' && noModifiers && event.currentTarget.value.length === 0) {
        event.preventDefault();
        moveActive('first');
      } else if (event.key === 'End' && noModifiers && event.currentTarget.value.length === 0) {
        event.preventDefault();
        moveActive('last');
      } else if (event.key === 'Enter' && !event.repeat && !event.altKey) {
        event.preventDefault();
        selectActive({ newTab: event.metaKey || event.ctrlKey });
      }
    },
    [moveActive, onKeyDown, selectActive],
  );

  const handleClear = useCallback((): void => {
    const node = localRef.current;
    if (!node || disabled || readOnly) {
      return;
    }
    const view = getDefaultView(getOwnerDocument(node));
    const descriptor = view
      ? Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, 'value')
      : undefined;
    if (view && descriptor?.set) {
      descriptor.set.call(node, '');
      node.dispatchEvent(new view.Event('input', { bubbles: true, composed: true }));
    }
    if (!controlled) {
      setUncontrolledHasValue(false);
    }
    resetActive();
    onClear?.();
    queueMicrotask(() => {
      if (localRef.current === node && !node.disabled) {
        node.focus();
      }
    });
  }, [controlled, disabled, onClear, readOnly, resetActive]);

  const resolvedClearLabel = clearLabel?.trim() || messages.clearSearch;
  const resolvedAriaLabel =
    ariaLabel ?? (ariaLabelledBy ? undefined : placeholder || messages.dialogLabel);

  return (
    <div
      className={cx('unica-command-input-bar', className)}
      dir={dir}
      onClick={(event) => {
        const target = event.target;
        const node = localRef.current;
        if (
          !event.defaultPrevented &&
          isElementNode(target) &&
          !target.closest('input, button') &&
          node &&
          !node.disabled
        ) {
          node.focus();
        }
      }}
      style={style}
    >
      <span aria-hidden="true" className="unica-command-input-icon">
        <Icon icon={icon ?? defaultSearchGlyph} size="l" usage="slot" />
      </span>
      <Input
        {...inputProps}
        aria-activedescendant={hasList ? (activeId ?? undefined) : undefined}
        aria-autocomplete="list"
        aria-controls={hasList ? listId : undefined}
        aria-expanded={hasList}
        aria-label={resolvedAriaLabel}
        aria-labelledby={ariaLabelledBy}
        autoComplete={autoComplete}
        className="unica-command-input"
        defaultValue={defaultValue}
        dir={dir}
        disabled={disabled}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        readOnly={readOnly}
        ref={mergedRef}
        role="combobox"
        size="l"
        spellCheck={spellCheck}
        type="text"
        value={value}
        variant="plain"
      />
      {showClear && (
        <IconButton
          aria-label={resolvedClearLabel}
          className="unica-command-input-clear"
          icon={clearGlyph}
          onClick={handleClear}
          onMouseDown={(event) => {
            if (event.button === 0) {
              event.preventDefault();
            }
          }}
          onPointerDown={(event) => {
            if (event.button === 0) {
              event.preventDefault();
            }
          }}
          size="s"
          tone="neutral"
          variant="ghost"
        />
      )}
      {trailing !== undefined && trailing !== null && trailing !== false && (
        <span className="unica-command-input-trailing">{trailing}</span>
      )}
    </div>
  );
}

/** Scrollable listbox container for CommandPalette groups, items, and empty states. */
export function CommandPaletteList({
  id,
  className,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ref,
  ...props
}: CommandPaletteListProps): ReactElement {
  const { defaultListId, registerList, setListElement, syncList, messages } =
    useCommandPaletteContext('CommandPaletteList');
  const resolvedId = id ?? defaultListId;

  useIsoLayoutEffect(() => registerList(resolvedId), [registerList, resolvedId]);

  useIsoLayoutEffect(() => {
    syncList();
  }, [children, syncList]);

  const mergedRef = useMemo(
    () => mergeRefs<HTMLDivElement>(setListElement, ref),
    [setListElement, ref],
  );

  return (
    <div
      {...props}
      aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : messages.resultsLabel)}
      aria-labelledby={ariaLabelledBy}
      className={cx('unica-command-list unica-scrollbar unica-scrollbar--compact', className)}
      id={resolvedId}
      ref={mergedRef}
      role="listbox"
    >
      {children}
    </div>
  );
}

/** Groups related command palette items under an optional muted section heading. */
export function CommandPaletteGroup({
  label,
  children,
  className,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: CommandPaletteGroupProps): ReactElement {
  const labelId = useId();
  const hasLabel = Boolean(label && label.length > 0);

  return (
    <div
      {...props}
      aria-labelledby={hasLabel ? labelId : ariaLabelledBy}
      className={cx('unica-command-group', className)}
      role="group"
    >
      {hasLabel && (
        <div className="unica-command-group-label" dir="auto" id={labelId} role="presentation">
          {label}
        </div>
      )}
      {children}
    </div>
  );
}

/** Selectable option row inside CommandPaletteList with keyboard and pointer coordination. */
export function CommandPaletteItem({
  value,
  icon,
  title,
  meta,
  description,
  trailing,
  children,
  disabled = false,
  onSelect,
  onClick,
  onMouseDown,
  onMouseEnter,
  onPointerMove,
  id,
  className,
  ref,
  ...props
}: CommandPaletteItemProps): ReactElement {
  const { registerItem, notifyItemsChanged, activeId, setActiveFromPointer, activateItem } =
    useCommandPaletteContext('CommandPaletteItem');
  const fallbackId = useId();
  const resolvedId = id ?? fallbackId;
  const elementRef = useRef<HTMLDivElement | null>(null);
  const recordRef = useRef<CommandItemRecord | null>(null);
  const prevDisabledRef = useRef<boolean>(disabled);

  const mergedRef = useMemo(
    () =>
      mergeRefs<HTMLDivElement>((node) => {
        elementRef.current = node;
        if (recordRef.current) {
          recordRef.current.element = node;
        }
      }, ref),
    [ref],
  );

  useIsoLayoutEffect(() => {
    const record: CommandItemRecord = {
      id: resolvedId,
      value,
      disabled,
      element: elementRef.current,
      onSelect,
    };
    recordRef.current = record;
    prevDisabledRef.current = disabled;
    const unregister = registerItem(record);
    return () => {
      if (recordRef.current === record) {
        recordRef.current = null;
      }
      unregister();
    };
  }, [registerItem, resolvedId]);

  useIsoLayoutEffect(() => {
    const record = recordRef.current;
    if (!record) {
      return;
    }
    record.value = value;
    record.disabled = disabled;
    record.element = elementRef.current;
    record.onSelect = onSelect;
    if (prevDisabledRef.current !== disabled) {
      prevDisabledRef.current = disabled;
      notifyItemsChanged();
    }
  }, [notifyItemsChanged, value, disabled, onSelect]);

  const isActive = !disabled && activeId === resolvedId;
  const hasStructured = title !== undefined || meta !== undefined || description !== undefined;

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    onMouseDown?.(event);
    if (!event.defaultPrevented) {
      event.preventDefault();
    }
  };

  const handleMouseEnter = (event: MouseEvent<HTMLDivElement>): void => {
    onMouseEnter?.(event);
    if (!disabled) {
      setActiveFromPointer(resolvedId, event.clientX, event.clientY, event.nativeEvent.isTrusted);
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    onPointerMove?.(event);
    if (!disabled && event.pointerType !== 'touch') {
      setActiveFromPointer(resolvedId, event.clientX, event.clientY, event.nativeEvent.isTrusted);
    }
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>): void => {
    onClick?.(event);
    if (event.defaultPrevented || disabled) {
      return;
    }
    activateItem(resolvedId);
    onSelect?.({ value, newTab: event.metaKey || event.ctrlKey });
  };

  return (
    <div
      {...props}
      aria-disabled={disabled ? true : undefined}
      aria-selected={isActive}
      className={cx('unica-command-item', className)}
      data-unica-command-active={dataFlag(isActive)}
      data-unica-command-disabled={dataFlag(disabled)}
      data-unica-command-item=""
      id={resolvedId}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      onPointerMove={handlePointerMove}
      ref={mergedRef}
      role="option"
    >
      {icon && (
        <span aria-hidden="true" className="unica-command-item-icon">
          <Icon icon={icon} size="m" usage="slot" />
        </span>
      )}
      <div className="unica-command-item-body">
        {hasStructured && (
          <>
            {(title !== undefined || meta !== undefined) && (
              <div className="unica-command-item-line">
                {title !== undefined && (
                  <span className="unica-command-item-title" dir="auto">
                    {title}
                  </span>
                )}
                {meta !== undefined && (
                  <span className="unica-command-item-meta" dir="auto">
                    {meta}
                  </span>
                )}
              </div>
            )}
            {description !== undefined && (
              <div className="unica-command-item-description" dir="auto">
                {description}
              </div>
            )}
          </>
        )}
        {children}
      </div>
      {trailing !== undefined && trailing !== null && trailing !== false && (
        <span className="unica-command-item-trailing">{trailing}</span>
      )}
    </div>
  );
}

/** Centered empty-state container rendered when a command search has no matching items. */
export function CommandPaletteEmpty({
  className,
  children,
  ...props
}: CommandPaletteEmptyProps): ReactElement {
  return (
    <div {...props} className={cx('unica-command-empty', className)}>
      {children}
    </div>
  );
}

/** Bottom hint bar separated from the command list by a subtle top hairline. */
export function CommandPaletteFooter({
  className,
  children,
  ...props
}: CommandPaletteFooterProps): ReactElement {
  return (
    <footer {...props} className={cx('unica-command-footer', className)}>
      {children}
    </footer>
  );
}

/** Single keyboard hint entry inside CommandPaletteFooter with optional end alignment. */
export function CommandPaletteHint({
  align = 'start',
  className,
  children,
  ...props
}: CommandPaletteHintProps): ReactElement {
  const resolvedAlign = Object.hasOwn(COMMAND_PALETTE_HINT_ALIGN, align) ? align : 'start';
  return (
    <span
      {...props}
      className={cx('unica-command-hint', className)}
      data-unica-command-hint-align={resolvedAlign === 'end' ? 'end' : undefined}
    >
      {children}
    </span>
  );
}
