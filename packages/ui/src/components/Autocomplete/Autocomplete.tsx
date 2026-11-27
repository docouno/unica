import { useState } from 'react';
import type { ReactElement } from 'react';
import { writeInputValue } from '../../core/forms/carriers.js';
import { useStateAuthority } from '../../core/useControllableState.js';
import { EditablePicker, normalizeEditorText } from '../EditablePicker/index.js';
import type { AutocompleteOption, AutocompleteProps } from './types.js';
import './autocomplete.css';

/** A native text field with optional suggestions for completing its contents. */
export function Autocomplete({
  value,
  defaultValue = '',
  onValueChange,
  onSelect,
  ref,
  ...props
}: AutocompleteProps): ReactElement {
  const [initial] = useState(() => normalizeEditorText(defaultValue));
  const [text, authority] = useStateAuthority({
    value: value === undefined ? undefined : normalizeEditorText(value),
    defaultValue: initial,
    onChange: onValueChange,
  });

  function propose(next: string, input: HTMLInputElement, nativeEdit = false): void {
    if (authority.read() !== next) {
      authority.propose(next, (accepted) => {
        if (!nativeEdit || value === undefined) {
          writeInputValue(input, accepted);
        }
      });
    }
  }

  function accept(option: AutocompleteOption, input: HTMLInputElement): void {
    propose(normalizeEditorText(option.insertText ?? option.label), input);
    onSelect?.(option);
  }

  return (
    <EditablePicker
      {...props}
      mode="completion"
      text={text}
      resetText={value === undefined ? initial : text}
      query={text}
      editorRef={ref}
      onEdit={(next, input) => propose(next, input, true)}
      onAccept={accept}
      onClear={(input) => propose('', input)}
      onReset={() => authority.restore(initial)}
    />
  );
}
