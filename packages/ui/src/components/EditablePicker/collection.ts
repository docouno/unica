import { warnOnce } from '../../core/devWarning.js';
import type { ListboxItem } from '../Listbox/types.js';
import type { EditablePickerGroup, EditablePickerSearchProps } from './types.js';

export interface EditablePickerOption extends ListboxItem {
  readonly insertText?: string | undefined;
  readonly shortcut?: string | undefined;
}

export type EditablePickerSource<TOption extends EditablePickerOption> = readonly (
  TOption | EditablePickerGroup<TOption>
)[];

export interface PickerGroup<
  TOption extends EditablePickerOption,
> extends EditablePickerGroup<TOption> {
  readonly index: number;
}

export type PickerEntry<TOption extends EditablePickerOption> = TOption | PickerGroup<TOption>;

export function isPickerGroup<TGroup extends EditablePickerGroup<EditablePickerOption>>(
  value: EditablePickerOption | TGroup,
): value is TGroup {
  return 'options' in value;
}

export function pickerEntries<TOption extends EditablePickerOption>(
  source: EditablePickerSource<TOption>,
): readonly PickerEntry<TOption>[] {
  const seen = new Set<string>();
  const add = (option: TOption): boolean => {
    if (seen.has(option.value)) {
      warnOnce('picker-duplicate-option', 'Picker option values must be unique. The first wins.');
      return false;
    }
    seen.add(option.value);
    return true;
  };
  const entries: PickerEntry<TOption>[] = [];
  for (const [index, entry] of source.entries()) {
    if (isPickerGroup(entry)) {
      const options = entry.options.filter(add);
      if (options.length) {
        entries.push({ label: entry.label, options, index });
      }
    } else if (add(entry)) {
      entries.push(entry);
    }
  }
  return entries;
}

function fold(text: string): string {
  return text.normalize('NFC').toLowerCase();
}

export function filterPickerEntries<TOption extends EditablePickerOption>(
  entries: readonly PickerEntry<TOption>[],
  query: string,
  filter: EditablePickerSearchProps<TOption>['filter'],
): readonly PickerEntry<TOption>[] {
  const term = fold(query.trim());
  if (filter === false || term === '') {
    return entries;
  }
  const matches = filter
    ? (option: TOption) => filter(option, query)
    : (option: TOption) =>
        [option.label, option.description, option.insertText].some(
          (part) => part !== undefined && fold(part).includes(term),
        );
  const filtered: PickerEntry<TOption>[] = [];
  for (const entry of entries) {
    if (isPickerGroup(entry)) {
      const options =
        !filter && fold(entry.label).includes(term) ? entry.options : entry.options.filter(matches);
      if (options.length) {
        filtered.push({ ...entry, options });
      }
    } else if (matches(entry)) {
      filtered.push(entry);
    }
  }
  return filtered;
}

export function minimumLength(value: number): number {
  return Number.isInteger(value) && value >= 0 ? value : 0;
}
