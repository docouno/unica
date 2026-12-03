import type { ReactElement } from 'react';
import { Autocomplete, FormField, Text } from '@docouno/unica';
import type { AutocompleteProps } from '@docouno/unica';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import type { PreviewProps } from '../../workbench/types.js';
import { PickerStudy } from '../shared/picker-study.js';
import { blocks } from './block-commands.js';
import { titles } from './document-titles.js';

export function AutocompleteRoles({ ctx }: PreviewProps): ReactElement {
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
              label={`Document title · ${size.toUpperCase()}`}
              size={size}
              data-picker-intrinsic={size === 'l' ? '' : undefined}
            >
              <Autocomplete
                {...ctx.subject}
                variant={variant}
                width={size === 'l' ? 'auto' : 'full'}
                options={titles}
                defaultValue={variant === 'ghost' ? 'Release notes' : undefined}
                browsable={size === 's'}
              />
            </FormField>
          ))}
        </div>
      ))}
    </div>
  );
}

export function AutocompleteRows({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="picker-study-grid">
      <PickerStudy title="Plain suggestions">
        <FormField label="Document title">
          <Autocomplete {...ctx.subject} options={titles} defaultValue="Release" browsable />
        </FormField>
      </PickerStudy>
      <PickerStudy title="Grouped commands">
        <FormField label="Insert a block" size="s">
          <Autocomplete
            {...ctx.subject}
            options={blocks}
            variant="ghost"
            iconLeft={MagnifyingGlassIcon}
            defaultValue="/"
            browsable
          />
        </FormField>
      </PickerStudy>
    </div>
  );
}

export function AutocompleteAvailability({ ctx }: PreviewProps): ReactElement {
  const examples = [
    {
      title: 'Read-only',
      defaultValue: 'Incident notes',
      readOnly: true,
      description: 'Managed by the document owner.',
    },
    {
      title: 'Disabled',
      defaultValue: 'Weekly planning',
      disabled: true,
      description: 'This draft was archived.',
    },
    {
      title: 'Information',
      defaultValue: 'Weekly planning',
      status: 'info',
      message: 'Suggestions come from your recent drafts.',
    },
    {
      title: 'Confirmed',
      defaultValue: 'Incident follow-up',
      status: 'success',
      message: 'Title saved.',
    },
    {
      title: 'Warning',
      defaultValue: 'Untitled notes',
      variant: 'ghost',
      status: 'warning',
      message: 'This title is already in use.',
    },
    { title: 'Required', required: true, status: 'danger', message: 'Enter a title to continue.' },
  ] satisfies readonly {
    title: string;
    defaultValue?: AutocompleteProps['defaultValue'];
    variant?: AutocompleteProps['variant'];
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    status?: AutocompleteProps['status'];
    description?: string;
    message?: string;
  }[];
  return (
    <div className="picker-study-grid">
      {examples.map(({ title, defaultValue, variant, ...field }) => (
        <PickerStudy key={title} title={title}>
          <FormField label="Document title" {...field}>
            <Autocomplete
              {...ctx.subject}
              options={titles}
              defaultValue={defaultValue}
              variant={variant}
            />
          </FormField>
        </PickerStudy>
      ))}
    </div>
  );
}

export function AutocompleteResponses({ ctx }: PreviewProps): ReactElement {
  const unavailable = blocks
    .flatMap((section) => section.options)
    .filter((option) => option.disabled);
  const examples = [
    { title: 'Waiting for a query', defaultValue: 'R', minimumQueryLength: 2 },
    { title: 'Searching', defaultValue: 'Release ', loading: true },
    { title: 'No matching suggestions', defaultValue: 'Rollout report' },
    {
      title: 'Suggestions unavailable',
      defaultValue: 'Release',
      searchError: 'Recent drafts are temporarily unavailable.',
    },
    { title: 'No recent suggestions', options: [] },
    { title: 'Suggestion unavailable', options: unavailable, defaultValue: '/gallery' },
  ] satisfies readonly (Partial<AutocompleteProps> & { title: string })[];
  return (
    <div className="picker-study-grid">
      {examples.map(({ title, options = titles, ...field }) => (
        <PickerStudy key={title} title={title}>
          <FormField label="Document title">
            <Autocomplete {...ctx.subject} options={options} {...field} browsable />
          </FormField>
        </PickerStudy>
      ))}
    </div>
  );
}

export function AutocompleteOverflow({ ctx }: PreviewProps): ReactElement {
  const longTitle = 'International release readiness and deployment verification notes';
  const longBlock = {
    value: 'release',
    label: 'International release checklist',
    description: 'Track deployment readiness, rollback owners, and follow-up checks.',
    insertText: '/release',
    shortcut: '/release',
  };
  return (
    <div className="picker-study-grid">
      <PickerStudy title="Long plain text">
        <FormField label="Document title" size="l">
          <Autocomplete
            {...ctx.subject}
            options={[{ value: 'long', label: longTitle }]}
            defaultValue={longTitle}
            browsable
          />
        </FormField>
      </PickerStudy>
      <PickerStudy title="Wrapped command and shortcut">
        <FormField label="Insert a block">
          <Autocomplete
            {...ctx.subject}
            variant="ghost"
            options={[longBlock, ...blocks]}
            defaultValue="/"
            browsable
          />
        </FormField>
      </PickerStudy>
    </div>
  );
}
