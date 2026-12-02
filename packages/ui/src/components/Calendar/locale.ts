import { addDays, dateObject, dateParts, isDate } from './civil-date.js';
import type { CalendarDate } from './types.js';

const DEFAULT_LOCALE = 'en-GB';
const SAMPLE_DATE = dateObject('2006-11-22');
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
// CLDR 48 supplementalData.xml, weekData/firstDay. See package third-party notices.
const SATURDAY = new Set('AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));
const SUNDAY = new Set(
  'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(
    ' ',
  ),
);

type OptionalWeekInfo = {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
};

export function effectiveLocale(requested: string | undefined): string {
  try {
    return (
      Intl.DateTimeFormat.supportedLocalesOf([requested ?? DEFAULT_LOCALE, DEFAULT_LOCALE])[0] ??
      DEFAULT_LOCALE
    );
  } catch {
    return DEFAULT_LOCALE;
  }
}

function unicodePreferences(locale: Intl.Locale): Map<string, string> {
  const match = /-u-([\da-z]{2,8}(?:-[\da-z]{2,8})*)/i.exec(locale.toString().split('-x-')[0]!);
  const preferences = new Map<string, string>();
  let key: string | undefined;
  for (const part of match?.[1]?.split('-') ?? []) {
    if (part.length === 2) {
      key = part;
    } else if (key && !preferences.has(key)) {
      preferences.set(key, part);
    }
  }
  return preferences;
}

export function firstWeekday(tag: string): number {
  const locale: Intl.Locale & OptionalWeekInfo = new Intl.Locale(tag);
  const preferences = unicodePreferences(locale);
  const override = WEEKDAYS.indexOf(preferences.get('fw') ?? '');
  if (override >= 0) {
    return override;
  }

  const regionOverride = /^([a-z]{2}|\d{3})zzzz$/.exec(preferences.get('rg') ?? '')?.[1];
  const subdivision = /^([a-z]{2}|\d{3})[a-z\d]+$/.exec(preferences.get('sd') ?? '')?.[1];
  const isoWeek = preferences.get('ca') === 'iso8601';
  const region = (
    regionOverride ??
    locale.region ??
    subdivision ??
    locale.maximize().region ??
    '001'
  ).toUpperCase();
  const needsOverride = regionOverride !== undefined || isoWeek || (!locale.region && subdivision);
  if (!needsOverride) {
    const native = locale.getWeekInfo?.() ?? locale.weekInfo;
    if (native) {
      return native.firstDay % 7;
    }
  }
  if (!regionOverride && isoWeek) {
    return 1;
  }
  if (region === 'MV') {
    return 5;
  }
  if (SATURDAY.has(region)) {
    return 6;
  }
  return SUNDAY.has(region) ? 0 : 1;
}

type DatePart = 'year' | 'month' | 'day';

function isDatePart(type: string): type is DatePart {
  return type === 'day' || type === 'month' || type === 'year';
}

function cleanLiteral(text: string): string {
  return text.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s/gu, ' ');
}

function escapePattern(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface DateEditFormat {
  readonly parts: readonly Intl.DateTimeFormatPart[];
  readonly digits: readonly string[];
  readonly placeholder: string;
}

export interface DateParser {
  readonly placeholder: string;
  readonly parse: (text: string) => CalendarDate | null;
}

export interface DateLocale extends DateParser {
  readonly tag: string;
  readonly weekStart: number;
  readonly editFormat: DateEditFormat;
  readonly format: (date: CalendarDate) => string;
  readonly dateLabel: (date: CalendarDate) => string;
  readonly dayLabel: (date: CalendarDate) => string;
  readonly monthLabel: (date: CalendarDate) => string;
  readonly monthShortLabel: (date: CalendarDate) => string;
  readonly monthYearLabel: (date: CalendarDate) => string;
  readonly yearLabel: (year: number) => string;
  readonly dayNumber: (day: number) => string;
  readonly weekdayLabels: readonly { label: string; short: string }[];
}

export function createDateParser(format: DateEditFormat): DateParser {
  const digitsByGlyph = new Map(format.digits.map((digit, index) => [digit, String(index)]));
  const translatedDigits = new RegExp(
    format.digits.map((digit) => escapePattern(digit)).join('|'),
    'gu',
  );
  const captureParts: DatePart[] = [];
  const expression = new RegExp(
    `^${format.parts
      .map(({ type, value }) => {
        if (!isDatePart(type)) {
          return escapePattern(cleanLiteral(value));
        }
        captureParts.push(type);
        return type === 'year' ? '(\\d{4})' : '(\\d{1,2})';
      })
      .join('')
      .trim()}$`,
  );
  const parse = (raw: string): CalendarDate | null => {
    const text = cleanLiteral(raw).trim();
    if (isDate(text)) {
      return text;
    }
    const result = expression.exec(
      text.replace(translatedDigits, (digit) => digitsByGlyph.get(digit) ?? digit),
    );
    if (!result) {
      return null;
    }
    const parts = { year: 0, month: 0, day: 0 };
    captureParts.forEach((part, index) => {
      parts[part] = Number(result[index + 1]);
    });
    const date = dateParts(parts.year, parts.month, parts.day);
    return isDate(date) ? date : null;
  };
  return { placeholder: format.placeholder, parse };
}

export function createDateLocale(tag: string, weekStartsOn?: number): DateLocale {
  const formatter = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat(tag, { ...options, calendar: 'gregory', timeZone: 'UTC' });
  const numeric = formatter({ year: 'numeric', month: '2-digit', day: '2-digit' });
  const digits = new Intl.NumberFormat(tag, {
    useGrouping: false,
    numberingSystem: numeric.resolvedOptions().numberingSystem,
  });
  const paddedYear = new Intl.NumberFormat(tag, {
    useGrouping: false,
    minimumIntegerDigits: 4,
    numberingSystem: numeric.resolvedOptions().numberingSystem,
  });
  const sample = numeric.formatToParts(SAMPLE_DATE);
  // ISO and a hyphenated year-day-month pattern otherwise share the same spelling.
  const ambiguous =
    sample.map(({ type, value }) => (isDatePart(type) ? type : value)).join('') ===
    'year-day-month';
  const editorParts = (parts: Intl.DateTimeFormatPart[]): Intl.DateTimeFormatPart[] =>
    ambiguous
      ? parts.map((part) =>
          part.type === 'literal' && part.value === '-' ? { ...part, value: '/' } : part,
        )
      : parts;
  const sampleParts = editorParts(sample);
  const placeholder = sampleParts
    .map(({ type, value }) =>
      type === 'year' ? 'YYYY' : type === 'month' ? 'MM' : type === 'day' ? 'DD' : value,
    )
    .join('');
  const editFormat = {
    placeholder,
    parts: sampleParts,
    digits: Array.from({ length: 10 }, (_, number) => digits.format(number)),
  };
  const label = (options: Intl.DateTimeFormatOptions): ((date: CalendarDate) => string) => {
    const format = formatter(options);
    return (date) => format.format(dateObject(date));
  };
  const longWeekday = label({ weekday: 'long' });
  const shortWeekday = label({ weekday: 'short' });
  const weekStart = weekStartsOn ?? firstWeekday(tag);
  const weekdayLabels = Array.from({ length: 7 }, (_, index) => {
    const day = addDays('2026-09-06', (weekStart + index) % 7);
    return { label: longWeekday(day), short: [...shortWeekday(day)].slice(0, 2).join('') };
  });
  return {
    tag,
    weekStart,
    weekdayLabels,
    ...createDateParser(editFormat),
    editFormat,
    format: (date) =>
      editorParts(numeric.formatToParts(dateObject(date)))
        .map(({ type, value }) =>
          type === 'year' ? paddedYear.format(Number(date.slice(0, 4))) : value,
        )
        .join(''),
    dateLabel: label({ year: 'numeric', month: 'short', day: '2-digit' }),
    dayLabel: label({ weekday: 'long', year: 'numeric', month: 'short', day: '2-digit' }),
    monthLabel: label({ month: 'long' }),
    monthShortLabel: label({ month: 'short' }),
    monthYearLabel: label({ month: 'long', year: 'numeric' }),
    yearLabel: (year) => digits.format(year),
    dayNumber: (day) => digits.format(day),
  };
}
