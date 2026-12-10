import { useCallback, useId, useMemo, useRef, useSyncExternalStore } from 'react';
import type { ChangeEvent, KeyboardEvent, MouseEvent, PointerEvent, ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { isElementNode } from '../../core/dom.js';
import { defineGlyph } from '../../core/glyph.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { SearchGlyph } from '../../internal/glyphs/index.js';
import { Icon } from '../Icon/index.js';
import { canFocusInput } from '../Input/InputFrame.js';
import { Input } from '../Input/index.js';
import { COMMAND_PALETTE_HINT_ALIGN } from './consts.js';
import { useCommandPaletteContext } from './context.js';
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

const nullSnapshot = (): null => null;
const falseSnapshot = (): false => false;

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
  const { inputRef, messages, navigation, listId } =
    useCommandPaletteContext('CommandPaletteInput');
  const subscribe = useCallback(
    (listener: () => void) => navigation.subscribe(null, listener),
    [navigation],
  );
  const activeId = useSyncExternalStore(subscribe, navigation.getActiveId, nullSnapshot);
  const localRef = useRef<HTMLInputElement | null>(null);
  const composingRef = useRef(false);
  const mergedRef = useMemo(
    () => mergeRefs<HTMLInputElement>(localRef, inputRef, ref),
    [inputRef, ref],
  );
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>): void => {
      navigation.reset();
      onChange?.(event);
    },
    [navigation, onChange],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>): void => {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        composingRef.current ||
        event.nativeEvent.isComposing ||
        event.nativeEvent.keyCode === 229
      ) {
        return;
      }
      const noModifiers = !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;
      if (event.key === 'ArrowDown' && noModifiers) {
        event.preventDefault();
        navigation.move('next');
      } else if (event.key === 'ArrowUp' && noModifiers) {
        event.preventDefault();
        navigation.move('prev');
      } else if (event.key === 'Home' && noModifiers && event.currentTarget.value.length === 0) {
        event.preventDefault();
        navigation.move('first');
      } else if (event.key === 'End' && noModifiers && event.currentTarget.value.length === 0) {
        event.preventDefault();
        navigation.move('last');
      } else if (event.key === 'Enter' && !event.repeat) {
        event.preventDefault();
        navigation.select(
          {
            meta: event.metaKey,
            ctrl: event.ctrlKey,
            shift: event.shiftKey,
            alt: event.altKey,
          },
          event,
        );
      }
    },
    [navigation, onKeyDown],
  );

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
          !target.closest('input, button, a, select, textarea, [tabindex], [contenteditable]') &&
          node &&
          canFocusInput(node)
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
        aria-activedescendant={listId ? (activeId ?? undefined) : undefined}
        aria-autocomplete="list"
        aria-controls={listId ?? undefined}
        aria-expanded={listId !== null}
        aria-label={resolvedAriaLabel}
        aria-labelledby={ariaLabelledBy}
        autoComplete={autoComplete}
        className="unica-command-input"
        clearable
        clearLabel={resolvedClearLabel}
        defaultValue={defaultValue}
        dir={dir}
        disabled={disabled}
        onChange={handleChange}
        onClear={onClear}
        onCompositionEnd={(event) => {
          composingRef.current = false;
          inputProps.onCompositionEnd?.(event);
        }}
        onCompositionStart={(event) => {
          composingRef.current = true;
          inputProps.onCompositionStart?.(event);
        }}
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
  const { defaultListId, setListId, navigation, messages } =
    useCommandPaletteContext('CommandPaletteList');
  const resolvedId = id ?? defaultListId;

  const mergedRef = useMemo(
    () =>
      mergeRefs<HTMLDivElement>((node) => {
        if (!node) {
          return;
        }
        const detach = navigation.attach(node);
        setListId(resolvedId);
        return () => {
          detach();
          setListId(null);
        };
      }, ref),
    [navigation, ref, resolvedId, setListId],
  );
  useIsoLayoutEffect(navigation.flush);

  return (
    <div
      {...props}
      aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : messages.resultsLabel)}
      aria-labelledby={ariaLabelledBy}
      className={cx('unica-command-list unica-scrollbar', className)}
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
  const trimmedLabel = label?.trim();
  const hasLabel = Boolean(trimmedLabel);

  return (
    <div
      {...props}
      aria-labelledby={ariaLabelledBy ?? (hasLabel ? labelId : undefined)}
      className={cx('unica-command-group', className)}
      role="group"
    >
      {hasLabel && (
        <div className="unica-command-group-label" dir="auto" id={labelId} role="presentation">
          {trimmedLabel}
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
  const { navigation } = useCommandPaletteContext('CommandPaletteItem');
  const fallbackId = useId();
  const resolvedId = id ?? fallbackId;
  useIsoLayoutEffect(
    () => navigation.register(resolvedId, { value, onSelect }),
    [navigation, resolvedId, value, onSelect],
  );
  const subscribe = useCallback(
    (listener: () => void) => navigation.subscribe(resolvedId, listener),
    [navigation, resolvedId],
  );
  const isActive = useSyncExternalStore(
    subscribe,
    () => navigation.getActiveId() === resolvedId,
    falseSnapshot,
  );
  const hasMeta = meta !== undefined && meta !== null && meta !== false;
  const hasTrailing = trailing !== undefined && trailing !== null && trailing !== false;

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    onMouseDown?.(event);
    if (!event.defaultPrevented) {
      event.preventDefault();
    }
  };

  const handleMouseEnter = (event: MouseEvent<HTMLDivElement>): void => {
    onMouseEnter?.(event);
    if (!disabled) {
      navigation.point(resolvedId, event.clientX, event.clientY, event.nativeEvent.isTrusted);
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    onPointerMove?.(event);
    if (!disabled && event.pointerType !== 'touch') {
      navigation.point(resolvedId, event.clientX, event.clientY, event.nativeEvent.isTrusted);
    }
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>): void => {
    onClick?.(event);
    if (event.defaultPrevented || disabled || !navigation.activate(resolvedId)) {
      return;
    }
    onSelect?.({
      value,
      modifiers: {
        meta: event.metaKey,
        ctrl: event.ctrlKey,
        shift: event.shiftKey,
        alt: event.altKey,
      },
      event,
    });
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
      ref={ref}
      role="option"
    >
      {icon && (
        <span aria-hidden="true" className="unica-command-item-icon">
          <Icon icon={icon} size="m" usage="slot" />
        </span>
      )}
      <div className="unica-command-item-body">
        {title !== undefined && (
          <div className="unica-command-item-title" dir="auto">
            {title}
          </div>
        )}
        {description !== undefined && (
          <div className="unica-command-item-description" dir="auto">
            {description}
          </div>
        )}
        {children}
      </div>
      {(hasMeta || hasTrailing) && (
        <span className="unica-command-item-aside">
          {hasMeta && (
            <span className="unica-command-item-meta" dir="auto">
              {meta}
            </span>
          )}
          {hasTrailing && <span className="unica-command-item-trailing">{trailing}</span>}
        </span>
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
