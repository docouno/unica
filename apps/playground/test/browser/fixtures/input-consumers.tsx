import {
  Autocomplete,
  Combobox,
  DatePicker,
  DateRangePicker,
  FileInput,
  FormField,
  NumberInput,
  Select,
} from '@docouno/unica';
import { useState } from 'react';
import type { ReactElement } from 'react';

const choices = [
  { value: 'notes', label: 'Research notes' },
  { value: 'releases', label: 'Release notes' },
];

export default function InputConsumers(): ReactElement {
  const [updates, setUpdates] = useState<readonly unknown[]>([]);
  const note = (value: unknown): void => setUpdates((previous) => [...previous, value]);
  return (
    <div style={{ display: 'grid', gap: 16, padding: 12 }}>
      <form
        data-testid="picker-form"
        onSubmit={(event) => {
          event.preventDefault();
          note('submit');
        }}
      >
        <div data-testid="catalog-picker">
          <Combobox
            aria-label="Catalog entry"
            name="catalog"
            defaultValue="notes"
            onValueChange={(value) => note(['selection', value])}
            onInputValueChange={(text) => note(['query', text])}
            options={choices}
            status="warning"
            loading
          />
        </div>
        <div data-testid="free-picker">
          <Autocomplete
            aria-label="Entry title"
            name="title"
            defaultValue="Draft title"
            onValueChange={(text) => note(['title', text])}
            options={choices}
            browsable
            status="info"
            loading
          />
        </div>
        <button type="reset">Reset picker form</button>
      </form>
      <div data-testid="date-picker">
        <FormField label="Review date">
          <DatePicker
            defaultValue="2026-09-16"
            unavailable={['2026-09-17']}
            status="warning"
            loading
            clearable
          />
        </FormField>
      </div>
      <div data-testid="range-picker">
        <FormField label="Review range">
          <DateRangePicker defaultValue={['2026-09-14', '2026-09-23']} clearable readOnly />
        </FormField>
      </div>
      <div data-testid="search-select">
        <Combobox aria-label="Search choice" options={choices} defaultValue="notes" />
      </div>
      <div data-testid="trigger-select">
        <FormField
          label="Primary choice"
          description="Select a value."
          status="danger"
          message="Choose a catalog entry."
        >
          <Select options={choices} searchable />
        </FormField>
      </div>
      <div data-testid="file-readonly">
        <FormField label="Approved attachment" description="A saved reference." target="group">
          <FileInput value={[new File(['approved document'], 'plan.pdf')]} readOnly />
        </FormField>
      </div>
      <div data-testid="file-editable">
        <FormField label="Upload attachment" description="Attach a document.">
          <FileInput aria-label="Attachment for case 42" name="attachment" />
        </FormField>
      </div>
      <div data-testid="number-fields">
        <NumberInput aria-label="Compact count" size="s" defaultValue={3} />
        <FormField label="Touch count" size="l" description="Use whole numbers.">
          <NumberInput defaultValue={3} />
        </FormField>
      </div>
      <div data-testid="disabled-date">
        <FormField label="Disabled date" description="Date entry is unavailable.">
          <DatePicker disabled status="danger" />
        </FormField>
      </div>
      <output data-testid="picker-updates">{JSON.stringify(updates)}</output>
    </div>
  );
}
