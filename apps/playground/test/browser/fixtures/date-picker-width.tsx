import { DatePicker, DateRangePicker, FormField, PropertyRow } from '@docouno/unica';
import type { DateRange } from '@docouno/unica';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { DatePropertyEditor } from '../../../src/specimens/shared/date-property-editor.js';

const date = '2026-03-04';
const range = ['2026-03-04', '2026-03-06'] as const;

export default function DatePickerWidthFixture(): ReactElement {
  const [locale, setLocale] = useState('en-US');
  const [controlledRange, setControlledRange] = useState<DateRange | null>(null);
  const russian = locale === 'ru-RU';
  const dateLabel = russian ? 'Дата окончательной проверки документа' : 'Scheduled review date';
  const rangeLabel = russian ? 'Период для подробного отчёта' : 'Reporting period';
  return (
    <div style={{ display: 'grid', maxInlineSize: '100%', gap: 16, padding: 8 }}>
      <form data-testid="date-width-form" style={{ inlineSize: 'min(320px, 100%)' }}>
        <DatePicker aria-label="Full date" defaultValue={date} locale={locale} today={date} />
        <DatePicker
          aria-label="Compact date"
          name="review"
          width="auto"
          defaultValue={date}
          locale={locale}
          today={date}
          clearable
        />
        <DateRangePicker
          aria-label="Full range"
          width="full"
          defaultValue={range}
          locale={locale}
          today={date}
        />
        <DateRangePicker
          aria-label="Compact range"
          fromName="from"
          toName="through"
          width="auto"
          value={controlledRange}
          locale={locale}
          today={date}
          clearable
        />
        <button type="reset">Reset field widths</button>
        <button type="button" onClick={() => setControlledRange(range)}>
          Populate owned range
        </button>
        <button type="button" onClick={() => setLocale(russian ? 'en-US' : 'ru-RU')}>
          Switch date locale
        </button>
      </form>
      <div data-testid="wide-date-properties" style={{ inlineSize: 'min(560px, 100%)' }}>
        <PropertyRow label="Verified on" controlId="inline-date">
          <DatePicker id="inline-date" width="auto" defaultValue={date} today={date} clearable />
        </PropertyRow>
        <PropertyRow label="Reporting window" controlId="inline-range">
          <DateRangePicker
            id="inline-range"
            width="auto"
            defaultValue={range}
            today={date}
            clearable
          />
        </PropertyRow>
      </div>
      <div data-testid="compact-date-properties" style={{ inlineSize: '260px' }}>
        <DatePropertyEditor id="property-date" label={dateLabel}>
          <DatePicker
            data-testid="date-property-editor"
            id="property-date"
            width="auto"
            defaultValue={date}
            locale={locale}
            today={date}
            status="warning"
            loading
            clearable
          />
        </DatePropertyEditor>
        <DatePropertyEditor id="property-range" label={rangeLabel}>
          <DateRangePicker
            data-testid="range-property-editor"
            id="property-range"
            width="auto"
            defaultValue={range}
            locale={locale}
            today={date}
            status="warning"
            loading
            clearable
          />
        </DatePropertyEditor>
      </div>
      <div data-testid="inset-date-fields" style={{ inlineSize: 180, overflow: 'clip' }}>
        <FormField label="Inset date">
          <DatePicker defaultValue={date} today={date} clearable style={{ marginInline: 12 }} />
        </FormField>
        <FormField label="Inset range">
          <DateRangePicker
            width="full"
            defaultValue={range}
            today={date}
            clearable
            style={{ marginInline: 12 }}
          />
        </FormField>
      </div>
    </div>
  );
}
