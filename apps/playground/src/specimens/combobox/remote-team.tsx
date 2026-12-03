import { useState } from 'react';
import type { ReactElement } from 'react';
import { Combobox, FormField } from '@docouno/unica';
import type { ListboxSection } from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';
import { useDemoPickerLookup } from '../shared/picker-lookup.js';
import { teams } from './team-options.js';

function directory(query: string, retry: number) {
  const term = query.trim().toLowerCase();
  if (term === 'offline' && retry === 0) {
    return { options: [], error: 'The team directory did not respond.' };
  }
  if (term === 'offline' || !term) {
    return { options: teams };
  }
  const options: ListboxSection[] = [];
  for (const section of teams) {
    const matches = section.options.filter(
      (option) =>
        option.label.toLowerCase().includes(term) || (option.value === 'network' && term === 'dns'),
    );
    if (matches.length) {
      options.push({ label: section.label, options: matches });
    }
  }
  return { options, delay: term === 'data' ? 1200 : 100 };
}

const selectedLabels = Object.fromEntries(
  teams.flatMap((section) => section.options.map(({ value, label }) => [value, label])),
);

export function RemoteTeam({ ctx }: PreviewProps): ReactElement {
  const [value, setValue] = useState<string | null>('data');
  const [inputValue, setInputValue] = useState('');
  const policy = ctx.story?.controls.queryPolicy;
  const results = useDemoPickerLookup<ListboxSection>({
    query: value === null ? inputValue : '',
    lookup: directory,
  });
  return (
    <div className="picker-stage">
      <div data-picker-intrinsic="" style={{ inlineSize: '100%' }}>
        <FormField label="Remote owning team">
          <Combobox
            {...ctx.subject}
            {...results}
            value={value}
            inputValue={inputValue}
            onValueChange={setValue}
            onInputValueChange={(draft) => {
              if (policy !== 'keep') {
                setInputValue(policy === 'trim' ? draft.trim() : draft);
              }
            }}
            selectedLabels={selectedLabels}
            filter={false}
          />
        </FormField>
      </div>
    </div>
  );
}
