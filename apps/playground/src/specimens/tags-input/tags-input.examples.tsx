import { useId, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  Flex,
  Card,
  FormField,
  Input,
  Stack,
  TagGroup,
  TagsInput,
  Text,
} from '@docouno/unica';
import type { ControlSize, TagsInputProps } from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';
import { ExampleSurface } from '../shared/example-surface.js';
import './tags-input.examples.css';

function ExampleField({
  label,
  description,
  message,
  ...props
}: TagsInputProps & {
  readonly label: string;
  readonly description?: string | undefined;
  readonly message?: string | undefined;
}): ReactElement {
  return (
    <FormField
      label={label}
      description={description && <bdi>{description}</bdi>}
      message={message && <bdi>{message}</bdi>}
      status={props.status}
      size={props.size}
      required={props.required}
      disabled={props.disabled}
    >
      <TagsInput {...props} />
    </FormField>
  );
}

function Example({
  title,
  children,
  inert,
}: {
  readonly inert?: boolean;
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Stack gap={16} inert={inert} style={{ minInlineSize: 0 }}>
      <Text size="caption-l" color="secondary">
        <bdi>{title}</bdi>
      </Text>
      {children}
    </Stack>
  );
}

export function TagsRoles({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="tags-input-examples">
      {(['default', 'ghost'] as const).map((variant) => (
        <Example
          key={variant}
          title={variant === 'default' ? 'Default · form field' : 'Ghost · inline property'}
        >
          <Stack gap={16}>
            {(['s', 'm', 'l'] as const).map((size) => (
              <ExampleField
                {...ctx.subject}
                key={size}
                label={`${size.toUpperCase()} · Topics`}
                variant={variant}
                size={size}
                defaultValue={['Research']}
              />
            ))}
            <ExampleField
              {...ctx.subject}
              label="Empty"
              variant={variant}
              placeholder="Add a topic"
              description="Enter or Add to confirm. Spaces and commas belong to the tag."
            />
          </Stack>
        </Example>
      ))}
    </div>
  );
}

function ShapeComparison({
  size,
  ctx,
}: PreviewProps & { readonly size: ControlSize }): ReactElement {
  const [values, setValues] = useState<readonly string[]>(['Research', 'Field notes']);
  const editor = useRef<HTMLTextAreaElement>(null);
  return (
    <Example title={`${size.toUpperCase()} · same values in two contexts`}>
      <Text size="caption-l" color="secondary">
        Outside the field
      </Text>
      <TagGroup
        size={size}
        items={values.map((value) => ({ id: value, label: value, removeLabel: `Remove ${value}` }))}
        aria-label={`Standalone subjects ${size}`}
        onRemove={(value) => setValues((current) => current.filter((item) => item !== value))}
        emptyFocusRef={editor}
        messages={{ empty: 'No subjects' }}
      />
      <ExampleField
        {...ctx.subject}
        ref={editor}
        size={size}
        label="Inside the field"
        value={values}
        onValueChange={setValues}
        placeholder="Add a subject"
      />
    </Example>
  );
}

export function TagsShape({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="tags-input-examples">
      {(['s', 'm', 'l'] as const).map((size) => (
        <ShapeComparison key={size} size={size} ctx={ctx} />
      ))}
    </div>
  );
}

export function TagsAnatomy({ ctx }: PreviewProps): ReactElement {
  const id = useId();
  return (
    <div className="tags-input-examples">
      <Example title="One shared field">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          defaultValue={['Research', 'Field notes', 'Paris, Texas']}
          defaultInputValue="Oral history"
          description="Accepted tags → draft → Add. The draft and action wrap together."
        />
      </Example>
      <Example title="No selected options or menu">
        <ExampleField
          {...ctx.subject}
          label="Allowed domains"
          defaultValue={['example.org', 'archive.example']}
          placeholder="Add a domain"
          description="A free-form set of strings. Use Combobox for suggestions or a catalog."
        />
      </Example>
      {(['s', 'm', 'l'] as const).map((size) => (
        <Example title={`${size.toUpperCase()} · shared control rhythm`} key={size} inert>
          <Stack gap={16}>
            <FormField controlId={`${id}-title-${size}`} label="Collection title" size={size}>
              <Input id={`${id}-title-${size}`} size={size} defaultValue="Field notes" />
            </FormField>
            <ExampleField {...ctx.subject} size={size} label="Topics" defaultValue={['Research']} />
            <Button size={size} variant="secondary" tone="neutral">
              Save collection
            </Button>
          </Stack>
        </Example>
      ))}
    </div>
  );
}

export function TagsInteraction({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="tags-input-examples">
      {(['default', 'ghost'] as const).map((variant) => (
        <Example title={variant === 'default' ? 'Default' : 'Ghost'} key={variant}>
          <ExampleField
            {...ctx.subject}
            label={variant === 'default' ? 'Topics' : 'Inline topics'}
            variant={variant}
            defaultValue={['Research', 'Interviews']}
            description="Tab into the editor. At its start, use the backward arrow. On an empty draft, Backspace focuses the last ×. A second press removes it. Escape returns to editing."
          />
        </Example>
      ))}
    </div>
  );
}

export function TagsFeedback({ ctx }: PreviewProps): ReactElement {
  return (
    <Stack gap={24}>
      <div className="tags-input-examples" inert>
        <ExampleField
          {...ctx.subject}
          label="Info · visibility"
          status="info"
          defaultValue={['Research']}
          message="Topics are visible to everyone with collection access."
        />
        <ExampleField
          {...ctx.subject}
          label="Success · checked values"
          status="success"
          defaultValue={['example.org']}
          message="All domains are verified."
        />
        <ExampleField
          {...ctx.subject}
          label="Warning · review before sharing"
          status="warning"
          defaultValue={['External reviewers']}
          message="Some recipients are outside your organization."
        />
        <ExampleField
          {...ctx.subject}
          label="Danger · field validation"
          status="danger"
          defaultValue={['example.org']}
          message="Add at least two domains before continuing."
        />
        <ExampleField
          {...ctx.subject}
          label="Required · empty after checking"
          required
          status="danger"
          message="Add at least one topic."
        />
      </div>
      <div className="tags-input-examples">
        <ExampleField
          {...ctx.subject}
          label="Ghost · invalid draft"
          variant="ghost"
          defaultInputValue="example"

          validate={(value) =>
            /^[^\s.]+(?:\.[^\s.]+)+$/.test(value) ? undefined : 'Enter a complete domain.'
          }
        />
        <ExampleField
          {...ctx.subject}
          label="Duplicate · retained draft"
          defaultValue={['Research']}
          defaultInputValue="Research"
        />
      </div>
    </Stack>
  );
}

function validateEmail(value: string): string | undefined {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : 'Enter a complete email address.';
}

export function TagsBatches({ ctx }: PreviewProps): ReactElement {
  const action = ctx.story?.lastAction;
  const rejected = action?.id !== 'valid';
  return (
    <div className="tags-input-examples">
      <Example title="Repair a batch · live local validation">
        <ExampleField
          {...ctx.subject}
          key={action?.seq ?? 0}
          label="Recipients"
          defaultValue={['team@example.org']}
          defaultInputValue={
            rejected
              ? 'editor@example.org\nmissing-domain\nreviewer@example.org'
              : 'editor@example.org\nreviewer@example.org'
          }

          validate={validateEmail}
          maxTags={8}
          description="Use one complete address per line. Correct any rejected line, then add the batch."
        />
      </Example>
      <Example title="Free text · punctuation is content">
        <ExampleField
          {...ctx.subject}
          label="Places"
          defaultValue={['Paris, Texas', 'New York']}
          defaultInputValue="Portland, Maine"
          description="Commas and spaces do not split a tag. Paste one tag per line to add a batch."
        />
      </Example>
      <Example title="Batch at capacity">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          defaultValue={['Research']}
          defaultInputValue={'History\nPhotography\nInterviews'}
          maxTags={3}
        />
      </Example>
      <Example title="Four visible lines · native scroll beyond">
        <ExampleField
          {...ctx.subject}
          label="Recipients"
          defaultInputValue={
            'one@example.org\ntwo@example.org\nincomplete\nthree@example.org\nfour@example.org\nfive@example.org'
          }
          validate={validateEmail}

          description="The text scrolls down to the field edge. Add has its own space beside it. Shift+Enter inserts a line."
        />
      </Example>
    </div>
  );
}

export function TagsAvailability({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="tags-input-examples">
      <Example title="Limit reached · remove to free a place">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          defaultValue={['Research', 'History', 'Photography']}
          maxTags={3}
          description="The field stays readable. Removal and draft editing remain available."
        />
      </Example>
      <Example title="Limit reached · keep a draft">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          defaultValue={['Research', 'History']}
          defaultInputValue="Interviews"
          maxTags={2}
          description="Remove either tag. Add becomes available without retyping the draft."
        />
      </Example>
      <Example title="Read only · all values, no actions">
        <ExampleField
          {...ctx.subject}
          label="Allowed domains"
          defaultValue={[
            'research.example.org',
            'digital-collections.example.org',
            'archive.example.org',
          ]}
          readOnly
          description="Managed by your organization. Full values can be selected and copied."
        />
      </Example>
      <Example title="Read only · preserved unadded text">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          defaultValue={['Research', 'Field notes']}
          defaultInputValue={'Oral history\nUnreviewed material'}
          readOnly
          description="The draft is retained separately and is not part of the accepted values."
        />
      </Example>
      <Example title="Disabled · populated">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          defaultValue={['Research', 'Field notes']}
          disabled
          description="Editing is unavailable while the collection is being transferred."
        />
      </Example>
      <Example title="Disabled · empty Ghost">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          variant="ghost"
          disabled
          description="Choose a collection before adding topics."
        />
      </Example>
      <Example title="Live transition · loading">
        <ExampleField
          {...ctx.subject}
          label="Workshop participants"
          defaultValue={['Facilitator']}
          defaultInputValue={'Reviewer\nObserver\nContributor\nEditor\nCoordinator\nArchivist'}
          loading={ctx.story?.controls.loading === true}
          messages={{ add: 'Add participant to the workshop' }}
          description="Toggle loading and scroll the draft to compare Add and the spinner."
        />
      </Example>
      <Example title="Live transition · editing ↔ reading">
        <ExampleField
          {...ctx.subject}
          label="Subjects"
          defaultValue={['Oral history', 'Paris, Texas']}
          defaultInputValue="Not yet added"
          readOnly={ctx.story?.controls.readOnly === true}
          description={
            ctx.story?.controls.readOnly
              ? 'Select and copy the complete accepted values.'
              : 'The draft stays separate from the accepted values.'
          }
        />
      </Example>
    </div>
  );
}

export function TagsOverflow({ ctx }: PreviewProps): ReactElement {
  const address = 'digital-collections-and-research-coordination@example.org';
  return (
    <div className="tags-input-examples">
      <Example title="Long values · readable in place">
        <ExampleField
          {...ctx.subject}
          label="Recipients"
          defaultValue={[address, 'editor@example.org']}
          description="Complete values wrap inside their tags. Hover and focus keep the layout still."
        />
      </Example>
      <Example title="Long identifier · no hidden text">
        <ExampleField
          {...ctx.subject}
          label="Subjects"
          defaultValue={[
            'Digital preservation and access to community photography collections',
            'archive_2026_11_research_materials_collection_preservation_master',
          ]}
          description="Select the text to copy it. Only the separate × removes a value."
        />
      </Example>
      <Example title="Many values · wrap, never hide">
        <ExampleField
          {...ctx.subject}
          label="Subjects"
          defaultValue={[
            'Research',
            'Oral history',
            'Photography',
            'Architecture',
            'Field notes',
            'Exhibitions',
            'Public archives',
            'Typography',
          ]}
          defaultInputValue="New material"
        />
      </Example>
      <Example title="Long draft · no content loss">
        <ExampleField
          {...ctx.subject}
          label="Subject"
          defaultInputValue="A descriptive subject with enough detail to wrap naturally within a narrow field without turning into a tiny horizontal viewport"
          description="The first wrap opens the editor across the field, with dedicated space beside the text for Add."
        />
      </Example>
      <Example title="Bounded draft · full-width scroll">
        <ExampleField
          {...ctx.subject}
          label="Recipients"
          defaultValue={['team@example.org']}
          defaultInputValue={
            'one@example.org\ntwo@example.org\nthree@example.org\nfour@example.org\nfive@example.org\nsix@example.org\nseven@example.org'
          }
          description="Four visible lines, then native scroll. The text reaches the field edge and keeps clear of Add."
        />
      </Example>
      <Example title="Disabled · complete values stay visible">
        <ExampleField
          {...ctx.subject}
          label="Recipients"
          defaultValue={[address, 'editor@example.org']}
          disabled
          description="Editing is temporarily unavailable. Values remain readable and selectable."
        />
      </Example>
      <Example title="Mixed reading directions">
        <ExampleField
          {...ctx.subject}
          label="Research languages and places"
          className="tags-mixed-script-study"
          defaultValue={['Paris, Texas', 'العمارة', 'עברית', '東京']}
          description="Each accepted string keeps its own reading direction as the field mirrors."
        />
      </Example>
      <Example title="Long label and help">
        <ExampleField
          {...ctx.subject}
          label="Subjects used to organize the collection and its public discovery page"
          defaultValue={['Digital preservation']}
          description="Use specific, meaningful phrases. The label, help, feedback, and complete values all wrap at narrow widths and with larger text."
        />
      </Example>
    </div>
  );
}

export function TagsDrafts({ ctx }: PreviewProps): ReactElement {
  const draft =
    'one@example.org\ntwo@example.org\nthree@example.org\nfour@example.org\nfive@example.org\nsix@example.org\nseven@example.org';
  return (
    <div className="tags-input-examples">
      {(['default', 'ghost'] as const).map((variant) => (
        <Example
          key={variant}
          title={`${variant === 'default' ? 'Default' : 'Ghost'} · full-width draft`}
        >
          <Stack gap={16}>
            <ExampleField
              {...ctx.subject}
              label="Short draft · no scrollbar"
              variant={variant}
              defaultValue={['team@example.org']}
              defaultInputValue="one@example.org"
            />
            <ExampleField
              {...ctx.subject}
              label="Two lines · no scrollbar"
              variant={variant}
              defaultValue={['team@example.org']}
              defaultInputValue={'one@example.org\ntwo@example.org'}
            />
            {(['s', 'm', 'l'] as const).map((size) => (
              <ExampleField
                {...ctx.subject}
                key={size}
                size={size}
                variant={variant}
                label={`${size.toUpperCase()} · Recipients`}
                defaultValue={['team@example.org']}
                defaultInputValue={draft}
                description="Text scrolls to the field edge. Add keeps its own space."
              />
            ))}
          </Stack>
        </Example>
      ))}
    </div>
  );
}

export function TagsSurfaces({ ctx }: PreviewProps): ReactElement {
  const id = useId();
  return (
    <div className="tags-input-examples">
      {(['base', 'overlay'] as const).map((surface) => {
        const fields = (
          <Example title={surface === 'base' ? 'Base · a form slot' : 'Overlay · the same field'}>
            <FormField controlId={`${id}-${surface}`} label="Collection">
              <Input id={`${id}-${surface}`} defaultValue="Field notes" />
            </FormField>
            <ExampleField
              {...ctx.subject}
              label="Topics"
              defaultValue={['Research', 'Oral history']}
              placeholder="Add a topic"
            />
            <ExampleField
              {...ctx.subject}
              variant="ghost"
              label="Inline topics"
              defaultValue={['Archive']}
              placeholder="Add a topic"
            />
          </Example>
        );
        return surface === 'base' ? (
          <Card key={surface} variant="subtle" size="s" data-surface="base">
            {fields}
          </Card>
        ) : (
          <ExampleSurface key={surface} surface={surface} sizing="border-box">
            {fields}
          </ExampleSurface>
        );
      })}
    </div>
  );
}

export function TagsSubmission({ ctx }: PreviewProps): ReactElement {
  const [values, setValues] = useState<readonly string[]>(['Research']);
  const [receipt, setReceipt] = useState('');
  return (
    <div className="tags-input-examples">
      <Example title="Draft protection · local native form">
        <form
          onReset={() => setReceipt('')}
          onSubmit={(event) => {
            event.preventDefault();
            const topics = new FormData(event.currentTarget)
              .getAll('topic')
              .filter((value) => typeof value === 'string');
            setReceipt(
              topics.length
                ? `Submitted topics: ${topics.join(', ')}`
                : 'Submitted without topics.',
            );
          }}
        >
          <Stack gap={16}>
            <ExampleField
              {...ctx.subject}
              label="Topics"
              value={values}
              name="topic"
              required
              defaultInputValue="Unadded topic"
              onValueChange={(next) => {
                setValues(next);
                setReceipt('');
              }}
              onInputValueChange={() => setReceipt('')}
              description="Add or clear the draft before continuing. Leaving the field preserves the draft."
            />
            <Flex gap={8} wrap="wrap">
              <Button type="submit" variant="secondary" tone="neutral">
                Continue
              </Button>
              <Button type="reset" variant="ghost" tone="neutral">
                Reset draft
              </Button>
            </Flex>
            <Text size="body-s" color="secondary" role="status">
              <bdi>{receipt}</bdi>
            </Text>
          </Stack>
        </form>
      </Example>
      <Example title="Ghost · a compact property">
        <ExampleField
          {...ctx.subject}
          label="Topics"
          variant="ghost"
          defaultValue={['Research', 'Field notes']}
          description="Add accepts the draft. Moving focus away leaves it available for editing."
        />
      </Example>
    </div>
  );
}
