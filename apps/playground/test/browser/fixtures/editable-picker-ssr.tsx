import type { JSX } from 'react';
import { Autocomplete, Combobox, FormField } from '@docouno/unica';

export default function EditablePickerSsr(): JSX.Element {
  return (
    <form id="server-choices" onSubmit={(event) => event.preventDefault()}>
      <FormField label="Server team" required description="Select a team.">
        <Combobox
          name="team"
          defaultValue=""
          selectedLabels={{ '': 'Team with an empty ID' }}
          options={[]}
        />
      </FormField>
      <FormField label="Unselected team">
        <Combobox name="unselected" options={[]} />
      </FormField>
      <FormField label="Server title">
        <Autocomplete name="title" defaultValue={'A\r\nB'} options={[]} />
      </FormField>
      <fieldset disabled>
        <Combobox aria-label="Unavailable team" loading options={[]} />
        <Autocomplete aria-label="Unavailable title" loading options={[]} />
      </fieldset>
    </form>
  );
}
