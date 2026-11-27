import type { ReactElement } from 'react';
import { Combobox, FormField, Text } from '@docouno/unica';
import type { ComboboxProps } from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';
import { PickerStudy } from '../shared/picker-study.js';
import { longTeam, regionalTeams } from './regional-teams.js';
import { TeamAssignment } from './team-assignment.js';
import { teams } from './team-options.js';

export function Roles({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="picker-study-grid">
      {(['default', 'ghost'] as const).map((variant) => (
        <div className="picker-study" key={variant}>
          <Text size="caption-l" color="secondary">
            {variant === 'default' ? 'Form field' : 'Inline field'}
          </Text>
          {(['s', 'm', 'l'] as const).map((size) => (
            <FormField
              key={size}
              label={`Owning team · ${size.toUpperCase()}`}
              size={size}
              data-picker-intrinsic={size === 'l' ? '' : undefined}
            >
              <Combobox
                {...ctx.subject}
                variant={variant}
                width={size === 'l' ? 'auto' : 'full'}
                options={teams}
                defaultValue={variant === 'ghost' ? 'data' : undefined}
              />
            </FormField>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Choices({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="picker-stage">
      <TeamAssignment fieldProps={ctx.subject} formProps={ctx.form} surface={ctx.surface} />
    </div>
  );
}

export function Availability({ ctx }: PreviewProps): ReactElement {
  const examples = [
    { title: 'Read-only', readOnly: true, description: 'Managed by the workspace policy.' },
    { title: 'Disabled', disabled: true, description: 'Select a workspace first.' },
    { title: 'Information', status: 'info', message: 'Inherited from the workspace.' },
    { title: 'Confirmed', status: 'success', message: 'This team can receive escalations.' },
    {
      title: 'Warning',
      variant: 'ghost',
      defaultValue: 'network',
      status: 'warning',
      message: 'This team has limited weekend coverage.',
    },
    {
      title: 'Required',
      defaultValue: null,
      required: true,
      status: 'danger',
      message: 'Choose an owning team.',
    },
  ] satisfies readonly {
    title: string;
    defaultValue?: ComboboxProps['defaultValue'];
    variant?: ComboboxProps['variant'];
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    status?: ComboboxProps['status'];
    description?: string;
    message?: string;
  }[];
  return (
    <div className="picker-study-grid">
      {examples.map(({ title, defaultValue = 'data', variant, ...field }) => (
        <PickerStudy key={title} title={title}>
          <FormField label="Owning team" {...field}>
            <Combobox
              {...ctx.subject}
              options={teams}
              defaultValue={defaultValue}
              variant={variant}
            />
          </FormField>
        </PickerStudy>
      ))}
    </div>
  );
}

export function Responses({ ctx }: PreviewProps): ReactElement {
  const unavailableGroup = teams.find((section) => section.label === 'Operations')!;
  const unavailable = {
    ...unavailableGroup,
    options: unavailableGroup.options.filter((option) => option.disabled),
  };
  const examples = [
    { title: 'Waiting for a query', minimumQueryLength: 2 },
    { title: 'Searching', defaultInputValue: 'edge', loading: true },
    { title: 'No matches', defaultInputValue: 'mobile' },
    {
      title: 'Results unavailable',
      defaultInputValue: 'edge',
      searchError: 'The team directory is temporarily unavailable.',
    },
    { title: 'Empty catalog', options: [] },
    { title: 'Current result unavailable', options: [unavailable], defaultValue: 'office' },
  ] satisfies readonly (Partial<ComboboxProps> & { title: string })[];
  return (
    <div className="picker-study-grid">
      {examples.map(({ title, options = teams, ...field }) => (
        <PickerStudy key={title} title={title}>
          <FormField label="Owning team">
            <Combobox {...ctx.subject} options={options} {...field} />
          </FormField>
        </PickerStudy>
      ))}
    </div>
  );
}

export function Overflow({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="picker-study-grid">
      <PickerStudy title="Wrapping rows in a capped panel">
        <FormField label="Escalation team" size="s">
          <Combobox
            {...ctx.subject}
            options={[longTeam, ...teams, regionalTeams]}
            defaultValue={longTeam.value}
          />
        </FormField>
      </PickerStudy>
      <PickerStudy title="Large field and wrapped details">
        <FormField label="Escalation team" size="l">
          <Combobox
            {...ctx.subject}
            options={[longTeam]}
            defaultValue={longTeam.value}
            variant="ghost"
          />
        </FormField>
      </PickerStudy>
    </div>
  );
}
