import { FormField, TagsInput } from '@docouno/unica';
import type { TagsInputProps } from '@docouno/unica';
import {
  size,
  variant,
  status,
  disabled,
  readOnly,
  required,
  loading,
  eventProp,
} from '../control-props.js';
import { defineComponent } from '../../workbench/types.js';
import { previewProps } from '../preview-code.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  TagsAnatomy,
  TagsAvailability,
  TagsBatches,
  TagsDrafts,
  TagsFeedback,
  TagsInteraction,
  TagsOverflow,
  TagsRoles,
  TagsShape,
  TagsSubmission,
  TagsSurfaces,
} from './tags-input.examples.js';
import { TopicFilter } from './topic-filter.js';
import filterSource from './topic-filter.tsx?raw';
import { RecipientList } from './recipient-list.js';
import recipientsSource from './recipient-list.tsx?raw';

const startingTopics = { topics: ['Design', 'Research'], empty: [] };
const messages = {
  neutral: '',
  info: 'Topics are visible to everyone with access.',
  success: 'The reviewer approved the topics.',
  warning: 'Changes to these topics need review.',
  danger: 'The reviewer requested a correction.',
};

export default defineComponent({
  id: 'tags-input',
  title: 'TagsInput',
  category: 'Selection & Pickers',
  status: 'UI',
  summary:
    'Edit an ordered set of free-form tags. Enter or Add accepts the draft. Rejected batches stay available for correction.',
  componentName: 'TagsInput',
  form: 'owned',
  props: {
    size,
    variant,
    status,
    disabled,
    readOnly: {
      ...readOnly,
      description:
        'Project the committed values as selectable text and preserve any unadded draft separately.',
    },
    required,
    loading: {
      ...loading,
      description:
        'Pause adding and removing tags. The draft stays editable and accepted tags stay in FormData.',
    },
    value: {
      kind: 'slot',
      group: 'Value',
      publicType: 'readonly string[]',
      default: 'local',
      description:
        'An ordered list held by the application. This example logs the request and keeps the list fixed.',
      choices: [
        { value: 'local', label: 'Local list', code: 'undefined' },
        {
          value: 'topics',
          label: 'Owner holds Design and Research',
          code: "['Design', 'Research']",
        },
        { value: 'empty', label: 'Owner holds an empty list', code: '[]' },
      ],
    },
    defaultValue: {
      kind: 'slot',
      group: 'Content',
      publicType: 'readonly string[]',
      default: 'topics',
      description:
        'Initial accepted tags and the native reset baseline. Omit to start with an empty list.',
      choices: [
        { value: 'topics', label: 'Design and Research', code: "['Design', 'Research']" },
        { value: 'empty', label: 'No topics', code: '[]' },
      ],
    },
    inputValue: {
      kind: 'slot',
      group: 'Value',
      publicType: 'string',
      default: 'local',
      description: 'The application owns the draft independently of the list.',
      choices: [
        { value: 'local', label: 'Local draft', code: 'undefined' },
        { value: 'notes', label: 'Owner holds Field notes', code: "'Field notes'" },
        { value: 'empty', label: 'Owner holds an empty draft', code: "''" },
      ],
    },
    defaultInputValue: {
      kind: 'string',
      group: 'Content',
      default: '',
      examples: ['', 'Field notes'],
      description:
        'Uncommitted text in the editor when the field first opens. Editing the draft does not change the accepted tags.',
    },
    maxTags: {
      kind: 'number',
      group: 'Availability',
      default: 5,
      examples: [2, 5, 10],
      description:
        'This example allows five tags. Omit maxTags for unlimited capacity. Limits round down to a minimum of zero. Lowering the limit keeps existing tags.',
    },
    name: {
      kind: 'string',
      group: 'Form',
      default: 'topic',
      description: 'One native form entry per accepted value, in acceptance order.',
    },
    placeholder: {
      kind: 'string',
      group: 'Content',
      default: '',
      description: 'Hint shown by the draft editor when it is empty.',
    },
    normalizeTag: {
      kind: 'slot',
      group: 'Validation',
      default: 'none',
      publicType: '(value: string) => string',
      description: 'Normalize each trimmed candidate before duplicate detection and validation.',
      choices: [
        { value: 'none', label: 'Keep case', code: 'undefined' },
        { value: 'lowercase', label: 'Lowercase', code: '(value) => value.toLowerCase()' },
      ],
    },
    validate: {
      kind: 'slot',
      group: 'Validation',
      default: 'none',
      publicType: '(value: string) => string | undefined',
      description: 'Return a readable reason to reject the whole batch.',
      choices: [
        { value: 'none', label: 'Any topic', code: 'undefined' },
        {
          value: 'length',
          label: 'Limit each topic to 40 characters',
          code: "(value) => value.length > 40 ? 'Use 40 or fewer characters.' : undefined",
        },
      ],
    },
    messages: {
      kind: 'slot',
      group: 'Content',
      default: 'standard',
      publicType: "TagsInputProps['messages']",
      description: 'Override action, feedback, capacity and announcement strings.',
      choices: [
        { value: 'standard', label: 'Standard copy', code: 'undefined' },
        { value: 'topic', label: 'Topic action', code: "{ add: 'Add topic' }" },
      ],
    },
    onValueChange: eventProp(
      'Receives an ordered proposal after addition or removal.',
      '(values) => console.log(values)',
      '(values: readonly string[]) => void',
    ),
    onInputValueChange: eventProp(
      'Receives the current uncommitted text, including the empty string after acceptance.',
      '(draft) => console.log(draft)',
      '(draft: string) => void',
    ),
  },
  constraints: [
    {
      kind: 'ignored',
      when: { disabled: true },
      affects: ['status', 'loading', 'required'],
      reason: 'A disabled field keeps accepted values visible and leaves native validation.',
    },
    {
      kind: 'ignored',
      when: { readOnly: true },
      affects: ['loading', 'required'],
      reason: 'A read-only field projects the accepted values and submits them without validation.',
    },
    ...(['topics', 'empty'] as const).map((value) => ({
      kind: 'precedence' as const,
      when: { value },
      affects: ['defaultValue'],
      reason: 'A controlled list has no separate default.',
    })),
    ...(['notes', 'empty'] as const).map((inputValue) => ({
      kind: 'precedence' as const,
      when: { inputValue },
      affects: ['defaultInputValue'],
      reason: 'A controlled draft has no separate default.',
    })),
  ],
  render: withOverlaySurface(({ values, ctx }) => {
    const {
      value,
      inputValue,
      defaultValue,
      defaultInputValue,
      normalizeTag,
      validate,
      messages: copy,
      ...props
    } = values;
    const tags =
      value === 'local'
        ? { defaultValue: startingTopics[defaultValue] }
        : { value: startingTopics[value] };
    const draft =
      inputValue === 'local'
        ? { defaultInputValue }
        : { inputValue: inputValue === 'notes' ? 'Field notes' : '' };
    const callbacks: Pick<TagsInputProps, 'normalizeTag' | 'validate'> = {
      normalizeTag: normalizeTag === 'lowercase' ? (tag) => tag.toLowerCase() : undefined,
      validate:
        validate === 'length'
          ? (tag) => (tag.length > 40 ? 'Use 40 or fewer characters.' : undefined)
          : undefined,
    };
    return (
      <form {...ctx.form}>
        <FormField
          controlId={ctx.id}
          label="Topics"
          message={messages[values.status] && <bdi>{messages[values.status]}</bdi>}
          required={values.required}
          status={values.status}
          size={values.size}
          disabled={values.disabled}
        >
          <TagsInput
            {...props}
            {...tags}
            {...draft}
            {...callbacks}
            {...ctx.subject}
            data-tags-input-example=""
            key={JSON.stringify([value, inputValue, defaultValue, defaultInputValue])}
            messages={copy === 'topic' ? { add: 'Add topic' } : undefined}
            onValueChange={ctx.action('onValueChange')}
            onInputValueChange={ctx.action('onInputValueChange')}
          />
        </FormField>
      </form>
    );
  }, 'border-box'),
  code: ({
    value,
    inputValue,
    defaultValue,
    defaultInputValue,
    maxTags,
    normalizeTag,
    validate,
    messages: copy,
    status,
    disabled,
    required,
    ...values
  }) => {
    const attrs = previewProps(values, {
      size: 'm',
      variant: 'default',
      readOnly: false,
      loading: false,
      placeholder: '',
    });
    const list =
      value === 'local'
        ? `defaultValue={${JSON.stringify(startingTopics[defaultValue])}}`
        : `value={${JSON.stringify(startingTopics[value])}}`;
    const draft =
      inputValue === 'local'
        ? defaultInputValue
          ? ` defaultInputValue={${JSON.stringify(defaultInputValue)}}`
          : ''
        : ` inputValue={${JSON.stringify(inputValue === 'notes' ? 'Field notes' : '')}}`;
    const normalize =
      normalizeTag === 'lowercase' ? ' normalizeTag={(value) => value.toLowerCase()}' : '';
    const check =
      validate === 'length'
        ? " validate={(value) => value.length > 40 ? 'Use 40 or fewer characters.' : undefined}"
        : '';
    const messageOverrides = copy === 'topic' ? ' messages={{ add: "Add topic" }}' : '';
    const fieldAttrs = previewProps(
      { status, disabled, required },
      {
        status: 'neutral',
        disabled: false,
        required: false,
      },
    );
    const feedback = messages[status]
      ? ` message={<bdi>{${JSON.stringify(messages[status])}}</bdi>}`
      : '';
    return `import { FormField, TagsInput } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function TopicEditor() {
  return (
    <FormField label="Topics"${fieldAttrs}${feedback}>
      <TagsInput ${list}${draft} maxTags={${Math.max(0, Math.floor(maxTags))}}${attrs}${normalize}${check}${messageOverrides} onValueChange={(value) => console.log(value)} onInputValueChange={(input) => console.log(input)} />
    </FormField>
  );
}`;
  },
  states: [
    {
      id: 'roles',
      rows: 'size',
      group: 'variant',
      title: 'Default and ghost by size',
      caption:
        'Compare the same two accepted topics and a five-tag limit across the three field sizes.',
    },
  ],
  cases: [
    {
      id: 'field-roles',
      title: 'Populated and empty fields',
      kind: 'content',
      mode: 'live',
      reset: true,
      caption:
        'Compare Research at S, M and L in a default form field and a ghost inline property. Each column ends with an empty field and its acceptance instructions. At 100% text on a fine pointer, a single row uses the 30, 40 and 48px minimum heights.',
      render: withOverlaySurface(TagsRoles, 'border-box'),
    },
    {
      id: 'shape',
      title: 'Standalone & field geometry',
      caption:
        'Compare the same values as standalone Tags and inset field tokens at S, M and L. Removing a value from either view updates both. New subjects can be added inside the field.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      render: withOverlaySurface(TagsShape, 'border-box'),
    },
    {
      id: 'anatomy',
      title: 'Anatomy, wrapping & shared rhythm',
      caption:
        'Edit the shared field and domain examples. The three pinned control groups compare each size with a collection title and a Save button.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      render: withOverlaySurface(TagsAnatomy, 'border-box'),
    },
    {
      id: 'interaction',
      title: 'Hover, press & focus',
      caption:
        'Hover either field, then use Tab and the arrow keys to move between the editor, remove actions and Add.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      render: withOverlaySurface(TagsInteraction, 'border-box'),
    },
    {
      id: 'feedback',
      title: 'Status & clear correction',
      caption:
        'Compare application feedback above. Choose Add on the invalid domain or duplicate topic below to see the specific reason, then correct it. Accepted tags keep their ordinary appearance.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      render: withOverlaySurface(TagsFeedback, 'border-box'),
    },
    {
      id: 'batches',
      title: 'Batch acceptance & repair',
      caption:
        'Load either recipient draft above. Correct the rejected line and choose Add. A newline separates values while spaces and commas remain part of a tag. A batch must fit in full.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      actions: [
        { id: 'rejected', label: 'Load rejected batch' },
        { id: 'valid', label: 'Load valid batch' },
      ],
      render: withOverlaySurface(TagsBatches, 'border-box'),
    },
    {
      id: 'availability',
      title: 'Capacity, reading & availability',
      caption:
        'Remove a tag to free a place at capacity. Switch the Subjects field to read only to copy all accepted values. Returning to editing restores the separate draft.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      controls: {
        readOnly: { kind: 'boolean', label: 'Read only subjects', default: false },
        loading: { kind: 'boolean', label: 'Loading participants', default: true },
      },
      render: withOverlaySurface(TagsAvailability, 'border-box'),
    },
    {
      id: 'overflow',
      title: 'Long values, drafts & direction',
      caption:
        'Long values wrap in place. Inspect the multilingual tags in either reading direction or scroll a bounded draft without moving Add.',
      kind: 'content',
      mode: 'live',
      reset: true,
      render: withOverlaySurface(TagsOverflow, 'border-box'),
    },
    {
      id: 'drafts',
      title: 'Bounded drafts & native scroll',
      caption:
        'Compare short and two-line drafts with bounded S, M and L drafts in both field roles. Scroll the longer text while Add stays beside the last visible line.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      render: withOverlaySurface(TagsDrafts, 'border-box'),
    },
    {
      id: 'surfaces',
      title: 'Base & overlay materials',
      caption:
        'Compare default and ghost topics beside a collection title. The base card and floating panel each supply the material around their fields.',
      kind: 'surface',
      mode: 'live',
      reset: true,
      surface: 'overlay',
      overlayStage: true,
      render: TagsSurfaces,
    },
    {
      id: 'submission',
      title: 'Explicit acceptance & draft protection',
      caption:
        'Continue with an unadded draft to see the form request a correction. Add or clear it, then continue to inspect the submitted topics in their accepted order.',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      render: withOverlaySurface(TagsSubmission, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'topic-filter',
      title: 'Filter notes by topic',
      mode: 'live',
      reset: true,
      caption:
        'Research includes two notes. Add Design to include Type specimens, or remove every topic to see the complete list. Draft text takes effect only after acceptance.',
      render: withOverlaySurface(
        ({ ctx }) => <TopicFilter fieldProps={ctx.subject} />,
        'border-box',
      ),
      code: filterSource,
    },
    {
      id: 'recipient-list',
      title: 'Preview a recipient list',
      mode: 'live',
      reset: true,
      caption:
        'Add addresses one per line, then preview the list in acceptance order. An incomplete address holds the entire batch for correction. The native form reads only the accepted recipients.',
      render: withOverlaySurface(
        ({ ctx }) => <RecipientList fieldProps={ctx.subject} />,
        'border-box',
      ),
      code: recipientsSource,
    },
  ],
});
