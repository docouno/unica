import { useCallback, useMemo, useRef, useState } from 'react';
import type { Ref, RefObject } from 'react';
import { writeInputValue } from '../../core/forms/carriers.js';
import { observeFieldInput } from '../../core/forms/observeFieldInput.js';
import { useFormValue } from '../../core/forms/useFormValue.js';
import { useNativeComposition } from '../../core/forms/useNativeComposition.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { canFocusInput } from '../Input/InputFrame.js';
import type { EditablePickerFieldProps } from './types.js';

interface PickerEditorOptions {
  readonly input: RefObject<HTMLInputElement | null>;
  readonly editorRef: Ref<HTMLInputElement> | undefined;
  readonly resetWitness: RefObject<HTMLSelectElement | null> | undefined;
  readonly text: string;
  readonly resetText: string;
  readonly readOnly: boolean | undefined;
  readonly onEdit: (text: string) => void;
  readonly onReset: () => void;
  readonly onCompositionStart: EditablePickerFieldProps['onCompositionStart'];
  readonly onCompositionEnd: EditablePickerFieldProps['onCompositionEnd'];
  readonly onInputCapture: EditablePickerFieldProps['onInputCapture'];
  readonly onInput: EditablePickerFieldProps['onInput'];
  readonly onBlur: EditablePickerFieldProps['onBlur'];
  readonly onLeave: () => void;
}

interface PickerEditor {
  readonly ref: Ref<HTMLInputElement>;
  readonly nativeDisabled: boolean;
  readonly composing: boolean;
  readonly isComposing: () => boolean;
  readonly settleReset: () => void;
  readonly events: Pick<
    React.ComponentPropsWithRef<'input'>,
    'onCompositionStart' | 'onCompositionEnd' | 'onInputCapture' | 'onInput' | 'onChange' | 'onBlur'
  >;
}

export function usePickerEditor({
  input,
  editorRef,
  resetWitness,
  text,
  resetText,
  readOnly,
  onEdit,
  onReset,
  onCompositionStart,
  onCompositionEnd,
  onInputCapture,
  onInput,
  onBlur,
  onLeave,
}: PickerEditorOptions): PickerEditor {
  const [nativeDisabled, setNativeDisabled] = useState(false);
  const [composing, setComposing] = useState(false);
  const handledInputs = useRef(new WeakSet<Event>());
  const canceledInputs = useRef(new WeakSet<Event>());
  const settlingNativeEdit = useRef(false);
  const startingText = useRef('');
  const compositionEdit = useRef<'none' | 'accepted' | 'vetoed'>('none');
  const composition = useNativeComposition(input);
  const resetWrite = useRef(false);
  const observe = useCallback((node: HTMLInputElement | null) => {
    if (node) {
      return observeFieldInput(node, {
        focusAttribute: 'data-unica-input-focus',
        onChange: () => setNativeDisabled(node.matches(':disabled')),
      });
    }
  }, []);
  const mergedRef = useMemo(
    () => mergeRefs(input, observe, editorRef),
    [input, observe, editorRef],
  );

  const form = useFormValue({
    value: text,
    defaultValue: resetText,
    commitMode: 'deferred',
    getControls: () => [input.current, resetWitness?.current ?? null],
    trackResetEdits: true,
    shouldWrite: () => !settlingNativeEdit.current && !composition.isActive(),
    beforeReset() {
      resetWrite.current = true;
      composition.cancel();
      setComposing(false);
    },
    onReset() {
      resetWrite.current = false;
      onReset();
    },
    writeDeps: [resetText],
    readOnly,
    onChange: onEdit,
    write(next, { force }) {
      const node = input.current;
      if (node) {
        writeInputValue(node, resetWrite.current ? resetText : next, { force });
      }
    },
  });

  function settleBeforeEdit(editor: HTMLInputElement, native: Event): void {
    // The browser already applied the edit. A pending reset must restore
    // authority without overwriting the new DOM value or caret.
    settlingNativeEdit.current = true;
    try {
      form.settleReset(native.isTrusted ? editor : undefined);
    } finally {
      settlingNativeEdit.current = false;
    }
  }

  function processEdit(editor: HTMLInputElement, native: Event, canceled: boolean): void {
    if (input.current !== editor) {
      return;
    }
    if (composition.isActive()) {
      compositionEdit.current = canceled ? 'vetoed' : 'accepted';
      return;
    }
    if (
      canceled ||
      (native as InputEvent).isComposing ||
      editor.readOnly ||
      !canFocusInput(editor)
    ) {
      form.reconcile();
      return;
    }
    form.propose(editor.value, editor);
  }

  function completeComposition(node: HTMLInputElement, committed?: boolean): void {
    composition.finish(node, () => {
      setComposing(false);
      const next = node.value;
      const edit = compositionEdit.current;
      const changed = next !== startingText.current || (committed === true && edit === 'accepted');
      if (
        committed !== false &&
        edit !== 'vetoed' &&
        changed &&
        !node.readOnly &&
        canFocusInput(node)
      ) {
        form.propose(next, node);
      } else {
        form.reconcile();
      }
    });
  }

  return {
    ref: mergedRef,
    nativeDisabled,
    composing,
    isComposing: composition.isActive,
    settleReset: form.settleReset,
    events: {
      onInputCapture(event) {
        settleBeforeEdit(event.currentTarget, event.nativeEvent);
        onInputCapture?.(event);
        if (event.defaultPrevented) {
          canceledInputs.current.add(event.nativeEvent);
        }
      },
      onInput(event) {
        const native = event.nativeEvent;
        handledInputs.current.add(native);
        onInput?.(event);
        // React can skip onChange when a native edit restores the previous
        // tracked value immediately after reset.
        processEdit(
          event.currentTarget,
          native,
          event.defaultPrevented || canceledInputs.current.has(native),
        );
      },
      onChange(event) {
        if (!handledInputs.current.has(event.nativeEvent)) {
          settleBeforeEdit(event.currentTarget, event.nativeEvent);
          processEdit(event.currentTarget, event.nativeEvent, event.defaultPrevented);
        }
      },
      onCompositionStart(event) {
        form.settleReset();
        startingText.current = event.currentTarget.value;
        compositionEdit.current = 'none';
        composition.start(event.currentTarget);
        setComposing(true);
        onCompositionStart?.(event);
      },
      onCompositionEnd(event) {
        onCompositionEnd?.(event);
        completeComposition(
          event.currentTarget,
          event.defaultPrevented ? false : event.data !== '' || undefined,
        );
      },
      onBlur(event) {
        onBlur?.(event);
        completeComposition(event.currentTarget);
        onLeave();
      },
    },
  };
}
