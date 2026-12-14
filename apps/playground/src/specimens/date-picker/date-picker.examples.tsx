import { DatePicker, FormField, Stack } from '@docouno/unica';
import type { DatePickerProps } from '@docouno/unica';
import { useId } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import type { PreviewContext, PreviewProps } from '../../workbench/types.js';
import { DatePropertyEditor } from '../shared/date-property-editor.js';
import '../shared/date-picker-preview.css';

const today = '2026-09-16';
const blocked = [{ date: '2026-09-17', reason: 'The review team is unavailable.' }];

export function CompactProperty({ ctx }: PreviewProps) {
  const id = useId();
  return (
    <div style={{ inlineSize: 'min(100%, 28rem)' }}>
      <DatePropertyEditor id={id} label="Scheduled review date">
        <DatePicker
          {...ctx.subject}
          id={id}
          width="auto"
          defaultValue={today}
          today={today}
          clearable
        />
      </DatePropertyEditor>
    </div>
  );
}

function Field({
  label,
  description,
  message,
  status,
  subject,
  ...props
}: DatePickerProps & {
  readonly label: string;
  readonly description?: string;
  readonly message?: string;
  readonly subject: PreviewContext['subject'];
}) {
  return (
    <FormField
      label={label}
      status={status}
      description={description}
      message={message}
      style={{ inlineSize: 'min(100%, 22rem)' }}
    >
      <DatePicker {...subject} today={today} {...props} />
    </FormField>
  );
}

export function Anatomy({ ctx }: PreviewProps) {
  return (
    <OverlayExampleFrame
      ctx={ctx}
      className="date-picker-preview-frame"
      title="Date calendar"
      height={470}
    >
      <Field subject={ctx.subject} label="Review date" defaultValue={today} defaultOpen />
    </OverlayExampleFrame>
  );
}

export function FieldStates({ ctx }: PreviewProps) {
  return (
    <Stack gap={16} style={{ inlineSize: '100%' }}>
      <Field
        subject={ctx.subject}
        label="Review date"
        description="DD/MM/YYYY · you can also paste an ISO date"
        clearable
      />
      <Field
        subject={ctx.subject}
        label="Existing review date"
        defaultValue={today}
        unavailable={blocked}
        clearable
      />
      <Field subject={ctx.subject} label="Locked date" defaultValue={today} readOnly />
      <Field subject={ctx.subject} label="Disabled date" defaultValue={today} disabled />
      <Field
        subject={ctx.subject}
        label="Review date advisory"
        defaultValue={today}
        status="warning"
        message="Check this date with the review owner."
      />
      <Field
        subject={ctx.subject}
        label="Confirmed date"
        defaultValue={today}
        status="success"
        message="The review date is confirmed."
      />
      <Field
        subject={ctx.subject}
        label="Date availability"
        defaultValue={today}
        status="info"
        message="Review dates use the local calendar."
        loading
      />
    </Stack>
  );
}

export function Panels({ ctx }: PreviewProps) {
  return (
    <OverlayExampleFrame
      ctx={ctx}
      className="date-picker-preview-frame"
      title="Date panel examples"
      height={580}
    >
      <Stack gap={16} style={{ inlineSize: '100%' }}>
        <Field label="Open calendar" subject={ctx.subject} />
        <Field label="Six-week month" subject={ctx.subject} defaultValue="2026-08-30" />
        <Field
          label="Restricted date"
          subject={ctx.subject}
          defaultValue={today}
          min="2026-09-07"
          max="2026-09-25"
          unavailable={blocked}
        />
        <Field label="Locked date" subject={ctx.subject} defaultValue={today} readOnly />
      </Stack>
    </OverlayExampleFrame>
  );
}

export function Locales({ ctx }: PreviewProps) {
  return (
    <Stack gap={16} style={{ inlineSize: '100%' }}>
      <Field subject={ctx.subject} label="US date" locale="en-US" />
      <Field subject={ctx.subject} label="German date" locale="de-DE" defaultValue={today} />
      <div style={{ maxInlineSize: '14rem' }}>
        <Field
          subject={ctx.subject}
          label="Date of the next security review"
          defaultValue={today}
          status="warning"
          message="Confirm the date with the review owner."
          clearable
        />
      </div>
    </Stack>
  );
}

export function LivePickers({ ctx }: PreviewProps) {
  return (
    <OverlayExampleFrame
      ctx={ctx}
      className="date-picker-preview-frame"
      title="Anchored calendar"
      height={475}
    >
      <Field subject={ctx.subject} label="Review date" unavailable={blocked} clearable />
    </OverlayExampleFrame>
  );
}
