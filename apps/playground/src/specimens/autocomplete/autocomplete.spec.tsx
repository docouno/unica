import { Autocomplete, FormField } from '@docouno/unica';
import { defineComponent } from '../../workbench/types.js';
import { eventProp, toggle } from '../control-props.js';
import { previewProps } from '../preview-code.js';
import { editablePickerConstraints, editablePickerControls } from '../shared/picker-controls.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  AutocompleteAvailability,
  AutocompleteOverflow,
  AutocompleteResponses,
  AutocompleteRoles,
  AutocompleteRows,
} from './autocomplete.examples.js';
import { titles } from './document-titles.js';
import { FreeTitle } from './free-title.js';
import { InsertBlock } from './insert-block.js';
import { RemoteTitle } from './remote-title.js';
import commandsSource from './block-commands.ts?raw';
import freeTitleSource from './free-title.tsx?raw';
import insertSource from './insert-block.tsx?raw';
import titlesSource from './document-titles.ts?raw';
import './autocomplete-matrix.css';

const messages = {
  neutral: '',
  info: 'Suggestions come from your recent drafts.',
  success: 'The title check passed.',
  warning: 'A draft already uses this title.',
  danger: 'Choose a different title before sharing.',
};

export default defineComponent({
  id: 'autocomplete',
  title: 'Autocomplete',
  category: 'Selection & Pickers',
  status: 'UI',
  summary:
    'Edit free text and optionally complete it with a plain suggestion or a grouped command.',
  componentName: 'Autocomplete',
  form: 'owned',
  props: {
    ...editablePickerControls,
    browsable: toggle('Interaction', 'Show a control to browse the available suggestions.'),
    onValueChange: eventProp(
      'Receives the edited or inserted text.',
      '(text) => console.log(text)',
      '(text: string) => void',
    ),
    onSelect: eventProp(
      'Receives the original option when the user accepts a suggestion.',
      '(option) => console.log(option.value)',
      '(option: AutocompleteOption) => void',
    ),
  },
  constraints: [
    ...editablePickerConstraints,
    {
      kind: 'ignored',
      when: { readOnly: true },
      affects: ['browsable'],
      reason: 'The browse action is available while editing.',
    },
  ],
  render: withOverlaySurface(({ values, ctx }) => {
    const { size, status, disabled, readOnly, required, ...picker } = values;
    return (
      <form {...ctx.form} style={{ inlineSize: '100%' }}>
        <FormField
          controlId={ctx.id}
          label="Document title"
          size={size}
          status={status}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          message={messages[status]}
        >
          <Autocomplete
            {...picker}
            {...ctx.subject}
            data-autocomplete-comparison=""
            name="title"
            options={titles}
            defaultValue="Release notes"
            onValueChange={ctx.action('onValueChange')}
            onSelect={(option) => ctx.action('onSelect')(option.value)}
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
      browsable: false,
    });
    return `import { Autocomplete, FormField } from '@docouno/unica';
import '@docouno/unica/styles.css';
${titlesSource.trim()}

export function DocumentTitle() {
  return (
    <FormField label="Document title"${fieldAttrs}>
      <Autocomplete
        name="title"
        options={titles}
        defaultValue="Release notes"${pickerAttrs}
        onValueChange={(text) => console.log(text)}
        onSelect={(option) => console.log(option.value)}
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
      caption: 'Compare the bordered form field and inline editing role at each density.',
    },
  ],
  cases: [
    {
      id: 'recent-titles',
      title: 'Browsing, recent titles and intrinsic width',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'The small fields offer a browse action. The inline fields start with a recent title, and the large fields cap their width at 20rem.',
      render: withOverlaySurface(AutocompleteRoles, 'border-box'),
    },
    {
      id: 'rows',
      title: 'Plain and grouped suggestions',
      overlayStage: true,
      kind: 'behavior',
      mode: 'live',
      caption:
        'Open each panel and use the arrow keys to compare plain text with the description, glyph and shortcut in a grouped command.',
      render: withOverlaySurface(AutocompleteRows, 'border-box'),
    },
    {
      id: 'availability',
      title: 'Availability and validation',
      kind: 'behavior',
      mode: 'pinned',
      caption:
        'Compare locked and disabled fields with four feedback tones. Each message describes the document title shown above it.',
      render: withOverlaySurface(AutocompleteAvailability, 'border-box'),
    },
    {
      id: 'responses',
      title: 'Suggestion feedback',
      overlayStage: true,
      kind: 'behavior',
      mode: 'live',
      caption:
        'Open each panel to inspect search progress, minimum query length, empty results, failed lookup and unavailable commands.',
      render: withOverlaySurface(AutocompleteResponses, 'border-box'),
    },
    {
      id: 'overflow',
      title: 'Long labels and shortcuts',
      overlayStage: true,
      kind: 'content',
      mode: 'live',
      caption:
        'The entered title stays on one line. Open the command panel to inspect how descriptions wrap and shortcuts move below the label at narrow widths.',
      render: withOverlaySurface(AutocompleteOverflow, 'border-box'),
    },
    {
      id: 'remote-search',
      title: 'Remote suggestions and form reset',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      controls: {
        cancelReset: { kind: 'boolean', label: 'Cancel form reset', default: false },
      },
      caption:
        'Search for “release” and immediately type “incident” or reset the form. Only current results can be selected. Search for “outage” to see a result from the server’s synonyms.',
      render: withOverlaySurface(RemoteTitle, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'free-text',
      title: 'Free text and recent titles',
      surface: 'overlay',
      mode: 'live',
      reset: true,
      caption:
        'Save your own title or complete it from recent drafts. Escape dismisses suggestions and keeps your text.',
      code: freeTitleSource.replace(
        "import { titles } from './document-titles.js';",
        titlesSource.trim(),
      ),
      render: ({ ctx }) => (
        <div className="picker-stage">
          <FreeTitle fieldProps={ctx.subject} formProps={ctx.form} surface={ctx.surface} />
        </div>
      ),
    },
    {
      id: 'editor',
      title: 'Insert a block',
      surface: 'overlay',
      mode: 'live',
      reset: true,
      caption:
        'Type / to browse block commands. Choose a suggestion or press Enter on a complete command to confirm the insertion. The image gallery is unavailable.',
      code: insertSource.replace(
        "import { blocks } from './block-commands.js';",
        commandsSource.trim(),
      ),
      render: ({ ctx }) => (
        <div className="picker-stage">
          <InsertBlock fieldProps={ctx.subject} formProps={ctx.form} surface={ctx.surface} />
        </div>
      ),
    },
  ],
});
