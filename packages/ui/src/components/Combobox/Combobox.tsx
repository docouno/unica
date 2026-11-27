import { useCallback, useInsertionEffect, useRef, useState } from 'react';
import type { ReactElement, RefCallback } from 'react';
import { writeInputValue } from '../../core/forms/carriers.js';
import { useFormField } from '../../core/forms/field-context.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useStateAuthority } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { EditablePicker, normalizeEditorText, selectionMessages } from '../EditablePicker/index.js';
import type { ListboxItem, ListboxSection } from '../Listbox/index.js';
import { ComboboxCarrier, writeComboboxCarrier } from './ComboboxCarrier.js';
import type { NativeAnswer } from './ComboboxCarrier.js';
import type { ComboboxProps } from './types.js';
import './combobox.css';

interface Selection {
  readonly id: string;
  readonly label: string;
}

interface RememberedLabels {
  readonly selection?: Selection | undefined;
  readonly mountDefault?: string | undefined;
}

interface LabelHint extends Selection {
  readonly restored?: true | undefined;
}

interface LocalSelection {
  readonly id: string | null;
  readonly draft: string;
  readonly snapshot?: Selection | undefined;
  readonly labelHint?: LabelHint | undefined;
  readonly clearing?: boolean | undefined;
}

type SelectionChange =
  | { readonly kind: 'edit'; readonly draft: string }
  | {
      readonly kind: 'choose';
      readonly selection: Selection;
      readonly restored?: true | undefined;
    }
  | { readonly kind: 'clear' };

function acceptedSelection(
  local: LocalSelection,
  value: string | null | undefined,
  inputValue: string | undefined,
): LocalSelection {
  const id = value === undefined ? local.id : value;
  const draft = inputValue === undefined ? local.draft : normalizeEditorText(inputValue);
  return {
    ...local,
    id,
    draft,
    snapshot: id !== null || (local.clearing && draft === '') ? undefined : local.snapshot,
  };
}

function nativeAnswer(selection: LocalSelection, required: boolean | undefined): NativeAnswer {
  if (selection.id !== null) {
    return { kind: 'selected', id: selection.id };
  }
  if (required || selection.draft !== '' || selection.snapshot) {
    return { kind: 'invalid' };
  }
  return { kind: 'empty' };
}

function catalogLabel(
  options: readonly (ListboxItem | ListboxSection)[],
  id: string,
): string | undefined {
  for (const entry of options) {
    if ('options' in entry) {
      const option = entry.options.find(({ value }) => value === id);
      if (option) {
        return option.label;
      }
    } else if (entry.value === id) {
      return entry.label;
    }
  }
  return undefined;
}

/** Search a catalog and store one explicitly selected ID in a native form. */
export function Combobox({
  value,
  defaultValue = null,
  onValueChange,
  inputValue,
  defaultInputValue = '',
  onInputValueChange,
  options,
  selectedLabels,
  messages,
  ref,
  name,
  form,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  required: requiredProp,
  loading,
  searchError,
  ...props
}: ComboboxProps): ReactElement {
  const scope = useFormField();
  const field = scope?.target === 'control' ? scope : null;
  const disabled = disabledProp ?? field?.disabled;
  const readOnly = readOnlyProp ?? field?.readOnly;
  const required = requiredProp ?? field?.required;
  const editor = useRef<HTMLInputElement>(null);
  const carrier = useRef<HTMLSelectElement>(null);
  const editorRef = useCallback<RefCallback<HTMLInputElement>>(
    (node) => (node === null ? undefined : mergeRefs(editor, ref)(node)),
    [ref],
  );
  const [labels, setLabels] = useState<RememberedLabels>({});
  const [initial] = useState<LocalSelection>(() => ({
    id: defaultValue,
    draft: defaultValue === null ? normalizeEditorText(defaultInputValue) : '',
  }));
  const [local, localAuthority] = useStateAuthority({ defaultValue: initial });

  const current = acceptedSelection(local, value, inputValue);
  const reset = acceptedSelection(initial, value, inputValue);

  function knownLabel(id: string): string | undefined {
    const supplied = Object.hasOwn(selectedLabels ?? {}, id) ? selectedLabels?.[id] : undefined;
    const result = loading || searchError ? undefined : catalogLabel(options, id);
    const label = result ?? supplied;
    return label === undefined ? undefined : normalizeEditorText(label);
  }

  function rememberedLabel(id: string, hint?: Selection): string | undefined {
    if (hint?.id === id) {
      return hint.label;
    }
    if (labels.selection?.id === id) {
      return labels.selection.label;
    }
    return id === initial.id ? labels.mountDefault : undefined;
  }

  function selectedLabel(id: string, hint: LabelHint | undefined): string | undefined {
    if (hint?.restored && hint.id === id) {
      return hint.label;
    }
    return knownLabel(id) ?? rememberedLabel(id, hint);
  }

  function display(selection: LocalSelection): string {
    if (selection.id === null) {
      return selection.draft;
    }
    return (
      selectedLabel(selection.id, selection.labelHint) ??
      normalizeEditorText(messages?.unavailableOption ?? selectionMessages.unavailableOption)
    );
  }

  const text = display(current);
  const resetText = display(reset);
  const settings = useRef({ value, inputValue, required, display });
  useInsertionEffect(() => {
    settings.current = { value, inputValue, required, display };
  });

  function readAccepted(): LocalSelection {
    const accepted = settings.current;
    return acceptedSelection(localAuthority.read(), accepted.value, accepted.inputValue);
  }

  function syncCarrier(): void {
    if (carrier.current) {
      const accepted = settings.current;
      writeComboboxCarrier(
        carrier.current,
        nativeAnswer(readAccepted(), accepted.required),
        nativeAnswer(
          acceptedSelection(initial, accepted.value, accepted.inputValue),
          accepted.required,
        ),
      );
    }
  }

  const previousId = useRef(current.id);
  useIsoLayoutEffect(() => {
    const latest = localAuthority.read();
    const mountDefault =
      initial.id === null ? undefined : (knownLabel(initial.id) ?? labels.mountDefault);
    let selection = labels.selection;
    if (current.id !== null) {
      const label = selectedLabel(current.id, current.labelHint);
      if (label === undefined) {
        selection = undefined;
      } else if (selection?.id !== current.id || selection.label !== label) {
        selection = { id: current.id, label };
      }
      if (previousId.current !== current.id) {
        const hint = latest.labelHint;
        const restored = hint?.restored && hint.id === current.id ? hint : undefined;
        if (latest.draft || latest.snapshot || latest.clearing || hint !== restored) {
          localAuthority.restore({ id: latest.id, draft: '', labelHint: restored });
        }
      }
    } else if (latest.clearing && current.draft === '') {
      localAuthority.restore({ ...latest, snapshot: undefined, clearing: undefined });
    } else if (previousId.current !== null && latest.labelHint) {
      localAuthority.restore({ ...latest, labelHint: undefined });
    }
    if (mountDefault !== labels.mountDefault || selection !== labels.selection) {
      setLabels({ mountDefault, selection });
    }
    previousId.current = current.id;
    syncCarrier();
  });

  function apply(change: SelectionChange): void {
    const previous = readAccepted();
    const latest = localAuthority.read();
    const choosing = change.kind === 'choose';
    const labelHint = choosing ? { ...change.selection, restored: change.restored } : undefined;
    const id = labelHint?.id ?? null;
    const draft = change.kind === 'edit' ? change.draft : '';
    const replacedId = change.kind === 'edit' ? previous.id : null;
    const snapshot =
      replacedId === null
        ? previous.snapshot
        : { id: replacedId, label: settings.current.display(previous) };
    const localId = settings.current.value === undefined;
    const localDraft = settings.current.inputValue === undefined;

    localAuthority.restore({
      id: localId ? id : latest.id,
      draft: localDraft && (!choosing || localId) ? draft : latest.draft,
      snapshot: choosing && localId ? undefined : snapshot,
      labelHint,
      clearing: change.kind === 'clear' && snapshot !== undefined,
    });
    syncCarrier();
    if (change.kind !== 'edit' && editor.current) {
      writeInputValue(editor.current, settings.current.display(readAccepted()));
    }

    if (id !== previous.id) {
      onValueChange?.(id);
    }
    if (draft !== previous.draft) {
      onInputValueChange?.(draft);
    }
  }

  return (
    <EditablePicker
      {...props}
      mode="selection"
      options={options}
      messages={messages}
      loading={loading}
      searchError={searchError}
      form={form}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      selected={current.id}
      editorRef={editorRef}
      resetWitness={carrier}
      text={text}
      resetText={resetText}
      query={current.id === null ? current.draft : ''}
      pendingSelection={current.id === null && (current.draft !== '' || Boolean(current.snapshot))}
      onEdit={(draft) => apply({ kind: 'edit', draft })}
      onAccept={({ value: id, label }) =>
        apply({ kind: 'choose', selection: { id, label: normalizeEditorText(label) } })
      }
      onClear={() => apply({ kind: 'clear' })}
      onRestore={
        current.snapshot
          ? () => {
              const selection = readAccepted().snapshot;
              if (selection) {
                apply({ kind: 'choose', selection, restored: true });
              }
            }
          : undefined
      }
      onReset={() => {
        localAuthority.restore(initial);
        syncCarrier();
      }}
      carrier={
        <ComboboxCarrier
          carrierRef={carrier}
          editorRef={editor}
          answer={nativeAnswer(current, required)}
          name={name}
          form={form}
          disabled={disabled}
          readOnly={readOnly}
        />
      }
    />
  );
}
