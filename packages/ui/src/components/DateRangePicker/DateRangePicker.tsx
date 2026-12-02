import type { ReactElement } from 'react';
import { warnOnce } from '../../core/devWarning.js';
import { normalizeAnswer } from '../Calendar/civil-date.js';
import type { DateRange } from '../Calendar/types.js';
import { DatePickerField } from '../DatePicker/DatePickerField.js';
import type { DateRangePickerProps } from './types.js';
import './date-range-picker.css';

/** Edit or choose a continuous date range as one atomic response. */
export function DateRangePicker({
  value,
  defaultValue,
  onValueChange,
  fromName,
  toName,
  ...props
}: DateRangePickerProps): ReactElement {
  const named =
    typeof fromName === 'string' &&
    fromName.trim() !== '' &&
    typeof toName === 'string' &&
    toName.trim() !== '';
  if (!named && (fromName !== undefined || toName !== undefined)) {
    warnOnce(
      'date-range-names',
      'DateRangePicker requires two nonempty names to participate in FormData.',
    );
  }
  return (
    <DatePickerField
      {...props}
      mode="range"
      value={normalizeAnswer(value, 'range')}
      defaultValue={normalizeAnswer(defaultValue, 'range')}
      fromName={named ? fromName : undefined}
      toName={named ? toName : undefined}
      onValueChange={onValueChange ? (next) => onValueChange(next as DateRange | null) : undefined}
    />
  );
}
