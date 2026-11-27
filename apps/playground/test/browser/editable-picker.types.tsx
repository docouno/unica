import type * as Client from '@docouno/unica';

export type EditablePickerPackageDeclarations = [
  Client.ComboboxProps,
  Client.AutocompleteProps,
  Client.AutocompleteGroup,
  Client.AutocompleteOption,
  Client.EditablePickerMessages,
  Client.EditablePickerSearchProps<Client.AutocompleteOption>,
];
