import { useState } from 'react';
import type { ReactElement } from 'react';
import { Calendar, DatePicker, FormField } from '@docouno/unica';

export default function DateSsrFixture(): ReactElement {
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <form data-testid="ssr-date-form" ref={(node) => node?.setAttribute('data-hydrated', '')}>
      <DatePicker
        aria-label="Server review date"
        name="review"
        locale="en-GB"
        defaultValue="2027-02-10"
        onValueChange={setAnswer}
      />
      <FormField
        data-testid="ssr-unavailable-date"
        label="Published date"
        description="Use the official publication stamp."
        message="Published dates use the archive window."
        counter="Local calendar"
      >
        <DatePicker locale="en-GB" defaultValue="2027-02-10" min="2027-02-11" />
      </FormField>
      <Calendar defaultMonth="2027-02" today="2027-02-10" locale="en-GB" />
      <output data-testid="ssr-answer">{answer}</output>
    </form>
  );
}
