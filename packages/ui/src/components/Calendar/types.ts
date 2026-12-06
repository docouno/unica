import type { ComponentPropsWithRef } from 'react';
import type { ControlSize } from '../../core/forms/fieldAxes.js';
import type { CalendarMessages, MessageOverrides } from '../../core/messages.js';
import type { DataAttributeValue } from '../../core/passiveRoot.js';

export type { CalendarMessages } from '../../core/messages.js';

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
  readonly messages?: MessageOverrides<CalendarMessages> | undefined;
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
