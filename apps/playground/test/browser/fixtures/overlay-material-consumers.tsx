import {
  DatePicker,
  DateRangePicker,
  FormField,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Select,
} from '@docouno/unica';
import { UserIcon } from '@phosphor-icons/react';
import type { JSX } from 'react';
import { Combobox } from '../../../src/prototypes/combobox/combobox.proto.js';

const roles = [
  { value: 'viewer', label: 'Viewer', icon: UserIcon },
  { value: 'editor', label: 'Editor', description: 'Edit pages and publish changes' },
];

export default function OverlayMaterialConsumersFixture(): JSX.Element {
  return (
    <div
      style={{
        display: 'grid',
        justifyItems: 'start',
        gap: 16,
        inlineSize: 'min(100%, 280px)',
        padding: 24,
      }}
    >
      <Select aria-label="Workspace role" options={roles} />
      <Select aria-label="Project role" options={roles} searchable />
      <Combobox label="Assigned role" options={roles} />
      <Popover>
        <PopoverTrigger>Open note</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Project note</PopoverTitle>
          <PopoverClose />
        </PopoverContent>
      </Popover>
      <FormField label="Start date">
        <DatePicker today="2026-09-16" />
      </FormField>
      <FormField label="Schedule">
        <DateRangePicker today="2026-09-16" />
      </FormField>
      {(['s', 'm', 'l'] as const).map((size) => (
        <Combobox key={size} label={`Assigned role ${size}`} options={roles} size={size} />
      ))}
    </div>
  );
}
