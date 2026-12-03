import type {
  EditablePickerFieldProps,
  EditablePickerGroup,
  EditablePickerSearchProps,
} from '../EditablePicker/index.js';
import type { ListboxItem } from '../Listbox/types.js';

export interface AutocompleteOption extends ListboxItem {
  readonly insertText?: string | undefined;
  readonly shortcut?: string | undefined;
}

export type AutocompleteGroup = EditablePickerGroup<AutocompleteOption>;

export interface AutocompleteProps
  extends EditablePickerFieldProps, EditablePickerSearchProps<AutocompleteOption> {
  readonly options: readonly (AutocompleteOption | AutocompleteGroup)[];
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string) => void) | undefined;
  readonly onSelect?: ((option: AutocompleteOption) => void) | undefined;
  readonly browsable?: boolean | undefined;
}
