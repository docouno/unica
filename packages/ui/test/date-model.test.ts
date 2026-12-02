import { describe, expect, it, vi } from 'vitest';
import {
  addDays,
  dateInMonth,
  isDate,
  monthIndex,
  rangeDays,
} from '../src/components/Calendar/civil-date.js';
import { dateRules, indexUnavailable, parseAnswer } from '../src/components/Calendar/date-model.js';
import {
  createDateLocale,
  effectiveLocale,
  firstWeekday,
} from '../src/components/Calendar/locale.js';
import { calendarMessages } from '../src/components/Calendar/messages.js';

describe('civil dates', () => {
  it('rejects rollover and respects both ends of the Gregorian domain', () => {
    expect(['0000-01-01', '1900-02-29', '2026-04-31', '2026-01-01X'].map(isDate)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(['0001-01-01', '0099-02-28', '2000-02-29', '9999-12-31'].every(isDate)).toBe(true);
    expect(addDays('0001-01-01', -7)).toBe('0001-01-01');
    expect(addDays('9999-12-31', 7)).toBe('9999-12-31');
    expect(dateInMonth('2024-02-29', monthIndex('2025-02'))).toBe('2025-02-28');
    expect(rangeDays(['2026-03-28', '2026-03-30'])).toBe(3);
  });

  it.each(['en-GB', 'en-US', 'de-DE', 'hu-HU', 'ar-EG', 'bn-BD', 'th-TH', 'ky-KG'])(
    'round-trips editable Gregorian dates with %s',
    (tag) => {
      const locale = createDateLocale(tag);
      for (const day of ['0001-01-01', '0099-02-28', '2026-03-04', '9999-12-31']) {
        expect(locale.parse(locale.format(day)), locale.format(day)).toBe(day);
      }
      expect(locale.parse('2026-03-04')).toBe('2026-03-04');
      expect(locale.parse(locale.format('2026-03-04') + 'a')).toBeNull();
    },
  );

  it('distinguishes US and UK ordering, mixed range spellings and reversed dates', () => {
    const gb = createDateLocale('en-GB');
    const us = createDateLocale('en-US');
    const messages = calendarMessages('en-GB', undefined);
    expect(gb.parse('3/4/2026')).toBe('2026-04-03');
    expect(us.parse('3/4/2026')).toBe('2026-03-04');
    expect(gb.parse('03.04.2026')).toBeNull();
    expect(effectiveLocale('zz-ZZ')).toBe('en-GB');
    expect(effectiveLocale('invalid_locale')).toBe('en-GB');
    for (const separator of [' – ', ' — ', ' - ', '..']) {
      expect(parseAnswer('3/4/2026' + separator + '2026-04-05', 'range', gb, messages)).toEqual({
        answer: ['2026-04-03', '2026-04-05'],
      });
    }
    expect(parseAnswer('2026-04-05 – 3/4/2026', 'range', gb, messages)).toEqual({
      error: messages.reversedRange,
    });
  });

  it('uses regional week starts and Unicode overrides without native WeekInfo', () => {
    const localePrototype = Intl.Locale.prototype as object;
    const getWeekInfo = Object.getOwnPropertyDescriptor(localePrototype, 'getWeekInfo');
    const weekInfo = Object.getOwnPropertyDescriptor(localePrototype, 'weekInfo');
    Reflect.deleteProperty(localePrototype, 'getWeekInfo');
    Reflect.deleteProperty(localePrototype, 'weekInfo');
    try {
      expect(
        ['en-GB', 'en-US', 'ar-EG', 'en-GB-u-fw-wed', 'en-GB-u-rg-uszzzz'].map(firstWeekday),
      ).toEqual([1, 0, 6, 3, 0]);
      expect(createDateLocale('en-US', 1).weekStart).toBe(1);
    } finally {
      if (getWeekInfo) {
        Object.defineProperty(localePrototype, 'getWeekInfo', getWeekInfo);
      }
      if (weekInfo) {
        Object.defineProperty(localePrototype, 'weekInfo', weekInfo);
      }
    }
  });

  it('checks endpoints, inclusive lengths and blocked interiors with one rules engine', () => {
    const locale = createDateLocale('en-GB');
    const messages = calendarMessages(locale.tag, undefined);
    const index = indexUnavailable([
      '2026-09-16',
      { date: '2026-09-16', reason: 'Maintenance' },
      { date: '2026-09-16', reason: 'Duplicate' },
    ]);
    const rules = dateRules({}, index, locale, messages);
    expect(rules.dayIssue('2026-09-16')).toBe('Maintenance');
    expect(rules.rangeIssue(['0001-01-01', '9999-12-31'])).toBe(messages.unavailableInterior);
    const analytical = dateRules({ allowUnavailableInRange: true }, index, locale, messages);
    expect(analytical.rangeIssue(['0001-01-01', '9999-12-31'])).toBeNull();
    expect(analytical.rangeIssue(['2026-09-16', '2026-09-18'])).toBe('Maintenance');
    const restricted = dateRules(
      {
        min: '2026-09-14',
        max: '2026-09-15',
        minRangeDays: 2,
        maxRangeDays: 2,
      },
      index,
      locale,
      messages,
    );
    expect(restricted.rangeIssue(['2026-09-14', '2026-09-14'])).toBe(messages.minRangeDays(2));
    expect(restricted.rangeIssue(['2026-09-14', '2026-09-15'])).toBeNull();
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      expect(dateRules({ max: '2026-02-30' }, index, locale, messages).dayIssue('2026-01-01')).toBe(
        messages.invalidConstraints,
      );
    } finally {
      spy.mockRestore();
    }
  });
});
