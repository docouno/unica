import type { ReactElement } from 'react';
import { DatePicker, DateRangePicker } from '@docouno/unica';

export default function DatePickerSizesFixture(): ReactElement {
  return (
    <>
      {(['s', 'm', 'l'] as const).map((size) => (
        <div key={size} data-testid={size}>
          <DatePicker aria-label="Date" size={size} defaultValue="2026-03-04" clearable />
          <DateRangePicker
            aria-label="Range"
            size={size}
            defaultValue={['2026-03-04', '2026-03-06']}
            clearable
          />
        </div>
      ))}
    </>
  );
}
