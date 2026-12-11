import { useCallback, useContext, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { composedContains, isElementNode, isInertElement } from '../../core/dom.js';
import { FormSelect } from '../../core/forms/carriers.js';
import {
  FormFieldFeedbackContext,
  fieldControlId,
  fieldDescription,
  idRefs,
  useFormField,
} from '../../core/forms/field-context.js';
import { observeFieldInput } from '../../core/forms/observeFieldInput.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { focusElement } from '../../core/overlay/dom.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import {
  CalendarGlyph,
  CloseGlyph,
  FieldDangerGlyph,
  FieldInfoGlyph,
  FieldSuccessGlyph,
  FieldWarningGlyph,
} from '../../internal/glyphs/index.js';
import { CalendarGrid } from '../Calendar/CalendarGrid.js';
import type { DateAnswer, DateMode } from '../Calendar/civil-date.js';
import { answerPlaceholder, formatAnswer, useDateModel } from '../Calendar/date-model.js';
import { createDateParser } from '../Calendar/locale.js';
import type { DateRangeConstraints, DateValueProps } from '../Calendar/types.js';
import { useInputSizer } from '../Input/InputSizer.js';
import { Spinner } from '../Progress/index.js';
import { DateReset } from './date-reset.js';
import type { DateEditorProps } from './types.js';
import { useDateEditor } from './useDateEditor.js';
import { useDatePopover } from './useDatePopover.js';
import { useDateProjection } from '../Calendar/useDateProjection.js';
import '../Input/input.css';
import './date-picker.css';

const statusGlyphs = {
  danger: FieldDangerGlyph,
  warning: FieldWarningGlyph,
  success: FieldSuccessGlyph,
  info: FieldInfoGlyph,
};

type PickerFieldProps = DateEditorProps &
  DateRangeConstraints &
  DateValueProps<Exclude<DateAnswer, null>> & {
    readonly mode: DateMode;
    readonly fromName?: string | undefined;
    readonly toName?: string | undefined;
  };

export function DatePickerField({
  mode,
  fromName,
  toName,
  value,
  defaultValue = null,
  onValueChange,
  size: sizeProp,
  width = 'full',
  variant = 'default',
  status: statusProp,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  required: requiredProp,
  loading,
  clearable,
  open,
  defaultOpen,
  onOpenChange,
  form,
  className,
  style,
  dir,
  lang,
  hidden,
  inert,
  title,
  id,
  ref,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'aria-details': ariaDetails,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  onChange,
  onInput,
  onFocus,
  onBlur,
  onKeyDown,
  onKeyUp,
  onInvalid,
  onCompositionStart,
  onCompositionUpdate,
  onCompositionEnd,
  onCopy,
  onCut,
  onPaste,
  autoComplete = 'off',
  autoFocus,
  tabIndex,
  min,
  max,
  unavailable,
  minRangeDays,
  maxRangeDays,
  allowUnavailableInRange,
  messages: messageOverrides,
  today,
  locale,
  weekStartsOn,
  ...attributes
}: PickerFieldProps): ReactElement {
  const scope = useFormField();
  const formField = scope?.target === 'control' ? scope : null;
  const feedbackBinding = useContext(FormFieldFeedbackContext);
  const setFieldFeedback =
    feedbackBinding?.field === formField ? feedbackBinding.setFeedback : undefined;
  const feedbackControlId = formField?.controlId;
  const size = sizeProp ?? formField?.size ?? 'm';
  const status = statusProp ?? formField?.status ?? 'neutral';
  const disabled = disabledProp ?? formField?.disabled ?? false;
  const readOnly = readOnlyProp ?? formField?.readOnly ?? false;
  const required = requiredProp ?? formField?.required ?? false;
  const generated = useId();
  const inputId = fieldControlId(formField, id) ?? `${generated}-control`;
  const panelId = `${generated}-calendar`;
  const issueId = `${generated}-error`;
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const from = useRef<HTMLSelectElement>(null);
  const to = useRef<HTMLSelectElement>(null);
  const internalPress = useRef<Event | null>(null);
  const getPanel = useCallback(() => panel.current, []);
  const getEditor = useCallback(() => input.current, []);
  const [nativeDisabled, setNativeDisabled] = useState(false);
  const observe = useCallback((node: HTMLInputElement | null) => {
    if (node) {
      return observeFieldInput(node, {
        focusAttribute: 'data-unica-input-focus',
        onChange: () => setNativeDisabled(node.matches(':disabled')),
        watchAvailability: true,
      });
    }
  }, []);
  const inputRef = useMemo(() => mergeRefs(input, observe, ref), [observe, ref]);
  const unavailableField = disabled || nativeDisabled;
  const model = useDateModel({
    min,
    max,
    unavailable,
    minRangeDays,
    maxRangeDays,
    allowUnavailableInRange,
    locale,
    weekStartsOn,
    today,
    messages: messageOverrides,
  });

  const initial = value === undefined ? defaultValue : value;
  const [projection, projectionNode] = useDateProjection(`${generated}-editor`, () => ({
    text: formatAnswer(initial, model.locale),
    format: model.locale.editFormat,
    issue: model.rules.answerIssue(initial),
  }));
  const initialParser = useMemo(() => createDateParser(projection.format), [projection.format]);
  const placeholder = answerPlaceholder(mode, projection.format);
  const { sizer, syncSizer } = useInputSizer({
    input,
    width,
    type: 'text',
    multiple: undefined,
    value: projection.text,
    placeholder,
  });
  const editor = useDateEditor({
    mode,
    initialParser,
    input,
    syncSizer,
    from,
    to,
    model,
    value,
    defaultValue,
    onValueChange,
    disabled: unavailableField,
    readOnly,
    required,
  });
  const popover = useDatePopover({
    trigger,
    field,
    panel,
    open,
    defaultOpen,
    disabled: unavailableField || Boolean(hidden || inert),
    onOpenChange,
  });

  const { messages } = model;
  const single = mode === 'single';
  const panelLabel = single
    ? readOnly
      ? messages.viewDate
      : messages.chooseDate
    : readOnly
      ? messages.viewRange
      : messages.chooseRange;
  const issue = unavailableField ? null : projectionNode ? projection.issue : editor.visibleIssue;
  const standaloneError = issue !== null && !setFieldFeedback;
  const reportedIssue = projectionNode ? null : issue;
  const describedIssue = standaloneError || reportedIssue !== null ? issueId : undefined;
  const effectiveStatus = unavailableField ? 'neutral' : issue !== null ? 'danger' : status;
  const StatusGlyph = effectiveStatus === 'neutral' ? null : statusGlyphs[effectiveStatus];
  const label = popover.open ? messages.closeCalendar : panelLabel;
  const busy = loading && !unavailableField;

  useIsoLayoutEffect(() => {
    if (!setFieldFeedback || feedbackControlId === undefined || reportedIssue === null) {
      return;
    }
    setFieldFeedback(feedbackControlId, issueId, reportedIssue);
    return () => setFieldFeedback(feedbackControlId, issueId, null);
  }, [feedbackControlId, issueId, reportedIssue, setFieldFeedback]);

  const rootData = Object.fromEntries(
    Object.entries(attributes).filter(
      ([name]) => name.startsWith('data-') && !name.startsWith('data-unica-date-picker-'),
    ),
  );

  return (
    <div
      {...rootData}
      ref={root}
      className={cx('unica-date-picker', !single && 'unica-date-range-picker', className)}
      style={style}
      dir={dir}
      lang={lang}
      hidden={hidden}
      inert={inert}
      title={title}
      data-unica-date-picker-open={dataFlag(popover.open)}
      data-unica-date-picker-width={width}
      onPointerDownCapture={(event) => {
        const target = event.target;
        if (isElementNode(target) && target !== input.current) {
          const press = event.nativeEvent;
          internalPress.current = press;
          target.ownerDocument.defaultView?.setTimeout(() => {
            if (internalPress.current === press) {
              internalPress.current = null;
            }
          }, 0);
        }
      }}
    >
      <span
        ref={field}
        className="unica-input unica-date-picker-field"
        data-unica-input-size={size}
        data-unica-input-width={width}
        data-unica-input-variant={variant}
        data-unica-input-status={effectiveStatus}
        data-unica-form-field-glyph={
          StatusGlyph && formField && (issue !== null || effectiveStatus === formField.status)
            ? formField.controlId
            : undefined
        }
        onClick={(event) => {
          if (event.target === field.current && input.current) {
            focusElement(input.current, input.current.ownerDocument);
          }
          internalPress.current = null;
        }}
      >
        <input
          ref={inputRef}
          id={inputId}
          form={form}
          type="text"
          dir="ltr"
          className="unica-input-native unica-date-picker-editor"
          defaultValue={projectionNode ? projection.text : editor.resetText}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          tabIndex={tabIndex}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={fieldDescription(
            formField,
            idRefs(describedBy),
            unavailableField,
            describedIssue,
          )}
          aria-details={ariaDetails}
          aria-errormessage={issue === null ? ariaErrorMessage : undefined}
          aria-busy={busy || undefined}
          aria-invalid={
            (!unavailableField && (effectiveStatus === 'danger' ? true : ariaInvalid)) || undefined
          }
          onInput={(event) => {
            editor.edit(event.currentTarget, event.nativeEvent);
            onInput?.(event);
          }}
          onChange={(event) => {
            editor.edit(event.currentTarget, event.nativeEvent);
            onChange?.(event);
          }}
          onFocus={onFocus}
          onBlur={(event) => {
            const related = event.relatedTarget;
            const within =
              root.current && isElementNode(related) && composedContains(root.current, related);
            const pointerInside = internalPress.current !== null;
            editor.normalize(!within && !pointerInside);
            onBlur?.(event);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented) {
              return;
            }
            const composing =
              editor.isComposing() || event.nativeEvent.isComposing || event.keyCode === 229;
            if (composing) {
              if (event.key === 'Enter') {
                event.preventDefault();
              }
              return;
            }
            if (event.altKey && event.key === 'ArrowDown' && !event.ctrlKey && !event.metaKey) {
              event.preventDefault();
              popover.openFromKeyboard();
            } else if (event.key === 'Enter') {
              editor.normalize();
            }
          }}
          onKeyUp={onKeyUp}
          onInvalid={(event) => {
            editor.markInvalid();
            onInvalid?.(event);
          }}
          onCompositionStart={(event) => {
            if (!event.currentTarget.readOnly && !event.currentTarget.matches(':disabled')) {
              editor.startComposition(event.currentTarget);
            }
            onCompositionStart?.(event);
          }}
          onCompositionUpdate={onCompositionUpdate}
          onCompositionEnd={(event) => {
            editor.endComposition(event.currentTarget, event.data);
            onCompositionEnd?.(event);
          }}
          onCopy={onCopy}
          onCut={onCut}
          onPaste={onPaste}
        />
        {sizer}
        <span className="unica-date-picker-actions">
          {clearable && !readOnly && !unavailableField && editor.hasText && (
            <button
              type="button"
              className="unica-date-picker-action"
              aria-label={single ? messages.clearDate : messages.clearRange}
              aria-controls={inputId}
              onPointerDown={(event) => {
                if (event.button === 0) {
                  event.preventDefault();
                }
              }}
              onClick={() => {
                const node = input.current;
                if (!node || !editor.select(null)) {
                  return;
                }
                if (popover.open) {
                  popover.close();
                }
                queueMicrotask(() => {
                  if (input.current === node && !isInertElement(node)) {
                    const active = node.ownerDocument.activeElement;
                    if (
                      !active ||
                      active === node.ownerDocument.body ||
                      (root.current && composedContains(root.current, active))
                    ) {
                      focusElement(node, node.ownerDocument);
                    }
                  }
                });
              }}
            >
              <CloseGlyph className="unica-input-glyph" />
            </button>
          )}
          <button
            ref={trigger}
            type="button"
            className="unica-date-picker-action"
            disabled={unavailableField}
            aria-label={label}
            aria-haspopup="dialog"
            aria-expanded={popover.open}
            aria-controls={popover.open ? panelId : undefined}
            onPointerDown={(event) => {
              popover.beginPointerPress();
              // Keep blur normalization from moving the trigger before the click lands.
              if (event.button === 0 && input.current?.matches(':focus') && !editor.isComposing()) {
                event.preventDefault();
              }
            }}
            onClick={(event) => {
              if (event.defaultPrevented || event.button !== 0) {
                return;
              }
              event.preventDefault(); // The overlay runtime binds the native invoker for light dismissal.
              if (!editor.isComposing()) {
                popover.toggle(event.detail === 0);
              }
            }}
          >
            <CalendarGlyph className="unica-input-glyph" />
          </button>
        </span>
        {StatusGlyph && <StatusGlyph className="unica-input-glyph unica-input-status" />}
        {busy && <Spinner className="unica-input-spinner" size={size} tone="muted" />}
      </span>
      {standaloneError && (
        <div className="unica-date-picker-error" id={issueId} role="status">
          {issue}
        </div>
      )}
      {fromName && (
        <FormSelect
          ref={from}
          name={fromName}
          form={form}
          initialValue={
            typeof editor.payload === 'string' ? editor.payload : (editor.payload?.[0] ?? null)
          }
          hidden
          disabled={disabled}
          getFocusTarget={getEditor}
        />
      )}
      {toName && (
        <FormSelect
          ref={to}
          name={toName}
          form={form}
          initialValue={typeof editor.payload !== 'string' ? (editor.payload?.[1] ?? null) : null}
          hidden
          disabled={disabled}
          getFocusTarget={getEditor}
        />
      )}
      <DateReset form={form} onReset={editor.onReset} />
      <div
        ref={panel}
        id={panelId}
        className="unica-date-picker-panel unica-overlay-surface unica-scrollbar"
        role="dialog"
        aria-label={panelLabel}
        tabIndex={-1}
        popover="auto"
        data-surface="overlay"
      >
        {popover.rendered && (
          <CalendarGrid
            resetKey={editor.resetKey}
            model={model}
            value={editor.value}
            mode={mode}
            panelScope={getPanel}
            readOnly={readOnly}
            onSelect={(next) => {
              if (editor.select(next)) {
                popover.close();
              }
            }}
          />
        )}
      </div>
      {projectionNode}
    </div>
  );
}
