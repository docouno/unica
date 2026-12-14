import { DateRangePicker, FormField, Stack } from '@docouno/unica';
import type { DateRange, DateRangePickerProps } from '@docouno/unica';
import { useId } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import type { PreviewContext, PreviewProps } from '../../workbench/types.js';
import { DatePropertyEditor } from '../shared/date-property-editor.js';
import '../shared/date-picker-preview.css';

const today = '2026-09-16';
const period: DateRange = ['2026-09-14', '2026-09-23'];
const unavailable = ['2026-09-18', '2026-09-19', '2026-09-20'];

export function CompactProperty({ ctx }: PreviewProps) {
  const id = useId();
  return (
    <div style={{ inlineSize: 'min(100%, 28rem)' }}>
      <DatePropertyEditor id={id} label="Reporting period">
        <DateRangePicker
          {...ctx.subject}
          id={id}
          width="auto"
          defaultValue={period}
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
}: DateRangePickerProps & {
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
      <DateRangePicker {...subject} today={today} {...props} />
    </FormField>
  );
}

export function PairedFields({ ctx }: PreviewProps) {
  return (
    <Stack gap={16} style={{ inlineSize: '100%' }}>
      {(['s', 'm', 'l'] as const).map((size) => (
        <Stack gap={8} key={size}>
          <Field
            subject={ctx.subject}
            size={size}
            label={`Review period · ${size.toUpperCase()}`}
            defaultValue={period}
            clearable
          />
          <Field
            subject={ctx.subject}
            size={size}
            label={`Inline period · ${size.toUpperCase()}`}
            variant="ghost"
            defaultValue={period}
            clearable
          />
        </Stack>
      ))}
    </Stack>
  );
}

export function Anatomy({ ctx }: PreviewProps) {
  return (
    <OverlayExampleFrame
      ctx={ctx}
      className="date-picker-preview-frame"
      title="Period calendar"
      height={505}
    >
      <Field subject={ctx.subject} label="Review period" defaultValue={period} defaultOpen />
    </OverlayExampleFrame>
  );
}

export function FieldStates({ ctx }: PreviewProps) {
  return (
    <Stack gap={16} style={{ inlineSize: '100%' }}>
      <Field
        subject={ctx.subject}
        label="Review period"
        description="Enter two dates separated by a dash."
        clearable
      />
      <Field
        subject={ctx.subject}
        label="Limited to 14 days"
        maxRangeDays={14}
        defaultValue={period}
        clearable
      />
      <Field subject={ctx.subject} label="Locked period" defaultValue={period} readOnly />
      <Field subject={ctx.subject} label="Disabled period" defaultValue={period} disabled />
      <Field
        subject={ctx.subject}
        label="Confirmed period"
        defaultValue={period}
        status="success"
        message="The full period is available."
      />
    </Stack>
  );
}

export function RangePanels({ ctx }: PreviewProps) {
  return (
    <OverlayExampleFrame
      ctx={ctx}
      className="date-picker-preview-frame"
      title="Period panel examples"
      height={650}
    >
      <Stack gap={16} style={{ inlineSize: '100%' }}>
        <Field subject={ctx.subject} label="Empty period" />
        <Field subject={ctx.subject} label="Established period" defaultValue={period} />
        <Field
          subject={ctx.subject}
          label="Cross-month period"
          defaultValue={['2026-09-25', '2026-10-07']}
        />
        <Field subject={ctx.subject} label="One-day period" defaultValue={[today, today]} />
        <Field
          subject={ctx.subject}
          label="Restricted period"
          min="2026-09-07"
          max="2026-09-25"
          unavailable={unavailable}
          minRangeDays={2}
          maxRangeDays={14}
        />
        <Field subject={ctx.subject} label="Locked period" defaultValue={period} readOnly />
      </Stack>
    </OverlayExampleFrame>
  );
}

export function Locales({ ctx }: PreviewProps) {
  return (
    <Stack gap={16} style={{ inlineSize: '100%' }}>
      <Field subject={ctx.subject} label="US period" locale="en-US" />
      <Field subject={ctx.subject} label="German period" locale="de-DE" defaultValue={period} />
      <div style={{ maxInlineSize: '14rem' }}>
        <Field
          subject={ctx.subject}
          label="Period for the next security review"
          defaultValue={period}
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
      title="Select or replace a period"
      height={510}
    >
      <Stack gap={16} style={{ inlineSize: '100%' }}>
        <Field
          subject={ctx.subject}
          label="New review period"
          clearable
          unavailable={unavailable}
        />
        <Field
          subject={ctx.subject}
          label="Existing review period"
          defaultValue={period}
          clearable
          unavailable={unavailable}
        />
      </Stack>
    </OverlayExampleFrame>
  );
}
