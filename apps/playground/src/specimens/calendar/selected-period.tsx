import { useState } from 'react';
import { Calendar, Stack, Text } from '@docouno/unica';
import type { DateRange } from '@docouno/unica';
import '@docouno/unica/styles.css';

const mediumDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export function SelectedPeriod({ calendarProps = {} } = {}) {
  const [period, setPeriod] = useState<DateRange | null>(['2026-09-25', '2026-10-07']);
  return (
    <Stack gap={12}>
      <Text color="secondary" size="body-s">
        Selected period:{' '}
        {period ? (
          <bdi>
            <time dateTime={period[0]}>{mediumDate.format(new Date(period[0]))}</time>
            {' – '}
            <time dateTime={period[1]}>{mediumDate.format(new Date(period[1]))}</time>
          </bdi>
        ) : (
          'None'
        )}
      </Text>
      <Calendar
        {...calendarProps}
        mode="range"
        layout="year"
        today="2026-09-16"
        value={period}
        onValueChange={setPeriod}
      />
    </Stack>
  );
}
