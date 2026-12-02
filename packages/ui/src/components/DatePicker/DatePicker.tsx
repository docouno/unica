import type { ReactElement } from 'react';
import { normalizeAnswer } from '../Calendar/civil-date.js';
import { DatePickerField } from './DatePickerField.js';
import type { DatePickerProps } from './types.js';
import './date-picker.css';

/** Edit a civil date directly or choose it in an anchored calendar. */
export function DatePicker({
  value,
  defaultValue,
  onValueChange,
  name,
  ...props
}: DatePickerProps): ReactElement {
  return (
    <DatePickerField
      {...props}
      mode="single"
      value={normalizeAnswer(value, 'single')}
      defaultValue={normalizeAnswer(defaultValue, 'single')}
      fromName={name}
      onValueChange={onValueChange ? (next) => onValueChange(next as string | null) : undefined}
    />
  );
}
