import { useState } from 'react';
import { flushSync } from 'react-dom';
import type { ReactElement } from 'react';
import {
  Calendar,
  DatePicker,
  DateRangePicker,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  FormField,
} from '@docouno/unica';
import type { DateRange } from '@docouno/unica';

const initialRange: DateRange = ['2026-09-11', '2026-09-13'];
const today = '2026-09-16';
const unavailable = [{ date: '2026-09-18', reason: 'Review team unavailable' }];

export default function DatePickersFixture(): ReactElement {
  const [locale, setLocale] = useState('en-GB');
  const [maximum, setMaximum] = useState<string>();
  const [marchMax, setMarchMax] = useState<string | undefined>('2026-03-31');
  const [period, setPeriod] = useState<DateRange | null>(initialRange);
  const [changes, setChanges] = useState<readonly unknown[]>([]);
  const [allow, setAllow] = useState(false);
  const note = (name: string, value: unknown): void =>
    setChanges((previous) => [...previous, [name, value]]);
  return (
    <div style={{ display: 'grid', gap: 12, maxInlineSize: 550, padding: 16 }}>
      <button type="button" onClick={() => setLocale('en-US')}>
        Use US format
      </button>
      <button type="button" onClick={() => setMarchMax(undefined)}>
        Allow April
      </button>
      <button type="button" onClick={() => setMaximum('2026-09-15')}>
        Restrict September
      </button>
      <button type="button" onClick={() => setAllow(!allow)}>
        Toggle range interiors
      </button>
      <form
        id="date-authority"
        data-testid="date-form"
        onSubmit={(event) => event.preventDefault()}
      >
        <input type="hidden" name="day" value="neighbor" />
        <button type="submit">Save dates</button>
        <button type="reset">Reset dates</button>
      </form>
      <fieldset data-testid="external-fields">
        <legend>External editors</legend>
        <FormField
          label="Review date"
          description="Use the review calendar."
          status="success"
          message="Date available"
          counter="Local time"
        >
          <DatePicker
            form="date-authority"
            name="review"
            defaultValue="2026-03-04"
            locale={locale}
            max={marchMax}
            today="2026-03-04"
            onValueChange={(next) => note('single', next)}
            clearable
          />
        </FormField>
        <FormField label="Review period">
          <DateRangePicker
            form="date-authority"
            fromName="day"
            toName="day"
            defaultValue={initialRange}
            today={today}
            minRangeDays={2}
            unavailable={unavailable}
            allowUnavailableInRange={allow}
            onValueChange={(next) => note('range', next)}
            clearable
          />
        </FormField>
      </fieldset>
      <FormField label="Unavailable review date">
        <DatePicker defaultValue="2026-09-18" today={today} unavailable={unavailable} />
      </FormField>
      <FormField label="Reminder date">
        <DatePicker form="date-authority" name="reminder" value={null} today={today} />
      </FormField>
      <output data-testid="changes">{JSON.stringify(changes)}</output>
      <div data-testid="range-calendar">
        <Calendar
          today={today}
          defaultMonth="2026-09"
          min="2026-08-01"
          max={maximum}
          numberOfMonths={2}
          mode="range"
          value={period}
          minRangeDays={2}
          unavailable={unavailable}
          onValueChange={(next) => {
            note('calendar', next);
            setPeriod(next);
          }}
        />
      </div>
      <button
        type="button"
        onClick={(event) => {
          const next = event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(
            '[data-testid="year-calendar"] [aria-label="Next year"]',
          );
          next?.focus();
          next?.blur();
          flushSync(() => setMaximum('2027-12-31'));
        }}
      >
        Blur then restrict
      </button>
      <div data-testid="year-calendar">
        <Calendar layout="year" defaultMonth="2026-09" today={today} max={maximum} />
      </div>
      <Drawer>
        <DrawerTrigger>Open date drawer</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Review settings</DrawerTitle>
          <FormField label="Drawer date">
            <DatePicker
              defaultValue="2026-09-14"
              today={today}
              unavailable={unavailable}
              max={maximum}
            />
          </FormField>
          <button type="button" onClick={() => setMaximum('2026-09-15')}>
            Restrict in drawer
          </button>
          <DrawerClose>Leave drawer</DrawerClose>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
