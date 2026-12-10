import type { FieldVariant } from '../../core/forms/fieldAxes.js';
import type { GlyphSource } from '../../core/glyph.js';
import type { EditablePickerMessages, MessageOverrides } from '../../core/messages.js';
import type { InputProps } from '../Input/types.js';
import type { ListboxItem } from '../Listbox/types.js';

export type { EditablePickerMessages } from '../../core/messages.js';

export interface EditablePickerGroup<TOption extends ListboxItem> {
  readonly label: string;
  readonly options: readonly TOption[];
}

export interface EditablePickerSearchProps<TOption extends ListboxItem> {
  readonly filter?: false | ((option: TOption, query: string) => boolean) | undefined;
  readonly minimumQueryLength?: number | undefined;
  readonly loading?: boolean | undefined;
  readonly searchError?: string | undefined;
  readonly onRetry?: (() => void) | undefined;
  readonly messages?: MessageOverrides<EditablePickerMessages> | undefined;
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
  | 'variant'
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
    readonly variant?: FieldVariant | undefined;
  };
