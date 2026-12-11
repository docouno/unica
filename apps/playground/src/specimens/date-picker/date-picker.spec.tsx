import {
  size,
  variant,
  width,
  status,
  required,
  disabled,
  readOnly,
  clearable,
  loading,
  eventProp,
} from '../control-props.js';
import { defineComponent } from '../../workbench/types.js';
import { DatePicker, FormField } from '@docouno/unica';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { previewProps, previewText } from '../preview-code.js';
import {
  Anatomy,
  CompactProperty,
  FieldStates,
  Panels,
  Locales,
  LivePickers,
} from './date-picker.examples.js';
import { ReviewSchedule } from './review-schedule.js';
import scheduleSource from './review-schedule.tsx?raw';
import './date-picker-matrix.css';

const reviewDate = '2026-09-16';
const messages = {
  neutral: '',
  info: 'Review dates use the local calendar.',
  success: 'The review date is confirmed.',
  warning: 'Check this date with the review owner.',
  danger: 'Choose a different review date.',
};

export default defineComponent({
  id: 'date-picker',
  title: 'DatePicker',
  category: 'Selection & Pickers',
  status: 'UI',
  form: 'wrap',
  componentName: 'DatePicker',
  summary:
    'Type a local date, paste an ISO date or choose a day from the calendar. Keep an invalid draft available for correction.',
  props: {
    variant,
    size,
    width: { ...width, description: 'Fill the slot or fit the local date and controls.' },
    locale: {
      kind: 'enum',
      group: 'Content',
      description: 'Locale used for numeric input and calendar labels.',
      default: 'en-GB',
      publicType: 'string',
      choices: [
        { value: 'en-GB', label: 'English (UK)' },
        { value: 'en-US', label: 'English (US)' },
        { value: 'de-DE', label: 'German' },
      ],
    },
    clearable,
    required,
    readOnly: { ...readOnly, description: 'Inspect the calendar while keeping the accepted date.' },
    disabled,
    status: {
      ...status,
      description: 'Set a fixed feedback message. Local date validation takes precedence.',
    },
    loading,
    onValueChange: eventProp(
      'Receives the accepted ISO date, or null when cleared.',
      '(date) => console.log(date)',
      '(value: string | null) => void',
    ),
  },
  constraints: [
    {
      kind: 'ignored',
      when: { disabled: true },
      affects: ['status', 'loading'],
      reason: 'A disabled field suppresses its status and loading indicators.',
    },
    {
      kind: 'ignored',
      when: { readOnly: true },
      affects: ['clearable'],
      reason: 'A read-only field keeps its current value and hides the clear action.',
    },
  ],
  render: withOverlaySurface(({ ctx, values }) => {
    const message = !values.disabled && messages[values.status];
    return (
      <FormField
        label={values.variant === 'ghost' ? 'Inline review date' : 'Review date'}
        status={values.status}
        message={message ? <bdi>{message}</bdi> : undefined}
      >
        <DatePicker
          {...values}
          {...ctx.subject}
          name="reviewDate"
          data-date-picker-comparison=""
          style={{ maxInlineSize: 'min(100%, 22rem)' }}
          defaultValue={reviewDate}
          today="2026-09-16"
          onValueChange={ctx.action('onValueChange')}
        />
      </FormField>
    );
  }, 'border-box'),
  code: (values) => {
    const attrs = previewProps(values, {
      size: 'm',
      variant: 'default',
      width: 'full',
      status: 'neutral',
      locale: 'en-GB',
      clearable: false,
      required: false,
      readOnly: false,
      disabled: false,
      loading: false,
    });
    const message = !values.disabled && messages[values.status];
    return `import { DatePicker, FormField } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function ReviewDate() {
  return <FormField label="${values.variant === 'ghost' ? 'Inline review date' : 'Review date'}" status="${values.status}"${message ? ` message={<bdi>${previewText(message)}</bdi>}` : ''}>
    <DatePicker defaultValue="${reviewDate}"${attrs} onValueChange={(date) => console.log(date)} />
  </FormField>;
}`;
  },
  states: [
    {
      id: 'fields',
      title: 'Field roles and sizes',
      caption:
        'Compare form and inline fields at each density. Type a local date or paste an ISO date, then leave the field to format it.',
      rows: 'size',
      cols: 'variant',
      fixed: { clearable: true },
    },
  ],
  cases: [
    {
      id: 'anatomy',
      title: 'Date and calendar',
      surface: 'base',
      kind: 'surface',
      mode: 'live',
      reset: true,
      caption:
        'The base field starts on September 16 with its calendar open. Select a day to update the date and close the panel. The calendar button reopens it.',
      render: Anatomy,
    },
    {
      id: 'states',
      title: 'Field states and feedback',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'Try pointer and keyboard editing in the first fields. The warning, success and information examples demonstrate authored feedback. A read-only date opens for inspection.',
      render: withOverlaySurface(FieldStates, 'border-box'),
    },
    {
      id: 'panels',
      title: 'Base fields and floating calendar panels',
      surface: 'base',
      kind: 'surface',
      mode: 'live',
      reset: true,
      caption:
        'Open any field’s calendar to inspect it in the floating panel. Compare an empty date, a six-week month, a restricted window and a read-only selection. Choose a day in an editable panel to confirm it.',
      render: Panels,
    },
    {
      id: 'locales',
      title: 'Local dates and constrained space',
      kind: 'content',
      mode: 'live',
      reset: true,
      caption:
        'Enter a US date as MM/DD/YYYY or a German date as DD.MM.YYYY. In the narrow field, the label and feedback wrap while the numeric date stays on one line.',
      render: withOverlaySurface(Locales, 'border-box'),
    },
    {
      id: 'compact-property',
      title: 'Review date in a property row',
      kind: 'content',
      mode: 'live',
      reset: true,
      caption:
        'The field fits the date and calendar actions. In a narrow inspector the field wraps beneath its label.',
      render: withOverlaySurface(CompactProperty, 'border-box'),
    },
    {
      id: 'live',
      title: 'Anchored calendar',
      surface: 'overlay',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'Type 31/02/2026 and leave the field. Open the calendar with the button or Alt+Down and choose a valid date. Escape returns to the trigger. Clicking outside dismisses the panel.',
      render: LivePickers,
    },
  ],
  compositions: [
    {
      id: 'schedule',
      title: 'Schedule a review',
      mode: 'live',
      reset: true,
      caption:
        'Schedule an optional review by typing a valid date or choosing a day. The schedule keeps the last accepted date while you correct an invalid draft. Clear the date to remove the review.',
      render: withOverlaySurface(
        ({ ctx }) => <ReviewSchedule pickerProps={ctx.subject} />,
        'border-box',
      ),
      code: scheduleSource.replace('useState<string | null>', 'useState'),
    },
  ],
});
