import type { Ref } from 'react';
import type {
  EditablePickerFieldProps,
  EditablePickerSearchProps,
} from '../EditablePicker/index.js';
import type { ListboxItem, ListboxSection } from '../Listbox/index.js';

type TextConstraint = 'pattern' | 'minLength' | 'maxLength';

export interface ComboboxProps
  extends
    Omit<EditablePickerFieldProps, TextConstraint>,
    Readonly<Partial<Record<TextConstraint, never>>>,
    EditablePickerSearchProps<ListboxItem> {
  readonly ref?: Ref<HTMLInputElement> | undefined;
  readonly value?: string | null | undefined;
  readonly defaultValue?: string | null | undefined;
  readonly onValueChange?: ((value: string | null) => void) | undefined;
  readonly inputValue?: string | undefined;
  readonly defaultInputValue?: string | undefined;
  readonly onInputValueChange?: ((value: string) => void) | undefined;
  readonly options: readonly (ListboxItem | ListboxSection)[];
  readonly selectedLabels?: Readonly<Record<string, string>> | undefined;
}
