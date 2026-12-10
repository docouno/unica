import { createRef } from 'react';
import { Autocomplete, Combobox } from '../src/index.js';
import type {
  AutocompleteGroup,
  AutocompleteOption,
  AutocompleteProps,
  ComboboxProps,
  EditablePickerMessages,
  EditablePickerSearchProps,
  ListboxItem,
  ListboxSection,
} from '../src/server.js';

const input = createRef<HTMLInputElement>();
const teams: readonly (ListboxItem | ListboxSection)[] = [
  { label: 'Engineering', options: [{ value: '', label: 'Platform' }] },
];
const commands: readonly (AutocompleteOption | AutocompleteGroup)[] = [
  { label: 'Text', options: [{ value: 'code', label: 'Code block', insertText: '/code' }] },
];

const messages = {
  clear: 'Remove',
  unavailableOption: 'Unknown choice',
} satisfies Partial<EditablePickerMessages>;
const remote: EditablePickerSearchProps<AutocompleteOption> = {
  filter: (option, text) => option.insertText?.includes(text) ?? false,
  minimumQueryLength: 1,
  messages,
};
const combo: ComboboxProps = {
  options: teams,
  value: null,
  defaultValue: '',
  inputValue: 'Plat',
  defaultInputValue: '',
  form: 'assignment',
  onValueChange: (id) => id?.trim(),
  onInputValueChange: (draft) => draft.trim(),
};
const autocomplete: AutocompleteProps = {
  options: commands,
  defaultValue: 'Tasks',
  onSelect: (option) => option.value.toUpperCase(),
};

<Combobox {...combo} ref={input} aria-label="Team" filter={false} />;
<Autocomplete {...autocomplete} {...remote} ref={input} name="command" form="settings" required />;
<Autocomplete options={[]} value="" pattern="/.*" minLength={3} maxLength={12} />;
// @ts-expect-error The frameless plain variant belongs to Input.
<Combobox options={teams} variant="plain" />;
// @ts-expect-error Editable suggestions use the shared default or ghost field frame.
<Autocomplete options={commands} variant="plain" />;

// @ts-expect-error A catalog picker accepts one string ID or null.
<Combobox options={teams} value={['']} />;
// @ts-expect-error Text constraints do not apply to catalog IDs.
<Combobox options={teams} pattern=".*" />;
// @ts-expect-error An autocomplete answer is a string.
<Autocomplete options={commands} value={null} />;
// @ts-expect-error The component owns the popup ARIA state.
<Autocomplete options={commands} aria-expanded />;
// @ts-expect-error The component owns its role.
<Combobox options={teams} role="searchbox" />;
// @ts-expect-error Value proposals use onValueChange.
<Combobox options={teams} onChange={() => {}} />;
// @ts-expect-error Autocomplete selection means accepting a suggestion, not a DOM selection event.
<Autocomplete options={commands} onSelectCapture={() => {}} />;
// @ts-expect-error The public ref is the editor.
<Combobox options={teams} ref={createRef<HTMLSelectElement>()} />;
// @ts-expect-error Open state belongs to the component.
<Autocomplete options={commands} previewOpen />;
