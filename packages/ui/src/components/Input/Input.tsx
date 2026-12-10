import { useCallback, useId, useMemo, useRef, useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import { getDefaultView, getOwnerDocument } from '../../core/dom.js';
import { FormInput } from '../../core/forms/carriers.js';
import { fieldControlId, fieldDescription, useFormField } from '../../core/forms/field-context.js';
import { observeFieldInput } from '../../core/forms/observeFieldInput.js';
import { createFrameJob } from '../../core/frame-scheduler.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CloseGlyph } from '../../internal/glyphs/index.js';
import { Spinner } from '../Progress/index.js';
import { INPUT_TYPE, INPUT_VARIANT } from './consts.js';
import type { InputProps } from './types.js';
import { useInputValue } from './use-input-value.js';
import { canFocusInput, InputFrame } from './InputFrame.js';
import './input.css';

let passwordGraphemes: Intl.Segmenter | undefined;

function passwordMask(value: string): string {
  let count = value.length;
  if (/\P{ASCII}/u.test(value)) {
    passwordGraphemes ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    const segments = passwordGraphemes.segment(value)[Symbol.iterator]();
    count = 0;
    while (!segments.next().done) {
      count++;
    }
  }
  return '•'.repeat(count);
}

function sizeText(value: string, type: string, placeholder: string): string {
  if (!value) {
    return placeholder.replace(/[\r\n]/g, '');
  }
  return type === 'password' ? passwordMask(value) : value;
}

// Before hydration there is no editor to read. Apply the single-line input sanitization rules.
function initialSizeText(
  value: string,
  type: string,
  multiple: boolean | undefined,
  placeholder: string,
): string {
  let text = value.replace(/[\r\n]/g, '');
  if (type === 'email' || type === 'url') {
    const list = type === 'email' && multiple;
    text = text.replace(/[\t\f ]+/g, (spaces: string, start: number) => {
      const end = start + spaces.length;
      const atComma = list && (text[start - 1] === ',' || text[end] === ',');
      return start === 0 || end === text.length || atComma ? '' : spaces;
    });
  }
  return sizeText(text, type, placeholder);
}

function observeEmailWidth(editor: HTMLInputElement, text: HTMLSpanElement) {
  const view = editor.ownerDocument.defaultView;
  const track = text.parentElement;
  if (!track || !view?.ResizeObserver) {
    return;
  }
  const job = createFrameJob(editor.ownerDocument, {
    prepare() {
      editor.style.minInlineSize = '0';
    },
    measure() {
      // Only the live editor exposes the width of displayed IDNs and unfinished whitespace.
      const width = editor.matches(':placeholder-shown') ? 0 : editor.scrollWidth;
      return () => {
        editor.style.removeProperty('min-inline-size');
        track.style.inlineSize = width ? width + 'px' : '';
      };
    },
  });
  // The text sample follows inherited typography independently of the measured track width.
  const resize = new view.ResizeObserver(job.schedule);
  resize.observe(text);
  editor.addEventListener('input', job.schedule);
  editor.ownerDocument.fonts?.addEventListener('loadingdone', job.schedule);
  return {
    schedule: job.schedule,
    dispose() {
      job.dispose();
      resize.disconnect();
      editor.removeEventListener('input', job.schedule);
      editor.ownerDocument.fonts?.removeEventListener('loadingdone', job.schedule);
    },
  };
}

function InputSizer({
  input,
  syncRef,
  initialText,
  email,
}: {
  readonly input: RefObject<HTMLInputElement | null>;
  readonly syncRef: RefObject<((node: HTMLInputElement) => void) | null>;
  readonly initialText: () => string;
  readonly email: boolean;
}): ReactElement {
  // React supplies the initial markup. The live editor supplies every subsequent snapshot.
  const [initial] = useState(initialText);
  const label = useRef<HTMLSpanElement>(null);
  useIsoLayoutEffect(() => {
    const editor = input.current;
    const text = label.current;
    if (!editor || !text) {
      return;
    }
    const view = editor.ownerDocument.defaultView;
    if (view?.CSS?.supports('field-sizing', 'content')) {
      text.textContent = '';
      return;
    }
    const fit = email ? observeEmailWidth(editor, text) : undefined;
    syncRef.current = (node) => {
      const value = sizeText(node.value, node.type, node.placeholder);
      if (text.textContent !== value) {
        text.textContent = value;
      }
      fit?.schedule();
    };
    syncRef.current(editor);
    return () => {
      syncRef.current = null;
      fit?.dispose();
    };
  }, [email, input, syncRef]);
  return (
    <span ref={email ? undefined : label} aria-hidden="true" className="unica-input-sizer">
      {email ? <span ref={label}>{initial}</span> : initial}
    </span>
  );
}

/** A single-line native field with decorative adornments and optional local clearing. */
export function Input({
  type = 'text',
  size: sizeProp,
  variant = 'default',
  status: statusProp,
  width = 'full',
  value,
  defaultValue = '',
  iconLeft,
  iconRight,
  prefix,
  suffix,
  clearable,
  clearLabel,
  onClear,
  loading,
  className,
  style,
  dir,
  hidden,
  inert,
  id,
  ref,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  required: requiredProp,
  'aria-describedby': describedBy,
  multiple,
  placeholder,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  onBlur,
  ...native
}: InputProps): ReactElement {
  const scope = useFormField();
  const field = scope?.target === 'control' ? scope : null;
  const size = sizeProp ?? field?.size ?? 'm';
  const status = statusProp ?? field?.status ?? 'neutral';
  const disabled = disabledProp ?? field?.disabled;
  const readOnly = readOnlyProp ?? field?.readOnly;
  const required = requiredProp ?? field?.required;
  const generatedId = useId();
  const inputId = fieldControlId(field, id) || (clearable ? generatedId : id);
  const input = useRef<HTMLInputElement>(null);
  const syncSizer = useRef<((node: HTMLInputElement) => void) | null>(null);
  const [nativeDisabled, setNativeDisabled] = useState(false);
  const observe = useCallback((node: HTMLInputElement | null) => {
    if (node) {
      return observeFieldInput(node, {
        focusAttribute: 'data-unica-input-focus',
        onChange: () => setNativeDisabled(node.matches(':disabled')),
      });
    }
  }, []);
  const mergedRef = useMemo(() => mergeRefs(input, observe, ref), [observe, ref]);
  const resolvedType = Object.hasOwn(INPUT_TYPE, type) ? type : 'text';
  const resolvedVariant = Object.hasOwn(INPUT_VARIANT, variant) ? variant : 'default';
  const {
    controlled,
    isComposing,
    handleChange,
    handleCompositionStart,
    handleCompositionEnd,
    handleBlur,
  } = useInputValue({
    input,
    syncSizer: (node) => syncSizer.current?.(node),
    value,
    defaultValue,
    type: resolvedType,
    multiple,
    readOnly,
    onChange,
    onCompositionStart,
    onCompositionEnd,
    onBlur,
  });
  useIsoLayoutEffect(() => {
    if (input.current) {
      syncSizer.current?.(input.current);
    }
  }, [width, placeholder, resolvedType, multiple]);
  const unavailable = disabled || nativeDisabled;
  const busy = Boolean(loading && !unavailable);
  const effectiveStatus = unavailable ? 'neutral' : status;
  // A nonempty placeholder keeps :placeholder-shown working in older WebKit.
  const nativePlaceholder = placeholder || ' ';

  for (const key of Object.keys(native)) {
    if (
      key.toLowerCase().startsWith('data-unica-input-') ||
      key.toLowerCase() === 'data-unica-form-field-glyph'
    ) {
      Reflect.deleteProperty(native, key);
    }
  }

  function clearValue(): void {
    const node = input.current;
    if (
      !node ||
      !node.value ||
      hidden ||
      loading ||
      node.readOnly ||
      isComposing() ||
      !canFocusInput(node)
    ) {
      return;
    }
    const view = getDefaultView(getOwnerDocument(node));
    if (!view) {
      return;
    }
    const descriptor = Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, 'value');
    if (!descriptor?.set) {
      return;
    }
    // Use the native setter so React observes the edit through its own input event path.
    descriptor.set.call(node, '');
    node.dispatchEvent(new view.Event('input', { bubbles: true, composed: true }));
    onClear?.();
    // The callbacks can remove or disable the input in the same discrete update.
    queueMicrotask(() => {
      if (input.current === node && canFocusInput(node)) {
        node.focus();
      }
    });
  }

  return (
    <InputFrame
      input={input}
      className={className}
      feedbackId={field?.status === effectiveStatus ? field.controlId : undefined}
      size={size}
      variant={resolvedVariant}
      status={effectiveStatus}
      width={width}
      dir={dir}
      hidden={hidden}
      inert={inert}
      style={style}
      iconLeft={iconLeft}
      iconRight={busy ? undefined : iconRight}
      prefix={prefix}
      suffix={suffix}
      beforeStatus={
        clearable && (
          <button
            type="button"
            className="unica-input-clear"
            aria-controls={inputId}
            aria-label={clearLabel?.trim() || 'Clear value'}
            aria-disabled={busy || undefined}
            disabled={unavailable || readOnly}
            onPointerDown={(event) => {
              if (event.button === 0) {
                event.preventDefault();
              }
            }}
            onMouseDown={(event) => {
              if (event.button === 0) {
                event.preventDefault();
              }
            }}
            onClick={clearValue}
          >
            <CloseGlyph className="unica-input-glyph" />
          </button>
        )
      }
      afterStatus={busy && <Spinner className="unica-input-spinner" size={size} tone="muted" />}
    >
      <FormInput
        {...native}
        ref={mergedRef}
        className="unica-input-native"
        id={inputId}
        type={resolvedType}
        dir={dir}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        aria-describedby={fieldDescription(field, describedBy, Boolean(unavailable))}
        multiple={multiple}
        controlled={controlled}
        defaultValue={value ?? defaultValue}
        placeholder={nativePlaceholder}
        aria-busy={busy || undefined}
        aria-invalid={effectiveStatus === 'danger' || undefined}
        onChange={handleChange}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
        onBlur={handleBlur}
      />
      {width === 'auto' && (
        <InputSizer
          key={resolvedType === 'email' ? 'email' : 'text'}
          email={resolvedType === 'email'}
          input={input}
          syncRef={syncSizer}
          initialText={() =>
            initialSizeText(value ?? defaultValue, resolvedType, multiple, nativePlaceholder)
          }
        />
      )}
    </InputFrame>
  );
}
