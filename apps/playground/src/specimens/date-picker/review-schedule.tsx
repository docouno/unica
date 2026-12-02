import { useState } from 'react';
import { DatePicker, FormField, Stack, Text } from '@docouno/unica';
import '@docouno/unica/styles.css';

const reviewDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export function ReviewSchedule({ pickerProps = {} } = {}) {
  const [date, setDate] = useState<string | null>(null);
  return (
    <Stack gap={12}>
      <FormField label="Review date" description="Choose an optional review date.">
        <DatePicker
          {...pickerProps}
          today="2026-09-16"
          value={date}
          onValueChange={setDate}
          clearable
        />
      </FormField>
      <Text size="body-s" color="secondary">
        {date ? `Review scheduled for ${reviewDate.format(new Date(date))}` : 'No review scheduled'}
      </Text>
    </Stack>
  );
}
