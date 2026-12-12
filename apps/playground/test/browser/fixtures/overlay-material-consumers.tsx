import {
  Combobox,
  DatePicker,
  DateRangePicker,
  FormField,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
  Select,
} from '@docouno/unica';
import { UserIcon } from '@phosphor-icons/react';
import type { JSX } from 'react';

const roles = [
  { value: 'viewer', label: 'Viewer', iconLeft: UserIcon },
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
      <div
        id="overlay-backdrop"
        aria-hidden="true"
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: -1 }}
      />
      <Select aria-label="Workspace role" options={roles} />
      <Select aria-label="Project role" options={roles} searchable />
      <Combobox aria-label="Assigned role" options={roles} />
      <Popover>
        <PopoverTrigger>Open note</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>
            <span>Project note</span>
          </PopoverTitle>
          <PopoverDescription>See the latest changes to this project.</PopoverDescription>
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
        <Combobox key={size} aria-label={`Assigned role ${size}`} options={roles} size={size} />
      ))}
    </div>
  );
}
