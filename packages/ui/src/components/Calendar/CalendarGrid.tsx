import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ComponentPropsWithRef, KeyboardEvent, ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { subscribeFocusOrigin } from '../../core/focus-origin.js';
import type { ControlSize } from '../../core/forms/fieldAxes.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CaretGlyph } from '../../internal/glyphs/index.js';
import { Tooltip } from '../Tooltip/index.js';
import { CalendarMonth } from './CalendarMonth.js';
import { CalendarPeriods } from './CalendarPeriods.js';
import { calendarMonths, calendarWindow, dayFromKey, nearestAvailable } from './calendar-window.js';
import { CalendarFocus, calendarScopeFocus, ROVING_CONTROL } from './calendar-focus.js';
import type { CalendarFocusIntent } from './calendar-focus.js';
import {
  answerKey,
  clamp,
  dateInMonth,
  firstDate,
  monthEnd,
  monthIndex,
  monthStart,
  orderedRange,
  rangeDays,
} from './civil-date.js';
import type { DateAnswer, DateMode } from './civil-date.js';
import type { DateModel } from './date-model.js';
import type { CalendarDate } from './types.js';
import { useDateProjection } from './useDateProjection.js';
import './calendar.css';

const dateSelector = (day: CalendarDate): string => `[data-unica-calendar-date="${day}"]`;
const pageForYear = (year: number): number => Math.floor((year - 1) / 12) * 12 + 1;

type SelectorView = 'months' | 'years';
type CalendarView = 'days' | SelectorView;

type CalendarRootProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'onSelect'>;

interface CalendarGridProps {
  readonly rootProps?: CalendarRootProps | undefined;
  readonly model: DateModel;
  readonly value: DateAnswer;
  readonly mode: DateMode;
  readonly layout?: 'months' | 'year' | undefined;
  readonly defaultMonth?: number | undefined;
  readonly count?: number | undefined;
  readonly size?: ControlSize | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly onSelect: (value: DateAnswer) => void;
  readonly getDayIndicator?: ((date: CalendarDate) => string | null) | undefined;
  readonly panelScope?: (() => HTMLElement | null) | undefined;
  readonly resetKey?: number | undefined;
}

interface Attempt {
  readonly authority: string;
  readonly anchor: CalendarDate | null;
  readonly rejected: CalendarDate | null;
}

export function CalendarGrid({
  rootProps = {},
  model: { locale, messages, rules, today },
  value,
  mode,
  layout = 'months',
  defaultMonth,
  count = 1,
  size = 'm',
  disabled = false,
  readOnly = false,
  onSelect,
  getDayIndicator,
  panelScope,
  resetKey = 0,
}: CalendarGridProps): ReactElement {
  const id = useId();
  const { ref, className, onKeyDown, ...attributes } = rootProps;
  const root = useRef<HTMLDivElement>(null);
  const mergedRef = useMemo(() => mergeRefs(root, ref), [ref]);
  useIsoLayoutEffect(() => {
    const calendar = root.current;
    if (!calendar) {
      return;
    }
    const attribute = 'data-unica-calendar-keyboard-focus';
    const stop = subscribeFocusOrigin(calendar, (origin) => {
      calendar.toggleAttribute(attribute, origin === 'keyboard');
    });
    return () => {
      stop();
      calendar.removeAttribute(attribute);
    };
  }, []);
  const panel = panelScope !== undefined;
  const yearLayout = layout === 'year';
  const selectedDate = firstDate(value);
  const [viewMonth, setViewMonth] = useState(
    () => defaultMonth ?? (selectedDate ? monthIndex(selectedDate) : undefined),
  );
  const [view, setView] = useState<CalendarView>('days');
  const [yearPage, setYearPage] = useState<number | null>(null);
  const [period, setPeriod] = useState<number | null>(null);
  const [activeDate, setActiveDate] = useState<CalendarDate | null>(null);
  const [pointerDate, setPointerDate] = useState<CalendarDate | null>(null);
  const [focusDate, setFocusDate] = useState<CalendarDate | null>(null);
  const [dismissed, setDismissed] = useState<CalendarDate | null>(null);
  const hoverExit = useRef<number | undefined>(undefined);
  const authority = `${mode}/${answerKey(value)}${readOnly ? '/readonly' : ''}/${resetKey}`;
  const [attempt, setAttempt] = useState<Attempt>(() => ({
    authority,
    anchor: null,
    rejected: null,
  }));
  const [anchorLost, setAnchorLost] = useState<string | null>(null);

  const clearAttempt = (): void => {
    setAttempt({ authority, anchor: null, rejected: null });
    setAnchorLost(null);
  };
  const lostAnchorReason = attempt.anchor ? rules.dayIssue(attempt.anchor) : null;
  if (attempt.authority !== authority || disabled) {
    if (attempt.authority !== authority || attempt.anchor || attempt.rejected || anchorLost) {
      clearAttempt();
    }
  } else if (lostAnchorReason !== null) {
    setAttempt({ authority, anchor: null, rejected: null });
    setAnchorLost(lostAnchorReason);
  }
  const anchor =
    mode === 'range' &&
    attempt.authority === authority &&
    !disabled &&
    !readOnly &&
    lostAnchorReason === null
      ? attempt.anchor
      : null;

  const hasDate = viewMonth !== undefined || today !== undefined || selectedDate !== undefined;
  const minMonth = monthIndex(rules.min);
  const maxMonth = monthIndex(rules.max);
  const displayMonth = clamp(
    viewMonth ?? monthIndex(today ?? selectedDate ?? rules.min),
    minMonth,
    maxMonth,
  );
  const window = calendarWindow(displayMonth, yearLayout ? 12 : count, yearLayout, rules);
  const months = calendarMonths(window.first, window.last);
  const days = months.flatMap((month) => month.days);
  const includes = (date: CalendarDate | null | undefined): date is CalendarDate =>
    !!date && date >= window.from && date <= window.to;
  const monthToLabel = monthStart(yearLayout ? displayMonth : window.first);
  const year = Number(monthToLabel.slice(0, 4));
  const yearMin = Math.floor(minMonth / 12) + 1;
  const yearMax = Math.floor(maxMonth / 12) + 1;
  const page = clamp(yearPage ?? pageForYear(year), pageForYear(yearMin), pageForYear(yearMax));
  const currentView = view === 'months' && yearLayout ? 'days' : view;
  const selectorFirst = currentView === 'months' ? (year - 1) * 12 : page;
  const selectorMin = currentView === 'months' ? minMonth : yearMin;
  const selectorMax = currentView === 'months' ? maxMonth : yearMax;
  const selectorSelected = currentView === 'months' ? window.first : year;
  const activePeriod = clamp(
    period ?? selectorSelected,
    Math.max(selectorFirst, selectorMin),
    Math.min(selectorFirst + 11, selectorMax),
  );
  const best = includes(selectedDate)
    ? selectedDate
    : includes(today) && rules.dayIssue(today) === null
      ? today
      : undefined;
  const desired = includes(activeDate) ? activeDate : (best ?? window.from);
  const available = nearestAvailable(days, desired, rules);
  const active = includes(activeDate) ? activeDate : (best ?? available ?? window.from);
  const intent = useRef<CalendarFocusIntent | null>(null);
  const fallbackSelector =
    currentView === 'days'
      ? dateSelector(available ?? active)
      : `[data-unica-calendar-option="${activePeriod}"]`;
  const focus = (selector = ROVING_CONTROL): void => {
    const scope = panelScope?.() ?? root.current;
    if (scope) {
      intent.current = { from: calendarScopeFocus(scope), selector };
    }
  };
  const canChooseToday =
    panel && mode === 'single' && today && !disabled && !readOnly && rules.dayIssue(today) === null;
  const range = typeof value === 'string' ? null : value;
  const single = typeof value === 'string' ? value : null;
  const candidate = pointerDate ?? focusDate ?? anchor;
  const pending =
    anchor && candidate !== anchor && includes(candidate) ? orderedRange(anchor, candidate) : null;
  const preview = pending && rules.rangeIssue(pending) === null ? pending : null;

  const issueOf = (date: CalendarDate): string | null =>
    rules.dayIssue(date) ?? (anchor ? rules.rangeIssue(orderedRange(anchor, date)) : null);
  const inspected =
    !disabled && currentView === 'days' && includes(candidate) && candidate !== anchor
      ? issueOf(candidate)
      : null;
  if (
    attempt.rejected &&
    attempt.authority === authority &&
    (currentView !== 'days' || !includes(attempt.rejected) || issueOf(attempt.rejected) === null)
  ) {
    setAttempt({ ...attempt, anchor, rejected: null });
  }
  const rejected =
    !disabled &&
    currentView === 'days' &&
    attempt.authority === authority &&
    includes(attempt.rejected)
      ? issueOf(attempt.rejected)
      : null;
  const chosenIssue = inspected ?? rejected;
  const issueDate = inspected !== null ? candidate : rejected !== null ? attempt.rejected : null;
  const pinned = rejected !== null && issueDate === attempt.rejected;
  const issueOpen = issueDate !== null && issueDate !== dismissed;
  const [binding, setBinding] = useState<{ anchor: HTMLButtonElement; scope: HTMLElement } | null>(
    null,
  );
  // Re-resolve after changing the month or selector so the carrier is never attached to a stale day.
  useIsoLayoutEffect(() => {
    const calendar = root.current;
    const anchor =
      issueOpen && issueDate
        ? calendar?.querySelector<HTMLButtonElement>(dateSelector(issueDate))
        : null;
    const scope = panelScope?.() ?? calendar;
    setBinding(anchor && scope ? { anchor, scope } : null);
  }, [issueDate, issueOpen, window.first, window.last, currentView, panelScope]);

  const dayNumbers = useMemo(
    () => Array.from({ length: 31 }, (_, index) => locale.dayNumber(index + 1)),
    [locale],
  );
  const [labels, projection] = useDateProjection(`${id}-dates`, () => ({
    weekStart: locale.weekStart,
    weekdays: locale.weekdayLabels,
    dayNumbers,
    months:
      hasDate && currentView === 'days'
        ? months.map((month) => ({
            name: locale.monthYearLabel(month.start),
            shortName: locale.monthLabel(month.start),
            days: month.days.map((date) => ({
              name: locale.dayLabel(date),
              issue: rules.dayIssue(date),
            })),
          }))
        : [],
    month: locale.monthLabel(monthToLabel),
    year: locale.yearLabel(year),
    conflict:
      !disabled && value && rules.answerIssue(value) !== null
        ? [
            typeof value === 'string'
              ? locale.dateLabel(value)
              : value.map(locale.dateLabel).join(' – '),
            rules.answerIssue(value),
          ].join(' · ')
        : null,
    rangeDuration: range ? messages.selectedDays(rangeDays(range)) : null,
  }));

  const cancelHoverExit = (): void => {
    root.current?.ownerDocument.defaultView?.clearTimeout(hoverExit.current);
    hoverExit.current = undefined;
  };
  useEffect(() => {
    const owner = root.current?.ownerDocument.defaultView;
    return () => owner?.clearTimeout(hoverExit.current);
  }, []);
  const leaveDay = (): void => {
    cancelHoverExit();
    if (issueOpen && !pinned) {
      hoverExit.current = root.current?.ownerDocument.defaultView?.setTimeout(
        () => setPointerDate(null),
        160,
      );
    } else {
      setPointerDate(null);
    }
  };
  const hoverDay = (day: CalendarDate): void => {
    cancelHoverExit();
    setPointerDate(day);
    if (dismissed === day) {
      setDismissed(null);
    }
  };

  const selectDay = (day: CalendarDate): void => {
    if (disabled) {
      return;
    }
    const issue = issueOf(day);
    if (issue !== null) {
      setAttempt({ authority, anchor, rejected: day });
      setDismissed(null);
      return;
    }
    if (readOnly) {
      return;
    }
    setAnchorLost(null);
    setDismissed(null);
    if (mode === 'range' && !anchor) {
      setAttempt({ authority, anchor: day, rejected: null });
      return;
    }
    clearAttempt();
    setPointerDate(null);
    onSelect(anchor ? orderedRange(anchor, day) : day);
  };

  const moveDay = (event: KeyboardEvent<HTMLButtonElement>, day: CalendarDate): void => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }
    const rtl =
      event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget)
        .direction === 'rtl';
    const next = dayFromKey(day, event.key, event.shiftKey, rtl, labels.weekStart);
    if (!next) {
      return;
    }
    event.preventDefault();
    const lower = yearLayout
      ? monthStart((yearMin - 1) * 12)
      : monthStart(Math.min(window.first, minMonth));
    const upper = yearLayout
      ? monthEnd(yearMax * 12 - 1)
      : monthEnd(Math.max(window.last, maxMonth));
    const target = next < lower ? lower : next > upper ? upper : next;
    if (target === day) {
      return;
    }
    cancelHoverExit();
    setPointerDate(null);
    focus(dateSelector(target));
    setActiveDate(target);
    if (!includes(target)) {
      setViewMonth(monthIndex(target));
    }
  };

  const chooseView = (next: SelectorView): void => {
    focus();
    setView(next);
    setPeriod(null);
    setYearPage(null);
    setPointerDate(null);
    setFocusDate(null);
  };
  const selectPeriod = (selected: number): void => {
    const target =
      currentView === 'months' ? selected : (selected - 1) * 12 + (monthIndex(active) % 12);
    const clampedMonth = clamp(target, minMonth, maxMonth);
    const day = dateInMonth(active, clampedMonth);
    const targetDate = day < rules.min ? rules.min : day > rules.max ? rules.max : day;
    focus(dateSelector(targetDate));
    setView('days');
    setViewMonth(clampedMonth);
    setActiveDate(targetDate);
  };

  const escape = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      disabled
    ) {
      return;
    }
    if (issueOpen && binding) {
      return;
    } // The Tooltip runtime owns the topmost Escape.
    if (currentView !== 'days') {
      event.preventDefault();
      focus(`[data-unica-calendar-selector="${currentView}"]`);
      setView('days');
    } else if (!panel && anchor) {
      event.preventDefault();
      clearAttempt();
    }
  };

  const step = yearLayout ? 12 : 1;
  const navigate = (direction: -1 | 1): void => {
    setPointerDate(null);
    setFocusDate(null);
    if (currentView === 'years') {
      setYearPage(page + direction * 12);
      setPeriod(direction > 0 ? page + 12 : page - 1);
    } else {
      const next = yearLayout
        ? (clamp(year + direction, yearMin, yearMax) - 1) * 12 + (displayMonth % 12)
        : window.first + direction * step;
      setViewMonth(clamp(next, minMonth, maxMonth));
      setActiveDate(null);
    }
  };
  const navigationUnit = currentView === 'years' ? 'year-page' : yearLayout ? 'year' : 'month';
  const canPrevious = currentView === 'years' ? page > yearMin : window.first > window.lower;
  const canNext = currentView === 'years' ? page + 11 < yearMax : window.first < window.upper;
  const chooseMonthLabel = messages.chooseMonth(labels.month);
  const chooseYearLabel = messages.chooseYear(labels.year);
  const navigator = (direction: -1 | 1): ReactElement => (
    <button
      type="button"
      className={cx('unica-calendar-nav', direction > 0 && 'unica-calendar-nav-next')}
      disabled={disabled || !(direction < 0 ? canPrevious : canNext)}
      aria-label={direction < 0 ? messages.previous(navigationUnit) : messages.next(navigationUnit)}
      onClick={() => navigate(direction)}
    >
      <CaretGlyph className="unica-calendar-arrow" direction={direction < 0 ? 'left' : 'right'} />
    </button>
  );

  const noAvailable = !available;
  const feedback = disabled
    ? null
    : noAvailable
      ? messages.noAvailableDates
      : readOnly
        ? [labels.rangeDuration, messages.readOnly].filter(Boolean).join(' · ')
        : mode === 'range'
          ? anchor
            ? [
                messages.chooseLastDate(locale.dateLabel(anchor)),
                preview && candidate !== anchor ? messages.previewDays(rangeDays(preview)) : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : [labels.rangeDuration, messages.chooseFirstDate].filter(Boolean).join(' · ')
          : null;
  const longestPreview =
    anchor && !noAvailable
      ? [
          messages.chooseLastDate(locale.dateLabel(anchor)),
          messages.previewDays(
            Math.max(
              rangeDays(orderedRange(anchor, window.from)),
              rangeDays(orderedRange(anchor, window.to)),
            ),
          ),
        ].join(' · ')
      : null;
  const issueId = `${id}-issue`;

  return (
    <CalendarFocus
      root={root}
      getScope={panelScope}
      enabled={!disabled && hasDate}
      fallbackSelector={fallbackSelector}
      intent={intent}
    >
      <div
        {...attributes}
        className={cx('unica-calendar', className)}
        ref={mergedRef}
        data-unica-calendar-size={size}
        data-unica-calendar-multiple={dataFlag(yearLayout || count > 1)}
        data-unica-calendar-disabled={dataFlag(disabled)}
        data-unica-calendar-readonly={dataFlag(readOnly)}
        data-unica-calendar-panel={dataFlag(panel)}
        data-unica-calendar-mode={mode}
        data-unica-calendar-pending={dataFlag(!hasDate)}
        aria-disabled={disabled || undefined}
        onKeyDown={escape}
      >
        {!hasDate && (
          <div
            className="unica-calendar-months"
            data-unica-calendar-year={dataFlag(yearLayout)}
            aria-hidden="true"
          >
            {months.map(({ start }) => (
              <div key={start} className="unica-calendar-placeholder" />
            ))}
          </div>
        )}
        {hasDate && (
          <>
            <div className="unica-calendar-heading">
              {currentView !== 'months' && navigator(-1)}
              <div className="unica-calendar-heading-label" aria-live="polite">
                {currentView === 'years' ? (
                  <span>
                    {locale.yearLabel(page)} – {locale.yearLabel(Math.min(page + 11, 9999))}
                  </span>
                ) : currentView === 'months' ? (
                  <span>{labels.year}</span>
                ) : (
                  <>
                    {!yearLayout && (
                      <button
                        type="button"
                        className="unica-calendar-title-button"
                        aria-label={chooseMonthLabel}
                        disabled={disabled}
                        data-unica-calendar-selector="months"
                        onClick={() => chooseView('months')}
                      >
                        {labels.month}
                      </button>
                    )}
                    <button
                      type="button"
                      className="unica-calendar-title-button"
                      aria-label={chooseYearLabel}
                      disabled={disabled}
                      data-unica-calendar-selector="years"
                      onClick={() => chooseView('years')}
                    >
                      {labels.year}
                    </button>
                  </>
                )}
              </div>
              {currentView !== 'months' && navigator(1)}
            </div>
            {currentView === 'days' ? (
              <div
                className="unica-calendar-months"
                data-unica-calendar-year={dataFlag(yearLayout)}
              >
                {months.map((month, index) => (
                  <CalendarMonth
                    key={month.start}
                    month={month}
                    labels={labels.months[index]!}
                    weekdays={labels.weekdays}
                    weekStart={labels.weekStart}
                    dayNumbers={labels.dayNumbers}
                    heading={yearLayout ? 'month' : count > 1 ? 'month-year' : undefined}
                    value={single}
                    range={range}
                    preview={preview}
                    candidate={candidate}
                    anchor={anchor}
                    active={active}
                    today={today}
                    rejected={rejected !== null ? attempt.rejected : null}
                    issueDate={issueDate}
                    issueId={issueId}
                    messages={messages}
                    isRange={mode === 'range'}
                    disabled={disabled}
                    readOnly={readOnly}
                    getDayIndicator={getDayIndicator}
                    onSelect={selectDay}
                    onDayKey={moveDay}
                    onDayFocus={(day, inspect) => {
                      setActiveDate(day);
                      if (
                        inspect ||
                        root.current?.hasAttribute('data-unica-calendar-keyboard-focus')
                      ) {
                        setFocusDate(day);
                        if (dismissed === day) {
                          setDismissed(null);
                        }
                      }
                    }}
                    onDayBlur={() => setFocusDate(null)}
                    onDayHover={hoverDay}
                    onDayLeave={leaveDay}
                    action={
                      canChooseToday ? (
                        <button
                          type="button"
                          className="unica-calendar-today"
                          onFocus={() => setPointerDate(null)}
                          onClick={() => selectDay(today)}
                        >
                          {messages.today}
                        </button>
                      ) : null
                    }
                  />
                ))}
              </div>
            ) : (
              <CalendarPeriods
                first={selectorFirst}
                minimum={selectorMin}
                maximum={selectorMax}
                active={activePeriod}
                selected={selectorSelected}
                label={currentView === 'months' ? chooseMonthLabel : chooseYearLabel}
                labelOf={
                  currentView === 'months'
                    ? (index) => locale.monthShortLabel(monthStart(index))
                    : (index) => (index <= 9999 ? locale.yearLabel(index) : '')
                }
                disabled={disabled}
                onMove={(index) => {
                  focus(`[data-unica-calendar-option="${index}"]`);
                  setPeriod(index);
                }}
                onSelect={selectPeriod}
              />
            )}
            <Tooltip
              anchor={binding?.anchor ?? null}
              label={chosenIssue ?? ''}
              open={issueOpen && binding?.anchor.dataset.unicaCalendarDate === issueDate}
              avoid={pinned ? binding?.scope : null}
              className="unica-calendar-tooltip"
              onPointerEnter={cancelHoverExit}
              onPointerLeave={leaveDay}
              onClick={() => setDismissed(issueDate)}
              onOpenChange={(open, details) => {
                if (open) {
                  return;
                }
                const scope = panelScope?.() ?? root.current;
                if (
                  details.reason === 'outside-press' &&
                  scope &&
                  details.originalEvent?.composedPath().includes(scope)
                ) {
                  return;
                }
                setDismissed(issueDate);
              }}
            />
            <span id={issueId} hidden>
              {chosenIssue}
            </span>
            <span className="unica-calendar-announcement" role="status">
              {rejected ?? anchorLost}
            </span>
            {feedback && (
              <div
                className="unica-calendar-feedback"
                data-unica-calendar-prompt={longestPreview ?? undefined}
                aria-live={anchor && preview && pointerDate ? undefined : 'polite'}
              >
                <bdi>{feedback}</bdi>
              </div>
            )}
            {labels.conflict && !panel && (
              <div className="unica-calendar-feedback" role="status">
                <bdi>{labels.conflict}</bdi>
              </div>
            )}
          </>
        )}
        {projection}
      </div>
    </CalendarFocus>
  );
}
