import { useContext, useId, useMemo, useRef, useState } from 'react';
import type {
  ClipboardEvent,
  InputEvent as ReactInputEvent,
  KeyboardEvent,
  ReactElement,
} from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { isInertElement, matchesSafe } from '../../core/dom.js';
import {
  fieldControlId,
  fieldDescription,
  FormFieldFeedbackContext,
  idRefs,
  useFormField,
} from '../../core/forms/field-context.js';
import { mergeFamilyMessages, useUnicaMessages } from '../../core/messages.js';
import { pickConsumerDataAttributes } from '../../core/passiveRoot.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { FormFieldFeedback } from '../FormField/parts.js';
import { Spinner } from '../Progress/index.js';
import { isModifiedTagKey, TagView } from '../Tag/Tag.js';
import { tagsInputOwnedAttributes } from './editor-props.js';
import type { TagsInputProps } from './types.js';
import { useTagsEditorLayout } from './useTagsEditorLayout.js';
import { useTagsFocus } from './useTagsFocus.js';
import { useTagsForm } from './useTagsForm.js';
import type { DraftPaste, EditorSelection } from './useTagsForm.js';
import { defaultTagsInputMessages, draftText, parseBatch, sameTags } from './values.js';
import './tags-input.css';

const blockedEditorProps = /* @__PURE__ */ new Set([
  ...tagsInputOwnedAttributes.map((key) => key.toLowerCase()),
  'previewstate',
]);

interface Feedback {
  readonly text: string;
  readonly reason: 'batch' | 'pending' | 'required';
  readonly draft: string;
  readonly values: readonly string[];
  readonly max: number | undefined;
}

interface Operation {
  readonly next: readonly string[];
  readonly owner: HTMLFormElement | null;
  readonly textControlled: boolean;
  readonly listControlled: boolean;
  readonly draft: string;
  readonly origin: Element | null;
  readonly action:
    | {
        readonly kind: 'add';
        readonly text: string;
        readonly count: number;
        readonly paste: DraftPaste | undefined;
      }
    | { readonly kind: 'remove'; readonly tag: string; readonly pointer: boolean };
  ready: boolean;
}

/** Edit and submit an ordered set of free-form, single-line strings. */
export function TagsInput({
  value,
  defaultValue,
  inputValue,
  defaultInputValue,
  onValueChange,
  onInputValueChange,
  maxTags,
  messages: messageOverrides,
  normalizeTag,
  validate,
  name,
  form,
  size: sizeProp,
  status: statusProp,
  variant = 'default',
  disabled: disabledProp,
  readOnly: readOnlyProp,
  required: requiredProp,
  loading: loadingProp,
  placeholder,
  id,
  ref,
  hidden,
  inert,
  dir,
  lang,
  style,
  className,
  'aria-describedby': describedBy,
  onInput,
  onKeyDown,
  onPaste,
  onBlur,
  onCompositionStart,
  onCompositionEnd,
  ...nativeProps
}: TagsInputProps): ReactElement {
  const scope = useFormField();
  const field = scope?.target === 'control' ? scope : null;
  const size = sizeProp ?? field?.size ?? 'm';
  const status = statusProp ?? field?.status ?? 'neutral';
  const disabled = disabledProp ?? field?.disabled ?? false;
  const readOnly = readOnlyProp ?? field?.readOnly ?? false;
  const required = requiredProp ?? field?.required ?? false;
  const max =
    maxTags !== undefined && Number.isFinite(maxTags)
      ? Math.max(0, Math.floor(maxTags))
      : undefined;
  const providerMessages = useUnicaMessages('tagsInput');
  const messages = useMemo(
    () => mergeFamilyMessages(defaultTagsInputMessages, providerMessages, messageOverrides),
    [providerMessages, messageOverrides],
  );
  const addLabel =
    messageOverrides?.addLabel?.trim() ||
    messageOverrides?.add?.trim() ||
    providerMessages?.addLabel?.trim() ||
    providerMessages?.add?.trim() ||
    messages.addLabel;
  const generated = useId();
  const editorId = fieldControlId(field, id) ?? generated;
  const errorId = `${generated}-error`;
  const capacityId = `${generated}-capacity`;
  const retainedId = `${generated}-draft`;
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [announcement, setAnnouncement] = useState<{ text: string; sequence: number } | null>(null);
  const pending = useRef<Operation | null>(null);
  const nativePaste = useRef<EditorSelection | null>(null);
  const routedPasteInput = useRef<Event | null>(null);
  const [, reconcileOperation] = useState(0);

  const state = useTagsForm({
    value,
    defaultValue,
    inputValue,
    defaultInputValue,
    onValueChange,
    onInputValueChange,
    ref,
    name,
    form,
    disabled,
    readOnly,
    required,
    onReset() {
      pending.current = null;
      nativePaste.current = null;
      setFeedback(null);
      setAnnouncement(null);
      layout.reset();
    },
    onInvalid() {
      state.settleReset();
      const draft = state.editor.current?.value ?? state.draft.read();
      const values = state.list.read();
      const draftPending = draft.trim() !== '';
      setFeedback((current) =>
        current?.reason === 'batch' &&
        current.draft === draft &&
        sameTags(current.values, values) &&
        current.max === max
          ? current
          : {
              reason: draftPending ? 'pending' : 'required',
              text: draftPending ? messages.pendingDraft : messages.required,
              draft,
              values,
              max,
            },
      );
    },
  });
  const { editor: editorRef } = state;
  const tags = state.list.value;
  const draft = state.draft.value;
  const editable = !state.disabled && !readOnly;
  const loading = editable && Boolean(loadingProp);
  const atCapacity = max !== undefined && tags.length >= max;
  const canAdd = Boolean(draft.trim()) && !atCapacity;
  const projection = readOnly ? tags.join('\n') : draft;
  const {
    shell,
    add,
    addFocused,
    focusEditor,
    active,
    stillOwns,
    keepRemove,
    onRemoveFocus,
    onBlur: trackBlur,
    onAddFocus,
    onEditorKey,
    onTagKey,
  } = useTagsFocus(state.editor, tags, state.disabled, readOnly, loading, canAdd, (tag) => {
    const operation = pending.current;
    return (
      operation?.action.kind === 'remove' &&
      operation.action.pointer &&
      operation.action.tag === tag &&
      sameTags(tags, operation.next)
    );
  });
  const layout = useTagsEditorLayout(state.editor, add, projection, readOnly, editable);
  const reason =
    editable &&
    feedback &&
    feedback.draft === draft &&
    sameTags(feedback.values, tags) &&
    feedback.max === max &&
    (feedback.reason !== 'required' || required)
      ? feedback.text
      : undefined;
  const effectiveStatus = state.disabled ? 'neutral' : reason !== undefined ? 'danger' : status;
  const feedbackBinding = useContext(FormFieldFeedbackContext);
  const setFieldFeedback =
    feedbackBinding?.field === field ? feedbackBinding.setFeedback : undefined;
  const fieldId = field?.controlId;
  const showsLocalFeedback =
    (reason !== undefined && !setFieldFeedback) || (!field && effectiveStatus !== 'neutral');
  useIsoLayoutEffect(() => {
    if (setFieldFeedback && fieldId && reason !== undefined) {
      setFieldFeedback(fieldId, errorId, reason);
      return () => setFieldFeedback(fieldId, errorId, null);
    }
  }, [errorId, fieldId, reason, setFieldFeedback]);

  useIsoLayoutEffect(() => {
    if (feedback && reason === undefined) {
      setFeedback(null);
    }
  }, [feedback, reason]);

  function announce(text: string): void {
    setAnnouncement((previous) => ({ text, sequence: (previous?.sequence ?? 0) + 1 }));
  }

  const isEditable = (node: HTMLTextAreaElement): boolean =>
    editable && !matchesSafe(node, ':disabled') && !isInertElement(node);

  function propose(next: readonly string[], action: Operation['action']): void {
    const operation: Operation = {
      next,
      action,
      owner: state.formOwner(),
      textControlled: state.draft.controlled,
      listControlled: state.list.controlled,
      draft: state.draft.read(),
      origin: active(),
      ready: false,
    };
    pending.current = operation;
    try {
      state.list.propose(next);
    } finally {
      operation.ready = true;
      // Give a synchronous controlled owner exactly the first commit of this event.
      reconcileOperation((revision) => revision + 1);
    }
  }

  useIsoLayoutEffect(() => {
    const operation = pending.current;
    if (!operation?.ready) {
      return;
    }
    pending.current = null;
    const node = state.editor.current;
    if (
      !node ||
      !isEditable(node) ||
      loading ||
      state.formOwner() !== operation.owner ||
      state.draft.controlled !== operation.textControlled ||
      state.list.controlled !== operation.listControlled
    ) {
      if (operation.action.kind === 'add' && operation.action.paste?.nativeSelection) {
        state.draft.reconcile();
      }
      return;
    }
    const confirmed = sameTags(operation.next, state.list.read());
    const { action } = operation;
    if (action.kind === 'remove') {
      if (confirmed) {
        setFeedback(null);
        announce(messages.removed(action.tag));
        if (action.pointer && stillOwns(operation.origin)) {
          focusEditor();
        }
      }
      return;
    }
    if (confirmed) {
      setFeedback(null);
      layout.reset();
      if (operation.draft === state.draft.read()) {
        if (operation.draft) {
          state.replaceDraft('');
        } else if (action.paste?.nativeSelection) {
          state.draft.reconcile();
        }
      }
      announce(messages.added(action.count));
    } else if (operation.draft === state.draft.read()) {
      state.replaceDraft(action.text, action.paste);
    }
  });

  function accept(text: string, paste?: DraftPaste): void {
    const node = state.editor.current;
    if (!node || !isEditable(node) || loading || state.isComposing()) {
      return;
    }
    state.settleReset();
    const values = state.list.read();
    const result = parseBatch(text, values, { max, messages, normalize: normalizeTag, validate });
    if (result.kind === 'empty') {
      if (paste) {
        setFeedback(null);
        state.replaceDraft(text, paste);
      }
    } else if (result.kind === 'reject') {
      setFeedback({ text: result.reason, reason: 'batch', draft: text, values, max });
      announce(result.reason);
      state.replaceDraft(text, paste);
    } else {
      propose([...values, ...result.additions], {
        kind: 'add',
        text,
        count: result.additions.length,
        paste,
      });
    }
  }

  function remove(tag: string, pointer: boolean): void {
    const node = state.editor.current;
    if (!node || !isEditable(node) || loading) {
      return;
    }
    state.settleReset();
    const current = state.list.read();
    if (current.includes(tag)) {
      propose(
        current.filter((item) => item !== tag),
        { kind: 'remove', tag, pointer },
      );
    }
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>): void {
    onKeyDown?.(event);
    if (event.defaultPrevented || state.isComposing() || isModifiedTagKey(event)) {
      return;
    }
    if (editable && event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) {
        accept(event.currentTarget.value);
      }
    } else {
      onEditorKey(event);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>): void {
    nativePaste.current = null;
    onPaste?.(event);
    if (
      event.defaultPrevented ||
      loading ||
      state.isComposing() ||
      !isEditable(event.currentTarget)
    ) {
      return;
    }
    const text = draftText(event.clipboardData.getData('text/plain'));
    if (!text.includes('\n')) {
      return;
    }
    const {
      value: current,
      selectionStart,
      selectionEnd,
      selectionDirection,
    } = event.currentTarget;
    if (event.nativeEvent.isTrusted) {
      // Let the browser insert the text so a retained batch keeps native undo.
      nativePaste.current = {
        start: selectionStart,
        end: selectionEnd,
        direction: selectionDirection,
      };
    } else {
      event.preventDefault();
      accept(current.slice(0, selectionStart) + text + current.slice(selectionEnd), {
        caret: selectionStart + text.length,
      });
    }
  }

  function handleInput(event: ReactInputEvent<HTMLTextAreaElement>): void {
    const { currentTarget: node, nativeEvent } = event;
    const before = nativePaste.current;
    nativePaste.current = null;
    if (!isEditable(node)) {
      onInput?.(event);
      return;
    }
    const text = state.prepareInput(node, nativeEvent);
    if (text === undefined) {
      return;
    }
    onInput?.(event);
    if (
      before &&
      !event.defaultPrevented &&
      !loading &&
      !state.isComposing() &&
      nativeEvent.isTrusted &&
      nativeEvent.inputType === 'insertFromPaste'
    ) {
      // The native input is handled as one acceptance attempt. Its React
      // change event must not also deliver the draft as a regular edit.
      routedPasteInput.current = nativeEvent;
      pending.current = null;
      accept(text, { caret: node.selectionStart, nativeSelection: before });
    }
  }

  const editorProps = Object.fromEntries(
    Object.entries(nativeProps).filter(
      ([key]) => !key.startsWith('data-') && !blockedEditorProps.has(key.toLowerCase()),
    ),
  );

  const rootData = pickConsumerDataAttributes(nativeProps, 'data-unica-');
  delete rootData['data-preview'];

  return (
    <div
      {...rootData}
      className={cx('unica-tags-input', className)}
      dir={dir}
      lang={lang}
      hidden={hidden}
      inert={inert}
      style={style}
      onBlur={trackBlur}
    >
      <div
        ref={shell}
        className="unica-tags-input-shell"
        data-unica-tag-layout="field"
        data-unica-tags-input-size={size}
        data-unica-tags-input-status={effectiveStatus}
        data-unica-tags-input-variant={variant}
        data-unica-tags-input-disabled={dataFlag(state.disabled)}
        data-unica-tags-input-readonly={dataFlag(readOnly)}
        data-unica-native-context-region=""
        onClick={(event) => {
          const editor = state.editor.current;
          if (
            editor &&
            !state.disabled &&
            (event.target === event.currentTarget || event.target === editor.parentElement)
          ) {
            focusEditor();
          }
        }}
      >
        {!readOnly &&
          tags.map((tag) => (
            <TagView
              key={tag}
              props={{
                children: <bdi>{tag}</bdi>,
                textValue: tag,
                size,
                disabled: state.disabled,
                removeLabel: messages.removeLabel(tag),
                removeRef: (node) => keepRemove(tag, node),
                removeTabIndex: -1,
                onRemove: () => remove(tag, false),
                onKeyDown: (event) => onTagKey(event, tag, () => remove(tag, false)),
              }}
              onRemoveFocus={(event) => onRemoveFocus(tag, event.currentTarget)}
              onRemovePointer={() => remove(tag, true)}
              removalPaused={loading}
            />
          ))}
        <div
          className="unica-tags-input-tail"
          data-unica-tags-input-expanded={dataFlag(layout.expanded)}
        >
          <textarea
            {...editorProps}
            className="unica-tags-input-editor unica-scrollbar"
            ref={editorRef}
            id={editorId}
            form={form}
            rows={1}
            disabled={disabled}
            readOnly={readOnly}
            placeholder={readOnly ? messages.emptyReadOnly : (placeholder ?? messages.placeholder)}
            defaultValue={state.defaultText}
            aria-required={editable && required ? true : undefined}
            aria-invalid={effectiveStatus === 'danger' || undefined}
            aria-busy={loading || undefined}
            aria-describedby={idRefs(
              fieldDescription(field, describedBy, state.disabled || reason !== undefined),
              reason !== undefined || showsLocalFeedback ? errorId : undefined,
              max !== undefined ? capacityId : undefined,
            )}
            onKeyDown={handleKey}
            onPaste={handlePaste}
            onInput={handleInput}
            onChange={(event) => {
              const routed = routedPasteInput.current === event.nativeEvent;
              routedPasteInput.current = null;
              if (routed) {
                return;
              }
              const node = event.currentTarget;
              if (isEditable(node)) {
                const next = state.prepareInput(node, event.nativeEvent);
                if (next !== undefined) {
                  pending.current = null;
                  setFeedback(null);
                  state.draft.propose(next, node);
                  layout.measure();
                }
              }
            }}
            onCompositionStart={(event) => {
              state.startComposition(event.currentTarget);
              onCompositionStart?.(event);
            }}
            onCompositionEnd={(event) => {
              state.finishComposition(event.currentTarget);
              onCompositionEnd?.(event);
            }}
            onBlur={(event) => {
              state.finishComposition(event.currentTarget);
              onBlur?.(event);
            }}
          />
          {editable && (
            <button
              ref={add}
              className="unica-tags-input-add"
              type="button"
              aria-label={
                addLabel.toLowerCase().includes(messages.add.toLowerCase())
                  ? addLabel
                  : `${messages.add} — ${addLabel}`
              }
              aria-controls={editorId}
              aria-disabled={loading || undefined}
              data-unica-tags-input-loading={dataFlag(loading)}
              disabled={!loading && !canAdd && !addFocused}
              tabIndex={loading || !canAdd ? -1 : undefined}
              onFocus={onAddFocus}
              onPointerDown={(event) => {
                if (loading) {
                  event.preventDefault();
                }
              }}
              onKeyDown={(event) => {
                if ((event.key === 'Enter' || event.key === ' ') && (event.repeat || loading)) {
                  event.preventDefault();
                }
              }}
              onClick={() => {
                const node = state.editor.current;
                if (node && !loading && isEditable(node) && canAdd) {
                  const origin = active();
                  accept(node.value);
                  if (stillOwns(origin)) {
                    focusEditor();
                  }
                }
              }}
            >
              <span className="unica-tags-input-add-content">
                <span className="unica-tags-input-add-text">{messages.add}</span>
                {loading && <Spinner className="unica-tags-input-spinner" size="s" />}
              </span>
            </button>
          )}
        </div>
        {state.carriers}
      </div>
      {showsLocalFeedback && (
        <FormFieldFeedback id={errorId} status={effectiveStatus}>
          {reason !== undefined ? <bdi>{reason}</bdi> : undefined}
        </FormFieldFeedback>
      )}
      {max !== undefined && (
        <div className="unica-tags-input-capacity" id={capacityId}>
          {atCapacity && editable && (
            <bdi>{max === 0 ? messages.limitReached : messages.atCapacity(tags.length, max)}</bdi>
          )}
          <bdi dir="ltr">
            {tags.length} / {max}
          </bdi>
        </div>
      )}
      {readOnly && draft && (
        <div className="unica-tags-input-retained" role="group" aria-labelledby={retainedId}>
          <span id={retainedId}>{messages.unaddedDraft}</span>
          <bdi>{draft}</bdi>
        </div>
      )}
      <span className="unica-visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement && <span key={announcement.sequence}>{announcement.text}</span>}
      </span>
    </div>
  );
}
