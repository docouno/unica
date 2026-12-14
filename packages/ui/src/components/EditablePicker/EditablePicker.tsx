import { useCallback, useId, useInsertionEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement, ReactNode, Ref, RefObject } from 'react';
import { findNavigable } from '../../core/collections/navigation.js';
import { useActiveDescendant } from '../../core/collections/useActiveDescendant.js';
import type { DescendantItem } from '../../core/collections/useActiveDescendant.js';
import { cx } from '../../core/cx.js';
import { getRootActiveElement, getRootNodeSafe } from '../../core/dom.js';
import { markKeyboardNavigation } from '../../core/focus-origin.js';
import { FormInput } from '../../core/forms/carriers.js';
import {
  fieldControlId,
  fieldDescription,
  idRefs,
  useFormField,
} from '../../core/forms/field-context.js';
import { mergeFamilyMessages, useUnicaMessages } from '../../core/messages.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CaretGlyph, CloseGlyph, LockGlyph, SearchGlyph } from '../../internal/glyphs/index.js';
import { canFocusInput, InputFrame } from '../Input/InputFrame.js';
import { Spinner } from '../Progress/index.js';
import type { EditablePickerOption, EditablePickerSource } from './collection.js';
import { filterPickerEntries, isPickerGroup, minimumLength, pickerEntries } from './collection.js';
import { completionMessages, selectionMessages } from './messages.js';
import { PickerAction, PickerNotice, pickerNotice } from './PickerFeedback.js';
import { keepEditorFocus, PickerRows } from './PickerRows.js';
import type { EditablePickerFieldProps, EditablePickerSearchProps } from './types.js';
import { usePickerEditor } from './usePickerEditor.js';
import { usePickerPopover } from './usePickerPopover.js';
import './editable-picker.css';

interface EditablePickerProps<TOption extends EditablePickerOption>
  extends Omit<EditablePickerFieldProps, 'ref'>, EditablePickerSearchProps<TOption> {
  readonly mode: 'selection' | 'completion';
  readonly text: string;
  readonly resetText: string;
  readonly query: string;
  readonly options: EditablePickerSource<TOption>;
  readonly selected?: string | null | undefined;
  readonly browsable?: boolean | undefined;
  readonly pendingSelection?: boolean | undefined;
  readonly carrier?: ReactNode;
  readonly resetWitness?: RefObject<HTMLSelectElement | null> | undefined;
  readonly editorRef?: Ref<HTMLInputElement> | undefined;
  readonly onEdit: (text: string, input: HTMLInputElement) => void;
  readonly onAccept: (option: TOption, input: HTMLInputElement) => void;
  readonly onClear: (input: HTMLInputElement) => void;
  readonly onRestore?: (() => void) | undefined;
  readonly onReset: () => void;
}

type UserData = Pick<EditablePickerFieldProps, `data-${string}`>;

interface PickerCursor {
  readonly key: string;
  readonly query: string;
  readonly origin: 'keyboard' | 'pointer';
}

function takeRootData(props: EditablePickerFieldProps): UserData {
  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('data-')) {
      if (!key.startsWith('data-unica-editable-picker-')) {
        data[key] = value;
      }
      Reflect.deleteProperty(props, key);
    }
  }
  return data as UserData;
}

function editable(input: HTMLInputElement | null): input is HTMLInputElement {
  return !!input && !input.readOnly && canFocusInput(input);
}

function activeEditor(input: HTMLInputElement): boolean {
  return getRootActiveElement(getRootNodeSafe(input), input.ownerDocument) === input;
}

function revealRow(rail: HTMLElement, list: HTMLElement, id: string): void {
  const escaped = list.ownerDocument.defaultView?.CSS.escape(id);
  const row = escaped && list.querySelector<HTMLElement>(`[id="${escaped}"]`);
  if (!row) {
    return;
  }
  const rowBox = row.getBoundingClientRect();
  const railBox = rail.getBoundingClientRect();
  const top = railBox.top + rail.clientTop;
  const bottom = top + rail.clientHeight;
  if (rowBox.top < top) {
    rail.scrollTop += rowBox.top - top;
  } else if (rowBox.bottom > bottom) {
    rail.scrollTop += rowBox.bottom - bottom;
  }
}

export function EditablePicker<TOption extends EditablePickerOption>({
  mode,
  options,
  text,
  resetText,
  query,
  selected = null,
  browsable = mode === 'selection',
  pendingSelection = false,
  carrier,
  resetWitness,
  editorRef,
  onEdit,
  onAccept,
  onClear,
  onRestore,
  onReset,
  id,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  required: requiredProp,
  className,
  style,
  dir,
  hidden,
  inert,
  name,
  form,
  variant = 'default',
  width = 'full',
  iconLeft,
  clearable = true,
  placeholder = mode === 'selection' ? 'Search options' : 'Enter text',
  filter,
  minimumQueryLength = 0,
  loading = false,
  searchError,
  onRetry,
  messages,
  onKeyDown,
  onInputCapture,
  onInput,
  onBlur,
  onCompositionStart,
  onCompositionEnd,
  'aria-describedby': describedBy,
  ...native
}: EditablePickerProps<TOption>): ReactElement {
  const baseId = useId();
  const listId = `${baseId}-options`;
  const draftHintId = `${baseId}-draft`;
  const scope = useFormField();
  const field = scope?.target === 'control' ? scope : null;
  const inputId = fieldControlId(field, id) ?? baseId;
  const size = sizeProp ?? field?.size ?? 'm';
  const status = statusProp ?? field?.status ?? 'neutral';
  const disabled = disabledProp ?? field?.disabled;
  const readOnly = readOnlyProp ?? field?.readOnly;
  const required = requiredProp ?? field?.required;
  const providerMessages = useUnicaMessages('editablePicker');
  const defaultCopy = mode === 'selection' ? selectionMessages : completionMessages;
  const copy = useMemo(
    () => mergeFamilyMessages(defaultCopy, providerMessages, messages),
    [defaultCopy, providerMessages, messages],
  );
  const rootData = takeRootData(native);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<PickerCursor | null>(null);
  const revealActiveRow = useCallback((): void => {
    const activeId = input.current?.getAttribute('aria-activedescendant');
    const listbox = list.current;
    if (activeId && rail.current && listbox?.hasAttribute('data-unica-listbox-keyboard-focus')) {
      revealRow(rail.current, listbox, activeId);
    }
  }, []);

  function moveCursor(key: string, origin: PickerCursor['origin']): void {
    setCursor((previous) =>
      previous?.key === key && previous.query === query && previous.origin === origin
        ? previous
        : { key, query, origin },
    );
  }

  const {
    ref: visibleRef,
    nativeDisabled,
    composing,
    isComposing,
    settleReset,
    events,
  } = usePickerEditor({
    input,
    editorRef,
    resetWitness,
    text,
    resetText,
    readOnly,
    onEdit(next) {
      const node = input.current;
      if (!node) {
        return;
      }
      setCursor(null);
      onEdit(next, node);
      if (node === input.current && editable(node) && activeEditor(node)) {
        if (mode === 'selection' || next.trim()) {
          show();
        } else {
          close();
        }
      }
    },
    onReset() {
      setCursor(null);
      close();
      onReset();
    },
    onCompositionStart(event) {
      setCursor(null);
      onCompositionStart?.(event);
    },
    onCompositionEnd,
    onInputCapture,
    onInput,
    onBlur,
    onLeave() {
      // A move into the browser chrome or a programmatic blur need not
      // generate the focusin event used to handle ordinary focus transfers.
      const node = input.current;
      queueMicrotask(() => {
        if (node === input.current && node && !activeEditor(node)) {
          close();
        }
      });
    },
  });
  const unavailable = Boolean(disabled || nativeDisabled);
  const available = !unavailable && !readOnly && !hidden && !inert;
  const effectiveStatus = unavailable ? 'neutral' : status;
  const { opened, show, close } = usePickerPopover({
    root,
    editor: input,
    anchor,
    panel,
    rail,
    available,
    onPositioned: revealActiveRow,
  });

  const minimum = minimumLength(minimumQueryLength);
  const term = query.trim();
  const confirmed = mode === 'selection' && selected !== null;
  const belowMinimum = !confirmed && minimum > 0 && Array.from(term).length < minimum;
  const busy = loading && available && !belowMinimum;
  const error = !belowMinimum && !busy ? searchError?.trim() || undefined : undefined;
  const catalog = useMemo(() => pickerEntries(options), [options]);
  const ids = useMemo(
    () =>
      new Map(
        catalog
          .flatMap((entry) => (isPickerGroup(entry) ? entry.options : [entry]))
          .map((row, index) => [row.value, `${listId}-${index}`]),
      ),
    [catalog, listId],
  );
  const entries = useMemo(
    () =>
      belowMinimum || busy || error
        ? []
        : confirmed
          ? catalog
          : filterPickerEntries(catalog, query, filter),
    [belowMinimum, busy, catalog, confirmed, error, filter, query],
  );
  const visible = useMemo(
    () =>
      new Map(
        entries
          .flatMap((entry) => (isPickerGroup(entry) ? entry.options : [entry]))
          .map((row) => [row.value, row]),
      ),
    [entries],
  );
  const items = useMemo<readonly DescendantItem[]>(
    () =>
      Array.from(visible.values(), (row) => ({
        key: row.value,
        id: ids.get(row.value)!,
        label: row.label,
        navigable: !row.disabled,
      })),
    [ids, visible],
  );
  const cursorKey = cursor?.query === query ? cursor.key : null;
  const active = findNavigable(items, cursorKey);
  const navigation = useActiveDescendant({
    items,
    activeKey: cursorKey,
    open: opened && !composing,
    orientation: 'vertical',
    typeahead: false,
    wrap: false,
    homeEnd: false,
    navigateOnCurrent: true,
    onActiveChange(key) {
      moveCursor(key, 'keyboard');
    },
  });
  useIsoLayoutEffect(() => {
    if (cursor && !active) {
      setCursor(null);
    }
  }, [active, cursor]);
  const activeId = navigation['aria-activedescendant'];
  const keyboardFocus = Boolean(activeId && cursor?.origin === 'keyboard');
  useIsoLayoutEffect(revealActiveRow, [activeId, keyboardFocus, revealActiveRow]);

  const enabledCount = items.filter((item) => item.navigable).length;
  const canRetry = Boolean(available && error && onRetry);
  const notice = pickerNotice({
    belowMinimum,
    minimum,
    loading: busy,
    error,
    empty: visible.size === 0,
    searched: term !== '',
    enabledCount,
    canRetry,
    copy,
  });
  const state = {
    opened,
    active,
    selected,
    items,
    isComposing,
    settleReset,
    visible,
    query,
    navigation,
    onAccept,
    onClear,
    onRestore,
    retry: canRetry ? onRetry : undefined,
  };
  const live = useRef(state);
  useInsertionEffect(() => {
    live.current = state;
  });

  function focusEditor(): HTMLInputElement | undefined {
    const node = input.current;
    if (!editable(node) || live.current.isComposing()) {
      return;
    }
    if (!activeEditor(node)) {
      node.focus({ preventScroll: true });
    }
    if (activeEditor(node)) {
      return node;
    }
  }

  function accept(key: string): boolean {
    live.current.settleReset();
    const current = live.current;
    const option = current.opened ? current.visible.get(key) : undefined;
    if (!option || option.disabled || !panel.current?.matches(':popover-open')) {
      return false;
    }
    const node = focusEditor();
    if (!node) {
      return false;
    }
    setCursor(null);
    close();
    current.onAccept(option, node);
    queueMicrotask(() => {
      if (input.current === node && editable(node) && activeEditor(node)) {
        node.setSelectionRange(node.value.length, node.value.length);
      }
    });
    return true;
  }

  function activateAction(action: 'onClear' | 'onRestore' | 'retry'): void {
    live.current.settleReset();
    const perform = live.current[action];
    const node = perform && focusEditor();
    if (!node) {
      return;
    }
    setCursor(null);
    if (action !== 'retry') {
      close();
    }
    perform(node);
    if (action === 'retry' && input.current === node && editable(node) && activeEditor(node)) {
      show();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    onKeyDown?.(event);
    if (event.defaultPrevented || !editable(event.currentTarget)) {
      return;
    }
    live.current.settleReset();
    const current = live.current;
    const composingKey = event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229;
    if (composingKey || current.isComposing()) {
      // Suppress implicit submit and unflagged Escape while a composition
      // lifecycle is active. The native IME owns flagged Escape.
      if (event.key === 'Enter' || (event.key === 'Escape' && !composingKey)) {
        event.preventDefault();
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'Tab') {
      setCursor(null);
      close();
      return;
    }
    if (event.shiftKey) {
      return;
    }
    if (event.key === 'Enter') {
      if (current.active && accept(current.active.key)) {
        event.preventDefault();
      } else {
        setCursor(null);
        close();
      }
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (current.opened && current.active) {
        current.navigation.onKeyDown(event);
        return;
      }
      event.preventDefault();
      markKeyboardNavigation(event.currentTarget);
      show();
      const entry =
        findNavigable(current.items, current.selected) ??
        (event.key === 'ArrowDown'
          ? current.items.find((item) => item.navigable)
          : current.items.findLast((item) => item.navigable));
      setCursor(entry ? { key: entry.key, query: current.query, origin: 'keyboard' } : null);
    }
  }

  const canRestore = available && !!onRestore;
  const showDraftHint = available && pendingSelection && effectiveStatus !== 'danger';
  const showHeader = canRestore || showDraftHint;
  const showClear = clearable && available && (text !== '' || canRestore || selected !== null);

  return (
    <div
      {...rootData}
      ref={root}
      className={cx('unica-editable-picker', className)}
      data-unica-editable-picker-mode={mode}
      data-unica-editable-picker-width={width}
      dir={dir}
      hidden={hidden}
      inert={inert}
      style={style}
    >
      <InputFrame
        input={input}
        frameRef={anchor}
        className="unica-editable-picker-frame"
        feedbackId={field?.status === effectiveStatus ? field.controlId : undefined}
        iconLeft={
          iconLeft === null
            ? undefined
            : (iconLeft ?? (mode === 'selection' ? SearchGlyph : undefined))
        }
        size={size}
        variant={variant === 'ghost' ? 'ghost' : 'default'}
        status={effectiveStatus}
        width="full"
        beforeStatus={busy && <Spinner className="unica-input-spinner" size={size} tone="muted" />}
        afterStatus={
          readOnly && !unavailable ? (
            <span className="unica-input-glyph unica-editable-picker-lock">
              <LockGlyph className="unica-input-glyph" />
            </span>
          ) : (
            (showClear || browsable) && (
              <span className="unica-input-actions">
                {showClear && (
                  <button
                    type="button"
                    className="unica-input-action"
                    aria-label={copy.clear}
                    aria-controls={inputId}
                    onMouseDown={keepEditorFocus}
                    onClick={() => activateAction('onClear')}
                  >
                    <CloseGlyph className="unica-input-glyph" />
                  </button>
                )}
                {browsable && (
                  <button
                    type="button"
                    className="unica-input-action"
                    aria-label={opened ? copy.hideOptions : copy.showOptions}
                    aria-expanded={opened}
                    aria-controls={opened ? listId : undefined}
                    disabled={!available}
                    tabIndex={-1}
                    onMouseDown={keepEditorFocus}
                    onClick={() => {
                      live.current.settleReset();
                      if (focusEditor()) {
                        setCursor(null);
                        if (live.current.opened) {
                          close();
                        } else {
                          show();
                        }
                      }
                    }}
                  >
                    <CaretGlyph direction="down" className="unica-input-glyph" />
                  </button>
                )}
              </span>
            )
          )
        }
      >
        <FormInput
          {...native}
          {...events}
          ref={visibleRef}
          className="unica-input-native"
          id={inputId}
          type="text"
          name={mode === 'selection' ? undefined : name}
          form={form}
          dir={dir ?? 'auto'}
          disabled={disabled}
          readOnly={readOnly}
          required={mode === 'completion' ? required : undefined}
          placeholder={placeholder || ' '}
          defaultValue={resetText}
          controlled
          autoComplete="off"
          role="combobox"
          list={undefined}
          aria-haspopup={undefined}
          aria-autocomplete="list"
          aria-expanded={opened}
          aria-controls={opened ? listId : undefined}
          aria-activedescendant={activeId}
          aria-required={mode === 'selection' ? required : undefined}
          aria-readonly={readOnly || undefined}
          aria-busy={busy || undefined}
          aria-invalid={effectiveStatus === 'danger' || undefined}
          aria-describedby={fieldDescription(
            field,
            idRefs(describedBy, showDraftHint ? draftHintId : undefined),
            unavailable,
          )}
          onKeyDown={handleKeyDown}
        />
      </InputFrame>

      {!opened && (showHeader || canRetry) && (
        <div className="unica-editable-picker-recovery">
          {showDraftHint && <span id={draftHintId}>{copy.chooseResult}</span>}
          {canRestore && (
            <PickerAction label={copy.restore} onClick={() => activateAction('onRestore')} />
          )}
          {canRetry && <PickerAction label={copy.retry} onClick={() => activateAction('retry')} />}
        </div>
      )}
      <div
        ref={panel}
        popover="manual"
        data-surface="overlay"
        data-unica-editable-picker-mode={mode}
        className="unica-overlay-surface unica-editable-picker-panel"
      >
        {opened && showHeader && (
          <div className="unica-editable-picker-recovery unica-editable-picker-recovery-header">
            <span id={showDraftHint ? draftHintId : undefined}>
              {showDraftHint && enabledCount > 0 ? copy.chooseResult : copy.pendingSelection}
            </span>
            {canRestore && (
              <PickerAction
                label={copy.restore}
                popup
                onClick={() => activateAction('onRestore')}
              />
            )}
          </div>
        )}
        <div
          ref={rail}
          data-unica-scrollbar="always"
          className="unica-scrollbar unica-editable-picker-rail"
        >
          {opened && notice && (
            <PickerNotice
              notice={notice}
              retryLabel={copy.retry}
              onRetry={canRetry ? () => activateAction('retry') : undefined}
            />
          )}
          <PickerRows
            mode={mode}
            id={listId}
            label={copy.listLabel}
            size={size}
            busy={busy}
            entries={opened ? entries : []}
            ids={ids}
            active={navigation.activeKey}
            keyboardFocus={keyboardFocus}
            selected={selected}
            list={list}
            onHover={(key) => {
              if (!isComposing() && !visible.get(key)?.disabled) {
                moveCursor(key, 'pointer');
              }
            }}
            onChoose={accept}
          />
        </div>
      </div>
      <span className="unica-visually-hidden" aria-live="polite" aria-atomic="true">
        {opened &&
          !composing &&
          (notice
            ? [notice.title, notice.detail].filter(Boolean).join(' ')
            : copy.resultCount(enabledCount))}
      </span>
      {carrier}
    </div>
  );
}
