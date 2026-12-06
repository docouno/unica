import { mergeFamilyMessages } from '../../core/messages.js';
import type { MessageOverrides } from '../../core/messages.js';
import type { CalendarMessages } from './types.js';

export function calendarMessages(
  locale: string,
  overrides: MessageOverrides<CalendarMessages> | undefined,
): CalendarMessages {
  const number = new Intl.NumberFormat(locale);
  const days = (count: number): string => `${number.format(count)} ${count === 1 ? 'day' : 'days'}`;
  const defaults: CalendarMessages = {
    chooseDate: 'Choose date',
    chooseRange: 'Choose date range',
    viewDate: 'View date',
    viewRange: 'View date range',
    closeCalendar: 'Close calendar',
    clearDate: 'Clear date',
    clearRange: 'Clear date range',
    today: 'Today',
    readOnly: 'Read only',
    noAvailableDates: 'No available dates in this view.',
    chooseFirstDate: 'Choose a start date.',
    requiredDate: 'Enter a date.',
    requiredRange: 'Enter a date range.',
    confirmDate: 'Press Enter to confirm this date.',
    confirmRange: 'Press Enter to confirm this date range.',
    reversedRange: 'The end date must be on or after the start date.',
    unavailableInterior: 'This range includes an unavailable date.',
    invalidConstraints: 'Date selection is unavailable.',
    rangeStart: 'Range start',
    rangeEnd: 'Range end',
    oneDayRange: 'One-day range',
    previous: (unit) => `Previous ${unit === 'year-page' ? '12 years' : unit}`,
    next: (unit) => `Next ${unit === 'year-page' ? '12 years' : unit}`,
    chooseMonth: (month) => `Choose month, ${month}`,
    chooseYear: (year) => `Choose year, ${year}`,
    chooseLastDate: (first) => `Choose an end date. First date: ${first}.`,
    previewDays: (count) => `Range preview: ${days(count)}`,
    selectedDays: (count) => `Selected: ${days(count)}`,
    invalidDate: (example) => `Enter a date in ${example} format.`,
    invalidRange: (example) => `Enter a date range in ${example} format.`,
    beforeMin: (min) => `Available from ${min}`,
    afterMax: (max) => `Available through ${max}`,
    unavailableDate: (day) => `${day} is unavailable`,
    minRangeDays: (count) => `Choose at least ${days(count)}.`,
    maxRangeDays: (count) => `Choose no more than ${days(count)}.`,
  };
  return mergeFamilyMessages(defaults, undefined, overrides);
}
