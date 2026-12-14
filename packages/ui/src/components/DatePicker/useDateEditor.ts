import { useCallback, useInsertionEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { isInertElement } from '../../core/dom.js';
import { writeInputValue, writeSelectValue } from '../../core/forms/carriers.js';
import { useNativeComposition } from '../../core/forms/useNativeComposition.js';
import { useStateAuthority } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { answerKey, equalAnswer } from '../Calendar/civil-date.js';
import type { DateAnswer, DateMode } from '../Calendar/civil-date.js';
import { formatAnswer, parseAnswer } from '../Calendar/date-model.js';
import type { DateModel, ParsedAnswer } from '../Calendar/date-model.js';
import type { DateParser } from '../Calendar/locale.js';

type InputRef = RefObject<HTMLInputElement | null>;
type SelectRef = RefObject<HTMLSelectElement | null>;

interface DateEditorOptions {
  readonly input: InputRef;
  readonly syncSizer: (node: HTMLInputElement) => void;
  readonly from: SelectRef;
  readonly to: SelectRef;
  readonly model: DateModel;
  readonly mode: DateMode;
  readonly initialParser: DateParser;
  readonly value: DateAnswer | undefined;
  readonly defaultValue: DateAnswer;
  readonly onValueChange: ((next: DateAnswer) => void) | undefined;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly required: boolean;
}

interface Draft {
  readonly text: string;
  readonly locale: DateParser;
  readonly showIssue: boolean;
  readonly rejected: boolean;
  readonly proposed?: DateAnswer | undefined;
}

interface EditorDisplay {
  readonly issue: string | null;
  readonly hasText: boolean;
}

interface CompositionEnd {
  readonly data: string;
  readonly text: string | undefined;
}

interface RetiredComposition {
  readonly preedit: string | undefined;
  end: CompositionEnd | null;
  cleanup: (() => void) | undefined;
}

interface EditorView {
  readonly value: DateAnswer;
  readonly payload: DateAnswer;
  readonly resetText: string;
  readonly visibleIssue: string | null;
  readonly hasText: boolean;
  readonly resetKey: number;
  readonly edit: (input: HTMLInputElement, event: Event) => void;
  readonly normalize: (allowConfirmation?: boolean) => void;
  readonly markInvalid: () => void;
  readonly select: (value: DateAnswer) => boolean;
  readonly onReset: () => void;
  readonly isComposing: () => boolean;
  readonly startComposition: (input: HTMLInputElement) => void;
  readonly endComposition: (input: HTMLInputElement, data: string) => void;
}

function datePart(value: DateAnswer, part: 0 | 1): string | null {
  if (typeof value === 'string') {
    return part === 0 ? value : null;
  }
  return value?.[part] ?? null;
}

function valueIssue(value: DateAnswer, options: DateEditorOptions): string | null {
  if (value === null && options.required) {
    return options.mode === 'single'
      ? options.model.messages.requiredDate
      : options.model.messages.requiredRange;
  }
  return options.model.rules.answerIssue(value);
}

function inspect(draft: Draft, options: DateEditorOptions): ParsedAnswer {
  const { messages, rules } = options.model;
  const parsed = parseAnswer(draft.text, options.mode, draft.locale, messages);
  if ('error' in parsed) {
    return parsed;
  }
  const issue = rules.answerIssue(parsed.answer);
  return issue === null ? parsed : { error: issue };
}

function validTransport(value: DateAnswer, options: DateEditorOptions): DateAnswer {
  return options.model.rules.answerIssue(value) === null ? value : null;
}

export function useDateEditor(options: DateEditorOptions): EditorView {
  const { input, from, to, value, defaultValue, onValueChange, model } = options;
  const controlled = value !== undefined;
  const [initial] = useState(() => defaultValue);
  const [answer, authority] = useStateAuthority({
    value,
    defaultValue: initial,
    onChange: onValueChange,
    isEqual: equalAnswer,
  });
  const [display, setDisplay] = useState<EditorDisplay>(() => ({
    issue: model.rules.answerIssue(answer),
    hasText: answer !== null,
  }));
  const [resetKey, setResetKey] = useState(0);
  const draft = useRef<Draft | null>(null);
  const current = useRef(options);
  const accepted = useRef(answerKey(answer));
  const attached = useRef<HTMLInputElement | null>(null);
  const lastInputEvent = useRef<Event | null>(null);
  const showEmptyIssue = useRef(false);
  const composing = useNativeComposition(input);
  const endingComposition = useRef<CompositionEnd | null>(null);
  const retiredComposition = useRef<RetiredComposition | null>(null);

  useInsertionEffect(() => {
    current.current = options;
  });

  function resetValue(value: DateAnswer): DateAnswer {
    return current.current.value === undefined ? initial : value;
  }

  function setDisplayState(issue: string | null, text: string): void {
    const hasText = text !== '';
    setDisplay((previous) =>
      previous.issue === issue && previous.hasText === hasText ? previous : { issue, hasText },
    );
  }

  function syncForm(
    value: DateAnswer,
    payload: DateAnswer,
    issue: string | null,
    text: string,
    visible: boolean,
  ): void {
    const config = current.current;
    const reset = resetValue(value);
    const resetPayload = validTransport(reset, config);
    const editor = input.current;
    if (editor) {
      writeInputValue(editor, config.disabled ? formatAnswer(value, config.model.locale) : text);
      const resetText = formatAnswer(reset, config.model.locale);
      if (editor.defaultValue !== resetText) {
        editor.defaultValue = resetText;
      }
      config.syncSizer(editor);
      editor.setCustomValidity(issue === null ? '' : issue || 'Invalid date.');
    }
    const writeCarrier = (carrier: SelectRef, index: 0 | 1): void => {
      if (carrier.current) {
        writeSelectValue(carrier.current, datePart(payload, index), [], {
          defaultValue: datePart(resetPayload, index),
          controlled: false,
        });
      }
    };
    writeCarrier(from, 0);
    writeCarrier(to, 1);
    setDisplayState(
      visible && !config.disabled ? issue : null,
      config.disabled ? formatAnswer(value, config.model.locale) : text,
    );
  }

  function writeClean(value: DateAnswer, visible = false): void {
    const config = current.current;
    const intrinsicIssue = config.model.rules.answerIssue(value);
    syncForm(
      value,
      validTransport(value, config),
      intrinsicIssue ?? valueIssue(value, config),
      formatAnswer(value, config.model.locale),
      intrinsicIssue !== null || visible,
    );
  }

  function needsConfirmation(next: DateAnswer, value: DateAnswer, edit: Draft): boolean {
    return edit.rejected && !equalAnswer(next, value);
  }

  function writeDraft(value: DateAnswer, edit: Draft): void {
    const config = current.current;
    const composingNow = composing.isActive();
    const result = composingNow ? null : inspect(edit, config);
    let issue: string | null = null;
    let blocked = composingNow;
    let confirmation = false;
    if (result && 'error' in result) {
      draft.current = edit.rejected ? edit : { ...edit, rejected: true };
      issue = result.error;
      blocked = true;
    } else if (result) {
      confirmation = needsConfirmation(result.answer, value, edit);
      blocked = confirmation;
      issue = confirmation
        ? config.mode === 'single'
          ? config.model.messages.confirmDate
          : config.model.messages.confirmRange
        : valueIssue(result.answer, config);
    }
    if (composingNow) {
      // An IME preedit cannot be submitted, but it does not replace visible feedback.
      issue =
        config.mode === 'single'
          ? config.model.messages.requiredDate
          : config.model.messages.requiredRange;
    }
    const acceptedConflict = !composingNow && config.model.rules.answerIssue(value) !== null;
    syncForm(
      value,
      blocked ? null : validTransport(value, config),
      issue,
      edit.text,
      !composingNow && (edit.showIssue || confirmation || acceptedConflict),
    );
  }

  function retireComposition(): void {
    if (composing.isActive()) {
      retiredComposition.current?.cleanup?.();
      const retired: RetiredComposition = {
        preedit: draft.current?.text,
        end: endingComposition.current,
        cleanup: undefined,
      };
      retiredComposition.current = retired;
      if (retired.end && input.current) {
        expireRetiredComposition(input.current, retired);
      }
      composing.cancel();
    }
  }

  function expireRetiredComposition(editor: HTMLInputElement, retired: RetiredComposition): void {
    const view = editor.ownerDocument.defaultView;
    const timeout = view?.setTimeout(() => {
      if (retiredComposition.current === retired) {
        retiredComposition.current = null;
      }
    }, 0);
    retired.cleanup = () => view?.clearTimeout(timeout);
  }

  function accept(next: DateAnswer, keepDraft: Draft | null, showEmpty = false): void {
    draft.current = keepDraft;
    showEmptyIssue.current = showEmpty;
    const write = (value: DateAnswer): void => {
      accepted.current = answerKey(value);
      if (keepDraft) {
        writeDraft(value, keepDraft);
      } else {
        writeClean(value, showEmpty);
      }
    };
    if (equalAnswer(authority.read(), next)) {
      write(authority.read());
    } else {
      authority.propose(next, write);
    }
    if (keepDraft && current.current.value !== undefined) {
      queueMicrotask(() => {
        if (input.current && draft.current === keepDraft && !equalAnswer(authority.read(), next)) {
          draft.current = null;
          writeClean(authority.read(), showEmpty);
        }
      });
    }
  }

  function editText(
    text: string,
    showIssue: boolean,
    normalize: boolean,
    initialParser?: DateParser,
  ): void {
    const config = current.current;
    const previous = draft.current;
    const edit = {
      text,
      locale: previous?.locale ?? initialParser ?? config.model.locale,
      showIssue,
      rejected: false,
    };
    if (composing.isActive()) {
      draft.current = edit;
      writeDraft(authority.read(), edit);
      return;
    }
    const result = inspect(edit, config);
    if ('error' in result) {
      const invalid = { ...edit, rejected: true };
      draft.current = invalid;
      writeDraft(authority.read(), invalid);
      return;
    }
    accept(result.answer, normalize ? null : { ...edit, proposed: result.answer }, showIssue);
  }

  function editable(editor: HTMLInputElement): boolean {
    return !editor.readOnly && !editor.matches(':disabled') && !isInertElement(editor);
  }

  const normalize = (allowConfirmation = true): void => {
    const editor = input.current;
    if (!editor || composing.isActive() || !editable(editor)) {
      return;
    }
    if (draft.current) {
      const result = inspect(draft.current, current.current);
      if (
        !allowConfirmation &&
        'answer' in result &&
        needsConfirmation(result.answer, authority.read(), draft.current)
      ) {
        return;
      }
      editText(editor.value, true, true);
    } else {
      showEmptyIssue.current = true;
      writeClean(authority.read(), true);
    }
  };

  const reset = (): void => {
    retireComposition();
    draft.current = null;
    showEmptyIssue.current = false;
    authority.restore(initial, (value) => {
      accepted.current = answerKey(value);
      writeClean(value);
    });
    setResetKey((key) => key + 1);
  };
  const latestReset = useRef(reset);
  useInsertionEffect(() => {
    latestReset.current = reset;
  });
  const onReset = useCallback(() => latestReset.current(), []);

  useIsoLayoutEffect(() => {
    return () => retiredComposition.current?.cleanup?.();
  }, []);

  useIsoLayoutEffect(() => {
    const editor = input.current;
    if (!editor) {
      return;
    }
    if (attached.current !== editor) {
      attached.current = editor;
      if (editor.value !== editor.defaultValue && editable(editor)) {
        // The browser may already have accepted typing or autofill during hydration.
        editText(editor.value, false, false, options.initialParser);
        return;
      }
    }

    const key = answerKey(answer);
    const activeDraft = draft.current;
    const valueChanged = accepted.current !== key;
    accepted.current = key;
    const interrupted = composing.isActive() && (!editable(editor) || valueChanged);
    if (
      interrupted ||
      (valueChanged &&
        (activeDraft?.proposed === undefined || !equalAnswer(activeDraft.proposed, answer)))
    ) {
      retireComposition();
      draft.current = null;
      showEmptyIssue.current = false;
    }
    if (draft.current) {
      writeDraft(answer, draft.current);
    } else {
      writeClean(answer, showEmptyIssue.current);
    }
  });

  return {
    value: answer,
    payload: validTransport(answer, options),
    resetText: formatAnswer(controlled ? answer : initial, model.locale),
    visibleIssue: options.disabled ? null : display.issue,
    hasText: display.hasText,
    resetKey,
    edit(editor, event) {
      if (lastInputEvent.current === event) {
        return;
      }
      lastInputEvent.current = event;
      const oldComposition = retiredComposition.current;
      if (oldComposition) {
        const nativeInput = event as InputEvent;
        const { inputType, isComposing, data } = nativeInput;
        const end = oldComposition.end;
        // Some engines deliver the end as a plain insertText. An unrelated edit can arrive first.
        const finalText =
          end &&
          (!inputType || inputType === 'insertText') &&
          (editor.value === end.text || (end.data !== '' && data === end.data));
        if (finalText || isComposing || inputType?.includes('Composition')) {
          if (!isComposing && end) {
            oldComposition.cleanup?.();
            retiredComposition.current = null;
          }
          if (draft.current) {
            writeDraft(authority.read(), draft.current);
          } else {
            writeClean(authority.read(), showEmptyIssue.current);
          }
          return;
        }
      }
      if (!editable(editor)) {
        if (draft.current && !editor.matches(':disabled')) {
          writeDraft(authority.read(), draft.current);
        } else {
          writeClean(authority.read(), showEmptyIssue.current);
        }
        return;
      }
      showEmptyIssue.current = false;
      editText(editor.value, false, false);
    },
    normalize,
    markInvalid() {
      if (composing.isActive()) {
        return;
      }
      if (draft.current) {
        draft.current = { ...draft.current, showIssue: true };
        writeDraft(authority.read(), draft.current);
      } else {
        showEmptyIssue.current = true;
        writeClean(authority.read(), true);
      }
    },
    select(next) {
      const editor = input.current;
      if (
        !editor ||
        !editable(editor) ||
        composing.isActive() ||
        current.current.model.rules.answerIssue(next) !== null
      ) {
        return false;
      }
      accept(next, null, next === null);
      return true;
    },
    onReset,
    isComposing: composing.isActive,
    startComposition(editor) {
      retiredComposition.current?.cleanup?.();
      retiredComposition.current = null;
      endingComposition.current = null;
      composing.start(editor);
      const frozen = draft.current?.locale ?? model.locale;
      const edit = { text: editor.value, locale: frozen, showIssue: false, rejected: false };
      draft.current = edit;
      writeDraft(authority.read(), edit);
    },
    endComposition(editor, data) {
      const oldComposition = retiredComposition.current;
      if (oldComposition) {
        oldComposition.end = { data, text: oldComposition.preedit };
        oldComposition.cleanup?.();
        expireRetiredComposition(editor, oldComposition);
        return;
      }
      if (!composing.isActive()) {
        return;
      }
      endingComposition.current = { data, text: editor.value };
      composing.finish(editor, () => {
        endingComposition.current = null;
        if (editable(editor)) {
          editText(editor.value, false, false);
        } else {
          draft.current = null;
          writeClean(authority.read());
        }
      });
    },
  };
}
