import { useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactElement } from 'react';
import { getRootActiveElement } from '../../core/dom.js';
import { cx } from '../../core/cx.js';
import { useFormValue } from '../../core/forms/useFormValue.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { EditGlyph } from '../../internal/glyphs/index.js';
import { Input } from '../Input/index.js';
import './inline-field.css';

export interface InlineFieldProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'children' | 'onChange'
> {
  readonly label: string;
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly name?: string | undefined;
  readonly form?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly onCommit?: ((value: string) => void) | undefined;
}

/** An explicit edit session. Only the accepted string participates in forms. */
export function InlineField({
  label,
  value,
  defaultValue = '',
  name,
  form,
  id,
  readOnly,
  disabled,
  onCommit,
  placeholder = 'Add value',
  className,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...root
}: InlineFieldProps): ReactElement {
  const valueId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const editor = useRef<HTMLInputElement>(null);
  const carrier = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const initial = useRef<string | null>(null);
  const restore = useRef(false);
  const editing = draft !== null;
  const resetPointer = useRef<number | null>(null);
  const delayed = useRef<(() => void) | null>(null);

  function close(returnFocus: boolean) {
    initial.current = null;
    resetPointer.current = null;
    delayed.current = null;
    restore.current = returnFocus;
    setDraft(null);
  }
  const state = useFormValue<string>({
    value,
    defaultValue,
    onChange: onCommit,
    readOnly,
    getControl: () => carrier.current,
    write(next) {
      if (carrier.current) {
        carrier.current.value = next;
      }
    },
    onReset() {
      const input = editor.current;
      close(
        Boolean(input && getRootActiveElement(input.getRootNode(), input.ownerDocument) === input),
      );
    },
  });
  function finish(commit: boolean, returnFocus: boolean) {
    state.settleReset();
    if (initial.current === null) {
      return;
    }
    const accepted = state.read();
    const changed = commit && initial.current === accepted && draft !== null && draft !== accepted;
    close(returnFocus);
    if (changed && !readOnly && !disabled) {
      state.propose(draft);
    }
  }

  useIsoLayoutEffect(() => {
    const input = editor.current;
    if (editing && (readOnly || disabled || state.value !== initial.current)) {
      close(
        Boolean(input && getRootActiveElement(input.getRootNode(), input.ownerDocument) === input),
      );
    } else if (!editing && restore.current) {
      restore.current = false;
      button.current?.focus({ preventScroll: true });
    }
  });
  useIsoLayoutEffect(() => {
    const input = editor.current;
    if (!editing || !input) {
      return;
    }
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    const doc = input.ownerDocument;
    const view = doc.defaultView;
    const tree = input.getRootNode();
    let timer: number | undefined;
    // A reset click can blur the text input before the browser dispatches reset.
    // Defer this blur only for a pointer activation of this field's own reset.
    const start = (event: Event) => {
      if (
        !view ||
        !(event instanceof view.PointerEvent) ||
        event.button !== 0 ||
        !carrier.current?.form
      ) {
        return;
      }
      const source = event
        .composedPath()
        .find((node) => node instanceof view.Element && node.matches('button,input,label'));
      const target = source instanceof view.HTMLLabelElement ? source.control : source;
      if (
        (target instanceof view.HTMLButtonElement || target instanceof view.HTMLInputElement) &&
        target.type === 'reset' &&
        target.form === carrier.current.form &&
        !target.matches(':disabled')
      ) {
        resetPointer.current = event.pointerId;
      }
    };
    const end = (event: PointerEvent) => {
      if (event.pointerId !== resetPointer.current) {
        return;
      }
      timer = view?.setTimeout(() => {
        resetPointer.current = null;
        const commit = delayed.current;
        delayed.current = null;
        if (getRootActiveElement(input.getRootNode(), input.ownerDocument) !== input) {
          commit?.();
        }
      }, 0);
    };
    tree.addEventListener('pointerdown', start, true);
    doc.addEventListener('pointerup', end, true);
    doc.addEventListener('pointercancel', end, true);
    return () => {
      view?.clearTimeout(timer);
      tree.removeEventListener('pointerdown', start, true);
      doc.removeEventListener('pointerup', end, true);
      doc.removeEventListener('pointercancel', end, true);
    };
  }, [editing]);

  return (
    <div {...root} className={cx('unica-inline-field', className)}>
      <textarea
        hidden
        readOnly
        tabIndex={-1}
        name={name}
        ref={carrier}
        form={form}
        disabled={disabled}
        defaultValue={state.controlled ? state.value : state.defaultValue}
      />
      {draft !== null ? (
        <Input
          ref={editor}
          id={id}
          form={form}
          size="s"
          width="auto"
          variant="ghost"
          value={draft}
          placeholder={placeholder}
          aria-label={labelledBy ? undefined : label}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={() => {
            if (resetPointer.current !== null) {
              delayed.current = () => finish(true, false);
            } else {
              finish(true, false);
            }
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== 'Escape') {
              return;
            }
            event.stopPropagation();
            if (event.nativeEvent.isComposing || event.keyCode === 229) {
              return;
            }
            event.preventDefault();
            if (!event.repeat) {
              finish(event.key === 'Enter', true);
            }
          }}
        />
      ) : readOnly ? (
        <span id={id} className="unica-inline-field-read" aria-describedby={describedBy}>
          {state.value || <span className="unica-inline-field-placeholder">{placeholder}</span>}
        </span>
      ) : (
        <button
          type="button"
          ref={button}
          id={id}
          className="unica-inline-field-trigger"
          aria-label={labelledBy ? undefined : label + (state.value ? ' ' + state.value : '')}
          aria-labelledby={
            labelledBy
              ? [labelledBy, state.value ? valueId : null].filter(Boolean).join(' ')
              : undefined
          }
          aria-describedby={describedBy}
          disabled={disabled}
          onKeyDown={(e) => {
            if (e.repeat && (e.key === ' ' || e.key === 'Enter')) {
              e.preventDefault();
            }
          }}
          onClick={() => {
            state.settleReset();
            initial.current = state.read();
            setDraft(initial.current);
          }}
        >
          <span
            dir="auto"
            id={valueId}
            className={state.value ? undefined : 'unica-inline-field-placeholder'}
          >
            {state.value || placeholder}
          </span>
          <EditGlyph />
        </button>
      )}
    </div>
  );
}
