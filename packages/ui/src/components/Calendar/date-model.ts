import { useEffect, useMemo, useState } from 'react';
import { warnOnce } from '../../core/devWarning.js';
import { mergePartialMessages, useUnicaLocale, useUnicaMessages } from '../../core/messages.js';
import {
  FIRST_DATE,
  LAST_DATE,
  isDate,
  localToday,
  optionalDate,
  rangeDays,
} from './civil-date.js';
import type { DateAnswer, DateMode } from './civil-date.js';
import { createDateLocale, effectiveLocale } from './locale.js';
import type { DateLocale, DateParser } from './locale.js';
import { calendarMessages } from './messages.js';
import type {
  CalendarDate,
  CalendarMessages,
  DateDisplayProps,
  DateRange,
  DateRangeConstraints,
} from './types.js';

interface UnavailableIndex {
  readonly dates: readonly CalendarDate[];
  readonly reasons: ReadonlyMap<CalendarDate, string>;
}

export function indexUnavailable(entries: DateRangeConstraints['unavailable']): UnavailableIndex {
  const reasons = new Map<CalendarDate, string>();
  for (const entry of entries ?? []) {
    const date = typeof entry === 'string' ? entry : entry?.date;
    const reason = typeof entry === 'string' ? '' : entry?.reason;
    if (!isDate(date) || typeof reason !== 'string') {
      warnOnce(
        'calendar-unavailable',
        'Ignore invalid unavailable dates. Use Gregorian ISO dates.',
      );
      continue;
    }
    if (!reasons.get(date)) {
      reasons.set(date, reason.trim() ? reason : '');
    }
  }
  return { dates: [...reasons.keys()].sort(), reasons };
}

function hasUnavailableInterior(dates: readonly CalendarDate[], [from, to]: DateRange): boolean {
  let low = 0;
  let high = dates.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (dates[middle]! <= from) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  const next = dates[low];
  return next !== undefined && next < to;
}

export interface DateRules {
  readonly min: CalendarDate;
  readonly max: CalendarDate;
  readonly dayIssue: (date: CalendarDate) => string | null;
  readonly rangeIssue: (range: DateRange) => string | null;
  readonly answerIssue: (answer: DateAnswer) => string | null;
}

export function dateRules(
  constraints: DateRangeConstraints,
  unavailable: UnavailableIndex,
  locale: DateLocale,
  messages: CalendarMessages,
): DateRules {
  const {
    min = FIRST_DATE,
    max = LAST_DATE,
    minRangeDays = 1,
    maxRangeDays,
    allowUnavailableInRange = false,
  } = constraints;
  const valid =
    isDate(min) &&
    isDate(max) &&
    min <= max &&
    Number.isSafeInteger(minRangeDays) &&
    minRangeDays > 0 &&
    (maxRangeDays === undefined ||
      (Number.isSafeInteger(maxRangeDays) && maxRangeDays >= minRangeDays));
  if (!valid) {
    warnOnce(
      'calendar-constraints',
      'Date constraints require ordered ISO bounds and positive ordered range lengths.',
    );
  }
  const dayIssue = (date: CalendarDate): string | null => {
    if (!valid) {
      return messages.invalidConstraints;
    }
    if (date < min) {
      return messages.beforeMin(locale.dateLabel(min));
    }
    if (date > max) {
      return messages.afterMax(locale.dateLabel(max));
    }
    const reason = unavailable.reasons.get(date);
    return reason === undefined ? null : reason || messages.unavailableDate(locale.dateLabel(date));
  };
  const rangeIssue = (range: DateRange): string | null => {
    const [from, to] = range;
    if (from > to) {
      return messages.reversedRange;
    }
    const issue = dayIssue(from) ?? dayIssue(to);
    if (issue !== null) {
      return issue;
    }
    const days = rangeDays(range);
    if (days < minRangeDays) {
      return messages.minRangeDays(minRangeDays);
    }
    if (maxRangeDays !== undefined && days > maxRangeDays) {
      return messages.maxRangeDays(maxRangeDays);
    }
    if (!allowUnavailableInRange && hasUnavailableInterior(unavailable.dates, range)) {
      return messages.unavailableInterior;
    }
    return null;
  };
  return {
    min: valid ? min : FIRST_DATE,
    max: valid ? max : LAST_DATE,
    dayIssue,
    rangeIssue,
    answerIssue: (answer) =>
      typeof answer === 'string' ? dayIssue(answer) : answer ? rangeIssue(answer) : null,
  };
}

export interface DateModel {
  readonly locale: DateLocale;
  readonly messages: CalendarMessages;
  readonly rules: DateRules;
  readonly today: CalendarDate | undefined;
}

function useLocalToday(
  explicit: CalendarDate | undefined,
  active: boolean,
): CalendarDate | undefined {
  const [local, setLocal] = useState<CalendarDate>();
  useEffect(() => {
    if (explicit || !active) {
      return;
    }
    let timer: number;
    const refresh = (): void => {
      window.clearTimeout(timer);
      const now = new Date();
      setLocal(localToday(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      // Check periodically for time-zone and system clock changes as well as midnight.
      timer = window.setTimeout(refresh, Math.min(midnight.getTime() - now.getTime() + 25, 60_000));
    };
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [explicit, active]);
  return explicit ?? local;
}

export function useDateModel(
  props: DateDisplayProps & DateRangeConstraints,
  trackToday = true,
): DateModel {
  const { min, max, minRangeDays, maxRangeDays, allowUnavailableInRange } = props;
  const providerLocale = useUnicaLocale();
  const providerMessages = useUnicaMessages('calendar');
  const resolvedLocale = props.locale ?? providerLocale;
  const mergedMessages = useMemo(
    () => mergePartialMessages(providerMessages, props.messages),
    [providerMessages, props.messages],
  );
  const locale = useMemo(
    () => createDateLocale(effectiveLocale(resolvedLocale), props.weekStartsOn),
    [resolvedLocale, props.weekStartsOn],
  );
  const messages = useMemo(
    () => calendarMessages(locale.tag, mergedMessages),
    [locale.tag, mergedMessages],
  );
  const unavailable = useMemo(() => indexUnavailable(props.unavailable), [props.unavailable]);
  const rules = useMemo(
    () =>
      dateRules(
        { min, max, minRangeDays, maxRangeDays, allowUnavailableInRange },
        unavailable,
        locale,
        messages,
      ),
    [min, max, minRangeDays, maxRangeDays, allowUnavailableInRange, unavailable, locale, messages],
  );
  const today = useLocalToday(optionalDate(props.today, 'today'), trackToday);
  return { locale, messages, rules, today };
}

const RANGE_SEPARATOR = ' – ';

export function formatAnswer(answer: DateAnswer, locale: DateLocale): string {
  if (typeof answer === 'string') {
    return locale.format(answer);
  }
  return answer?.map(locale.format).join(RANGE_SEPARATOR) ?? '';
}

export function answerPlaceholder(mode: DateMode, locale: Pick<DateParser, 'placeholder'>): string {
  return mode === 'single'
    ? locale.placeholder
    : `${locale.placeholder}${RANGE_SEPARATOR}${locale.placeholder}`;
}

export type ParsedAnswer = { readonly answer: DateAnswer } | { readonly error: string };

export function parseAnswer(
  text: string,
  mode: DateMode,
  locale: DateParser,
  messages: CalendarMessages,
): ParsedAnswer {
  if (text.trim() === '') {
    return { answer: null };
  }
  if (mode === 'single') {
    const answer = locale.parse(text);
    return answer ? { answer } : { error: messages.invalidDate(locale.placeholder) };
  }
  const dates = text.split(/\s*[–—]\s*|\s+-\s+|\s*\.\.\s*/u);
  if (dates.length === 2) {
    const from = locale.parse(dates[0]!);
    const to = locale.parse(dates[1]!);
    if (from && to) {
      return from <= to ? { answer: [from, to] } : { error: messages.reversedRange };
    }
  }
  return { error: messages.invalidRange(answerPlaceholder(mode, locale)) };
}
