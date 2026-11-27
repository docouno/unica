import { Combobox, FormField } from '@docouno/unica';
import { defineComponent } from '../../workbench/types.js';
import { eventProp } from '../control-props.js';
import { previewProps } from '../preview-code.js';
import { editablePickerConstraints, editablePickerControls } from '../shared/picker-controls.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { Availability, Choices, Overflow, Responses, Roles } from './combobox.examples.js';
import { RemoteTeam } from './remote-team.js';
import { TeamAssignment } from './team-assignment.js';
import { teams } from './team-options.js';
import assignmentSource from './team-assignment.tsx?raw';
import teamsSource from './team-options.ts?raw';
import regionsSource from './regional-teams.ts?raw';
import './combobox-matrix.css';

const messages = {
  neutral: '',
  info: 'The owning team receives notifications.',
  success: 'Team selection is available.',
  warning: 'Some teams have limited coverage.',
  danger: 'Choose an owning team before continuing.',
};

export default defineComponent({
  id: 'combobox',
  title: 'Combobox',
  category: 'Selection & Pickers',
  status: 'UI',
  summary:
    'Search a catalog and confirm an option, or restore the previous selection after editing.',
  componentName: 'Combobox',
  form: 'owned',
  props: {
    ...editablePickerControls,
    onValueChange: eventProp(
      'Receives the confirmed option ID or null when the selection is cleared.',
      '(value) => console.log(value)',
      '(value: string | null) => void',
    ),
    onInputValueChange: eventProp(
      'Receives the search draft when it changes. Accepting an option clears the draft.',
      '(query) => console.log(query)',
      '(query: string) => void',
    ),
  },
  constraints: editablePickerConstraints,
  render: withOverlaySurface(({ values, ctx }) => {
    const { size, status, disabled, readOnly, required, ...picker } = values;
    return (
      <form {...ctx.form} style={{ inlineSize: '100%' }}>
        <FormField
          controlId={ctx.id}
          label="Owning team"
          size={size}
          status={status}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          message={messages[status]}
        >
          <Combobox
            {...picker}
            {...ctx.subject}
            data-combobox-comparison=""
            name="team"
            placeholder="Search options"
            options={teams}
            onValueChange={ctx.action('onValueChange')}
            onInputValueChange={ctx.action('onInputValueChange')}
          />
        </FormField>
      </form>
    );
  }, 'border-box'),
  code: ({ size, status, disabled, readOnly, required, ...picker }) => {
    const fieldAttrs = previewProps(
      { size, status, disabled, readOnly, required, message: messages[status] },
      {
        size: 'm',
        status: 'neutral',
        disabled: false,
        readOnly: false,
        required: false,
        message: '',
      },
    );
    const pickerAttrs = previewProps(picker, {
      variant: 'default',
      width: 'full',
      clearable: true,
      loading: false,
      minimumQueryLength: 0,
      searchError: '',
    });
    return `import { Combobox, FormField } from '@docouno/unica';
import '@docouno/unica/styles.css';
${teamsSource.trim()}

export function OwningTeam() {
  return (
    <FormField label="Owning team"${fieldAttrs}>
      <Combobox
        name="team"
        placeholder="Search options"
        options={teams}${pickerAttrs}
        onValueChange={(value) => console.log(value)}
        onInputValueChange={(query) => console.log(query)}
      />
    </FormField>
  );
}`;
  },
  states: [
    {
      id: 'roles',
      rows: 'size',
      cols: 'variant',
      title: 'Roles and sizes',
      caption:
        'Compare the bordered form field with the inline editing role at each density. Open the catalog or type to find an owning team.',
    },
  ],
  cases: [
    {
      id: 'existing-teams',
      title: 'Empty and assigned fields',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'The form fields start empty. Each inline field has a confirmed Data Platform selection. Reopen it to choose another team. Large fields cap their width at 20rem.',
      render: withOverlaySurface(Roles, 'border-box'),
    },
    {
      id: 'choices',
      title: 'Selection and replacement',
      surface: 'overlay',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'Open the catalog to see the check beside Data Platform. Type a replacement and press Escape. Save shows the validation message and Restore returns the previous selection.',
      render: Choices,
    },
    {
      id: 'availability',
      title: 'Availability and validation',
      kind: 'behavior',
      mode: 'pinned',
      caption:
        'Compare read-only and disabled assignments with informational, confirmed, warning and required field feedback.',
      render: withOverlaySurface(Availability, 'border-box'),
    },
    {
      id: 'responses',
      title: 'Search feedback',
      surface: 'overlay',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Open each field to inspect the minimum query, searching, no matches, failed lookup, empty catalog and unavailable selection.',
      render: withOverlaySurface(Responses, 'border-box'),
    },
    {
      id: 'overflow',
      title: 'Long labels and bounded panels',
      surface: 'overlay',
      kind: 'content',
      mode: 'live',
      caption:
        'Open the catalogs to compare wrapping details beside a long confirmed label. Scroll the compact catalog within its height limit.',
      render: withOverlaySurface(Overflow, 'border-box'),
    },
    {
      id: 'remote-search',
      title: 'Remote team directory',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      controls: {
        queryPolicy: {
          kind: 'enum',
          label: 'Query handling',
          default: 'accept',
          choices: [
            { value: 'accept', label: 'Accept as typed' },
            { value: 'trim', label: 'Trim whitespace' },
            { value: 'keep', label: 'Keep current query' },
          ],
        },
      },
      caption:
        'Search for “dns” to find Edge Networking, or type “offline” and retry. The lookup follows the search text accepted by the controlled field.',
      render: withOverlaySurface(RemoteTeam, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'assignment',
      title: 'Team assignment',
      surface: 'overlay',
      mode: 'live',
      reset: true,
      caption:
        'Save the assigned team, then type a replacement. An unconfirmed draft cannot be saved. Restore the previous selection or choose another team and save its assignment.',
      code: assignmentSource
        .replace("import { teams } from './team-options.js';", teamsSource.trim())
        .replace(
          "import { longTeam, regionalTeams } from './regional-teams.js';",
          regionsSource.replace("import { CloudIcon } from '@phosphor-icons/react';", '').trim(),
        ),
      render: ({ ctx }) => (
        <div className="picker-stage">
          <TeamAssignment fieldProps={ctx.subject} formProps={ctx.form} surface={ctx.surface} />
        </div>
      ),
    },
  ],
});
