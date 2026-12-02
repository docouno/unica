import type { DateRange, DateRangeConstraints, DateValueProps } from '../Calendar/types.js';
import type { DateEditorProps } from '../DatePicker/types.js';

type DateRangeNames =
  | { readonly fromName: string; readonly toName: string }
  | { readonly fromName?: undefined; readonly toName?: undefined };

/** Props for an editable, atomic pair of date boundaries. */
export type DateRangePickerProps = DateEditorProps &
  DateValueProps<DateRange> &
  DateRangeConstraints &
  DateRangeNames;
