import type { ComponentPropsWithRef } from 'react';
import type { ControlSize } from '../../core/forms/fieldAxes.js';
import type { DataAttributeValue } from '../../core/passiveRoot.js';

/** A Gregorian civil date in YYYY-MM-DD form, from 0001-01-01 to 9999-12-31. */
export type CalendarDate = string;

export type DateRange = readonly [from: CalendarDate, to: CalendarDate];

export interface UnavailableDate {
  readonly date: CalendarDate;
  readonly reason: string;
}

export interface DateConstraints {
  readonly min?: CalendarDate | undefined;
  readonly max?: CalendarDate | undefined;
  readonly unavailable?: readonly (CalendarDate | UnavailableDate)[] | undefined;
}

export interface DateRangeConstraints extends DateConstraints {
  readonly minRangeDays?: number | undefined;
  readonly maxRangeDays?: number | undefined;
  readonly allowUnavailableInRange?: boolean | undefined;
}

interface DatePresentation {
  readonly locale?: string | undefined;
  readonly weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  readonly today?: CalendarDate | undefined;
  readonly messages?: Partial<CalendarMessages> | undefined;
}

type NavigationUnit = 'month' | 'year' | 'year-page';

export interface CalendarMessages {
  readonly chooseDate: string;
  readonly chooseRange: string;
  readonly viewDate: string;
  readonly viewRange: string;
  readonly closeCalendar: string;
  readonly clearDate: string;
  readonly clearRange: string;
  readonly today: string;
  readonly readOnly: string;
  readonly noAvailableDates: string;
  readonly chooseFirstDate: string;
  readonly requiredDate: string;
  readonly requiredRange: string;
  readonly confirmDate: string;
  readonly confirmRange: string;
  readonly reversedRange: string;
  readonly unavailableInterior: string;
  readonly invalidConstraints: string;
  readonly rangeStart: string;
  readonly rangeEnd: string;
  readonly oneDayRange: string;
  readonly previous: (unit: NavigationUnit) => string;
  readonly next: (unit: NavigationUnit) => string;
  readonly chooseMonth: (monthLabel: string) => string;
  readonly chooseYear: (yearLabel: string) => string;
  readonly chooseLastDate: (firstDateLabel: string) => string;
  readonly previewDays: (count: number) => string;
  readonly selectedDays: (count: number) => string;
  readonly invalidDate: (example: string) => string;
  readonly invalidRange: (example: string) => string;
  readonly beforeMin: (minLabel: string) => string;
  readonly afterMax: (maxLabel: string) => string;
  readonly unavailableDate: (dayLabel: string) => string;
  readonly minRangeDays: (count: number) => string;
  readonly maxRangeDays: (count: number) => string;
}

export type DateDisplayProps = DateConstraints & DatePresentation;

export interface DateValueProps<Value> {
  readonly value?: Value | null | undefined;
  readonly defaultValue?: Value | null | undefined;
  readonly onValueChange?: ((value: Value | null) => void) | undefined;
}

type CalendarOwned =
  'children' | 'dangerouslySetInnerHTML' | 'contentEditable' | 'role' | 'tabIndex';

type CalendarBase = Omit<ComponentPropsWithRef<'div'>, CalendarOwned | 'defaultValue'> &
  Readonly<Partial<Record<CalendarOwned, never>>> &
  DateDisplayProps & {
    readonly [attribute: `data-${string}`]: DataAttributeValue;
    readonly size?: ControlSize | undefined;
    readonly layout?: 'months' | 'year' | undefined;
    readonly numberOfMonths?: number | undefined;
    readonly defaultMonth?: string | undefined;
    readonly getDayIndicator?: ((date: CalendarDate) => string | null) | undefined;
    readonly disabled?: boolean | undefined;
    readonly readOnly?: boolean | undefined;
  };

export type CalendarProps = CalendarBase &
  (
    | (DateValueProps<CalendarDate> & {
        readonly mode?: 'single' | undefined;
        readonly minRangeDays?: never;
        readonly maxRangeDays?: never;
        readonly allowUnavailableInRange?: never;
      })
    | (DateValueProps<DateRange> &
        DateRangeConstraints & {
          readonly mode: 'range';
        })
  );
