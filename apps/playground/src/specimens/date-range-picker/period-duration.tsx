import { useState } from 'react';
import { DateRangePicker, FormField, Stack, Text } from '@docouno/unica';
import type { DateRange } from '@docouno/unica';
import '@docouno/unica/styles.css';

const initial: DateRange = ['2026-09-14', '2026-09-23'];
const dateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export function PeriodDuration({ pickerProps = {} } = {}) {
  const [period, setPeriod] = useState<DateRange | null>(initial);
  let summary = 'No period selected.';
  if (period) {
    const start = new Date(period[0]);
    const end = new Date(period[1]);
    const days = 1 + (end.getTime() - start.getTime()) / 86_400_000;
    summary = `${dateLabel.formatRange(start, end)} · ${days} calendar ${days === 1 ? 'day' : 'days'}`;
  }
  return (
    <Stack gap={12} style={{ inlineSize: 'min(100%, 24rem)' }}>
      <FormField
        label="Review period"
        description="Choose up to 14 calendar days, including both endpoints."
      >
        <DateRangePicker
          {...pickerProps}
          today="2026-09-16"
          value={period}
          maxRangeDays={14}
          clearable
          onValueChange={setPeriod}
        />
      </FormField>
      <Text size="body-s" color="secondary" role="status">
        <bdi>{summary}</bdi>
      </Text>
    </Stack>
  );
}
