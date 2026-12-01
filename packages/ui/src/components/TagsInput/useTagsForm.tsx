import { useCallback, useImperativeHandle, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactElement, Ref } from 'react';
import { getDeepActiveElement, matchesSafe } from '../../core/dom.js';
import { FormSelect, writeSelectValue, writeTextareaValue } from '../../core/forms/carriers.js';
import { observeControlPath } from '../../core/forms/observeControlPath.js';
import { useFormValue } from '../../core/forms/useFormValue.js';
import type { FormValueState } from '../../core/forms/useFormValue.js';
import { useNativeComposition } from '../../core/forms/useNativeComposition.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import type { TagsInputProps } from './types.js';
import { acceptedTags, draftText, emptyTags, sameTags } from './values.js';

const guardOptions = [{ value: 'ready', label: '', disabled: true }];
const subscribeToSnapshot = (): (() => void) => () => {};
const clientSnapshot = (): boolean => true;
const serverSnapshot = (): boolean => false;

type AuthorityProps = Pick<
  TagsInputProps,
  | 'value'
  | 'defaultValue'
  | 'inputValue'
  | 'defaultInputValue'
  | 'onValueChange'
  | 'onInputValueChange'
>;

interface TagsFormOptions extends AuthorityProps {
  readonly ref: Ref<HTMLTextAreaElement> | undefined;
  readonly name: string | undefined;
  readonly form: string | undefined;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly required: boolean;
  readonly onReset: () => void;
  readonly onInvalid: () => void;
}

export interface EditorSelection {
  readonly start: number;
  readonly end: number;
  readonly direction?: HTMLTextAreaElement['selectionDirection'] | undefined;
}

export interface DraftPaste {
  readonly caret: number;
  readonly nativeSelection?: EditorSelection | undefined;
}

interface PasteSelection {
  readonly before: EditorSelection;
  readonly after: EditorSelection;
  readonly proposed: string;
}

function writeGuard(
  option: HTMLOptionElement | undefined,
  defaultDraft: string,
  liveDraft: string,
): void {
  if (option) {
    const defaultSelected = defaultDraft.trim() === '';
    const selected = liveDraft.trim() === '';
    if (option.defaultSelected !== defaultSelected) {
      option.defaultSelected = defaultSelected;
    }
    if (option.selected !== selected) {
      option.selected = selected;
    }
  }
}

interface TagsForm {
  readonly editor: React.RefObject<HTMLTextAreaElement | null>;
  readonly list: FormValueState<readonly string[]>;
  readonly draft: FormValueState<string>;
  readonly disabled: boolean;
  readonly defaultText: string | undefined;
  readonly carriers: ReactElement;
  readonly isComposing: () => boolean;
  readonly startComposition: (node: HTMLTextAreaElement) => void;
  readonly finishComposition: (node: HTMLTextAreaElement) => void;
  readonly prepareInput: (node: HTMLTextAreaElement, event: Event) => string | undefined;
  readonly replaceDraft: (text: string, paste?: DraftPaste) => void;
  readonly settleReset: () => void;
  readonly formOwner: () => HTMLFormElement | null;
}

export function useTagsForm({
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
  onReset,
  onInvalid,
}: TagsFormOptions): TagsForm {
  const editor = useRef<HTMLTextAreaElement>(null);
  const guard = useRef<HTMLSelectElement>(null);
  const carrier = useRef<HTMLSelectElement>(null);
  const selection = useRef<PasteSelection | null>(null);
  const ready = useRef(false);
  const composing = useRef(false);
  const cancelledComposition = useRef(false);
  const [nativeDisabled, setNativeDisabled] = useState(false);
  const hasClientSnapshot = useSyncExternalStore(
    subscribeToSnapshot,
    clientSnapshot,
    serverSnapshot,
  );
  const hydrating = !hasClientSnapshot && typeof document !== 'undefined';
  const composition = useNativeComposition(editor);
  const list = useFormValue({
    value: value === undefined ? undefined : acceptedTags(value),
    defaultValue: defaultValue === undefined ? emptyTags : acceptedTags(defaultValue),
    getControl: () => carrier.current,
    writeDeps: [name, form],
    readOnly,
    onReset,
    isEqual: sameTags,
    onChange: onValueChange && ((next) => onValueChange([...next])),
    write(next, context) {
      if (carrier.current) {
        writeSelectValue(carrier.current, next, [], context);
      }
    },
  });

  const [initialDraft] = useState(() => draftText(defaultInputValue ?? ''));
  const controlled = inputValue !== undefined;
  const projection = readOnly ? list.value.join('\n') : undefined;
  const draft = useFormValue({
    value: controlled ? draftText(inputValue) : undefined,
    defaultValue: initialDraft,
    // The guard still witnesses a native reset if an input event has already
    // replaced the textarea's default in the same task.
    getControls: () => [editor.current, guard.current],
    readInitialValue: () =>
      !readOnly && hydrating ? (editor.current?.value ?? initialDraft) : initialDraft,
    writeDeps: [form, projection, readOnly],
    readOnly,
    commitMode: 'deferred',
    beforeReset() {
      selection.current = null;
      if (composition.isActive()) {
        cancelledComposition.current = true;
      }
      composing.current = false;
      composition.cancel();
    },
    onReset,
    onChange: onInputValueChange,
    write(next, context) {
      const node = editor.current;
      const defaultDraft = context.controlled ? next : context.defaultValue;
      const liveComposition = context.controlled && !readOnly && composition.isActive();
      if (node) {
        const visible = readOnly ? list.read().join('\n') : next;
        const baseline = readOnly ? visible : defaultDraft;
        if (!liveComposition) {
          writeTextareaValue(node, visible, { force: context.force });
        }
        // A confirmed owner update changes the reset baseline even during preedit.
        if (node.defaultValue !== baseline) {
          node.defaultValue = baseline;
        }
        if (selection.current) {
          const { after, before, proposed } = selection.current;
          selection.current = null;
          const restored = next === proposed ? after : before;
          if (!readOnly) {
            node.setSelectionRange(restored.start, restored.end, restored.direction);
          }
        }
      }
      writeGuard(
        guard.current?.options[0],
        defaultDraft,
        liveComposition ? (node?.value ?? next) : next,
      );
    },
  });

  const settleReset = (): void => {
    list.settleReset();
    draft.settleReset();
  };
  const syncLiveGuard = (text: string): void => {
    writeGuard(
      guard.current?.options[0],
      draft.controlled ? draft.read() : draft.defaultValue,
      text,
    );
  };
  const prepareInput = (node: HTMLTextAreaElement, event: Event): string | undefined => {
    const text = node.value;
    const { selectionStart, selectionEnd, selectionDirection } = node;
    list.settleReset();
    draft.settleReset(node);
    if (cancelledComposition.current) {
      const { isComposing, inputType } = event as InputEvent;
      if (
        isComposing ||
        inputType === 'insertCompositionText' ||
        inputType === 'insertFromComposition'
      ) {
        draft.repair();
        return undefined;
      }
      cancelledComposition.current = false;
    }
    if (node.value !== text) {
      writeTextareaValue(node, text);
      node.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
    }
    syncLiveGuard(text);
    return text;
  };
  const replaceDraft = (text: string, paste?: DraftPaste): void => {
    const node = editor.current;
    if (!node || (paste?.nativeSelection && node.value !== text)) {
      return;
    }
    if (text === draft.read()) {
      if (paste && !paste.nativeSelection) {
        node.setSelectionRange(paste.caret, paste.caret);
      }
      return;
    }
    if (paste) {
      const { caret, nativeSelection } = paste;
      if (draft.controlled) {
        selection.current = {
          before: nativeSelection ?? {
            start: node.selectionStart,
            end: node.selectionEnd,
            direction: node.selectionDirection,
          },
          after: { start: caret, end: caret },
          proposed: text,
        };
      }
      if (!nativeSelection) {
        writeTextareaValue(node, text);
        node.setSelectionRange(caret, caret);
        syncLiveGuard(text);
      }
    }
    draft.propose(text, node);
  };

  useIsoLayoutEffect(() => {
    const node = editor.current;
    if (!node) {
      return;
    }
    ready.current = true;
    if (getDeepActiveElement(node.ownerDocument) === guard.current) {
      node.focus({ preventScroll: true });
    }
    const stop = observeControlPath(node, () => setNativeDisabled(matchesSafe(node, ':disabled')));
    return () => {
      ready.current = false;
      stop();
    };
  }, []);
  useImperativeHandle(ref, () => editor.current!, []);

  const reportInvalid = (): void => {
    if (ready.current) {
      onInvalid();
    }
  };
  const focusEditor = useCallback(() => editor.current, []);
  const [serverText] = useState(() => projection ?? draft.value);
  return {
    editor,
    list,
    draft,
    disabled: disabled || nativeDisabled,
    defaultText: hasClientSnapshot
      ? undefined
      : hydrating && !controlled && !readOnly
        ? ''
        : serverText,
    carriers: (
      <>
        <FormSelect
          ref={guard}
          form={form}
          required
          disabled={disabled || readOnly}
          multiple
          initialValue={emptyTags}
          initialOptions={guardOptions}
          getFocusTarget={focusEditor}
          onInvalid={reportInvalid}
        />
        <FormSelect
          ref={carrier}
          name={name}
          form={form}
          required={required && !readOnly}
          disabled={disabled}
          multiple
          initialValue={list.value}
          getFocusTarget={focusEditor}
          onChange={list.repair}
          onInvalid={reportInvalid}
        />
      </>
    ),
    isComposing: () => composing.current,
    startComposition(node) {
      composing.current = true;
      cancelledComposition.current = false;
      composition.start(node);
    },
    finishComposition(node) {
      composing.current = false;
      composition.finish(node, draft.reconcile);
    },
    prepareInput,
    replaceDraft,
    settleReset,
    formOwner: () => editor.current?.form ?? null,
  };
}
