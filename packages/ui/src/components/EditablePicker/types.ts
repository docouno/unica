import type { GlyphSource } from '../../core/glyph.js';
import type { InputProps } from '../Input/types.js';
import type { ListboxItem } from '../Listbox/types.js';

export interface EditablePickerGroup<TOption extends ListboxItem> {
  readonly label: string;
  readonly options: readonly TOption[];
}

export interface EditablePickerMessages {
  readonly clear: string;
  readonly showOptions: string;
  readonly hideOptions: string;
  readonly listLabel: string;
  readonly loading: string;
  readonly loadingHint: string;
  readonly searchError: string;
  readonly retry: string;
  readonly searchErrorHint: string;
  readonly typeToSearch: string;
  readonly minimumQuery: (length: number) => string;
  readonly empty: string;
  readonly noMatches: string;
  readonly noMatchesHint: string;
  readonly unavailable: string;
  readonly unavailableOption: string;
  readonly pendingSelection: string;
  readonly chooseResult: string;
  readonly restore: string;
  readonly resultCount: (count: number) => string;
}

export interface EditablePickerSearchProps<TOption extends ListboxItem> {
  readonly filter?: false | ((option: TOption, query: string) => boolean) | undefined;
  readonly minimumQueryLength?: number | undefined;
  readonly loading?: boolean | undefined;
  readonly searchError?: string | undefined;
  readonly onRetry?: (() => void) | undefined;
  readonly messages?: Partial<EditablePickerMessages> | undefined;
}

type Owned =
  | 'type'
  | 'role'
  | 'aria-autocomplete'
  | 'aria-controls'
  | 'aria-expanded'
  | 'aria-activedescendant'
  | 'aria-haspopup'
  | 'aria-required'
  | 'aria-readonly'
  | 'aria-busy'
  | 'aria-invalid'
  | 'onChange'
  | 'onChangeCapture'
  | 'onSelectCapture'
  | 'autoComplete'
  | 'list'
  | 'multiple';

export type EditablePickerFieldProps = Omit<
  InputProps,
  | Owned
  | 'defaultValue'
  | 'value'
  | 'iconLeft'
  | 'iconRight'
  | 'prefix'
  | 'suffix'
  | 'clearLabel'
  | 'onClear'
  | 'loading'
  | 'onSelect'
> &
  Readonly<Partial<Record<Owned, never>>> & {
    readonly iconLeft?: GlyphSource | null | undefined;
  };
