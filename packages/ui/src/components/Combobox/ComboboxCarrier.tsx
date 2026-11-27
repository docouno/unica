import { useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import { createElementSafe } from '../../core/dom.js';
import { delegateFocus } from '../../core/forms/carriers.js';

export type NativeAnswer =
  { readonly kind: 'invalid' | 'empty' } | { readonly kind: 'selected'; readonly id: string };

interface ComboboxCarrierProps {
  readonly carrierRef: RefObject<HTMLSelectElement | null>;
  readonly editorRef: RefObject<HTMLInputElement | null>;
  readonly answer: NativeAnswer;
  readonly name: string | undefined;
  readonly form: string | undefined;
  readonly disabled: boolean | undefined;
  readonly readOnly: boolean | undefined;
}

export function ComboboxCarrier({
  carrierRef,
  editorRef,
  answer,
  name,
  form,
  disabled,
  readOnly,
}: ComboboxCarrierProps): ReactElement {
  // SSR has only the initial option so React's value-based selection is unambiguous,
  // including for the empty-string ID. Later writes address options by identity.
  const [initial] = useState(answer);
  const initialValue = initial.kind === 'selected' ? initial.id : '';
  return (
    <select
      ref={carrierRef}
      className="unica-visually-hidden"
      name={name}
      form={form}
      disabled={disabled}
      required={!readOnly}
      tabIndex={-1}
      aria-hidden="true"
      defaultValue={initialValue}
      onFocus={(event) => delegateFocus(event, () => editorRef.current)}
    >
      {initial.kind === 'invalid' ? (
        <option value="" disabled />
      ) : (
        <optgroup label="">
          <option value={initialValue} disabled={initial.kind === 'empty'} />
        </optgroup>
      )}
    </select>
  );
}

interface CarrierOptions {
  readonly invalid: HTMLOptionElement;
  readonly answer: HTMLOptionElement;
  readonly reset: HTMLOptionElement;
}

const carrierOptions = /* @__PURE__ */ new WeakMap<HTMLSelectElement, CarrierOptions>();

function getOptions(select: HTMLSelectElement): CarrierOptions {
  const existing = carrierOptions.get(select);
  if (existing) {
    return existing;
  }

  const doc = select.ownerDocument;
  const first = select.firstElementChild;
  const invalid =
    first?.localName === 'option' ? (first as HTMLOptionElement) : createElementSafe(doc, 'option');
  invalid.disabled = true;
  invalid.value = '';
  if (invalid !== first) {
    select.prepend(invalid);
  }

  const group =
    first?.localName === 'optgroup'
      ? (first as HTMLOptGroupElement)
      : createElementSafe(doc, 'optgroup');
  group.label = '';
  if (!group.parentNode) {
    select.append(group);
  }

  const answer =
    (group.firstElementChild as HTMLOptionElement | null) ?? createElementSafe(doc, 'option');
  if (!answer.parentNode) {
    group.append(answer);
  }
  const reset = createElementSafe(doc, 'option');
  group.append(reset);
  const options = { invalid, answer, reset };
  carrierOptions.set(select, options);
  return options;
}

function writeOption(option: HTMLOptionElement, answer: NativeAnswer): void {
  const disabled = answer.kind !== 'selected';
  const value = answer.kind === 'selected' ? answer.id : '';
  if (option.disabled !== disabled) {
    option.disabled = disabled;
  }
  if (option.value !== value) {
    option.value = value;
  }
}

export function writeComboboxCarrier(
  select: HTMLSelectElement,
  current: NativeAnswer,
  defaults: NativeAnswer,
): void {
  const { invalid, answer, reset } = getOptions(select);
  writeOption(answer, current);
  writeOption(reset, defaults);

  // Only a first, empty option directly under a required single select is the
  // HTML placeholder. Options inside the group can represent either explicit
  // emptiness (disabled, omitted) or a real empty-string ID (enabled, submitted).
  const defaultOption = defaults.kind === 'invalid' ? invalid : reset;
  for (const option of [invalid, answer, reset]) {
    const selectedByDefault = option === defaultOption;
    if (option.defaultSelected !== selectedByDefault) {
      option.defaultSelected = selectedByDefault;
    }
  }
  const currentOption = current.kind === 'invalid' ? invalid : answer;
  if (!currentOption.selected) {
    select.selectedIndex = currentOption.index;
  }
}
