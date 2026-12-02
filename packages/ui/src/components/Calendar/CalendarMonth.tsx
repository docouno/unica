import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import { dataFlag } from '../../core/cx.js';
import { weekday } from './civil-date.js';
import type { CalendarMonth as Month } from './calendar-window.js';
import type { CalendarDate, CalendarMessages, DateRange } from './types.js';

export interface CalendarMonthLabels {
  readonly name: string;
  readonly shortName: string;
  readonly days: readonly {
    readonly name: string;
    readonly issue: string | null;
  }[];
}

interface CalendarMonthProps {
  readonly month: Month;
  readonly labels: CalendarMonthLabels;
  readonly weekdays: readonly { label: string; short: string }[];
  readonly weekStart: number;
  readonly dayNumbers: readonly string[];
  readonly heading: 'month' | 'month-year' | undefined;
  readonly value: CalendarDate | null;
  readonly range: DateRange | null;
  readonly preview: DateRange | null;
  readonly candidate: CalendarDate | null;
  readonly anchor: CalendarDate | null;
  readonly active: CalendarDate;
  readonly today: CalendarDate | undefined;
  readonly rejected: CalendarDate | null;
  readonly issueDate: CalendarDate | null;
  readonly issueId: string;
  readonly messages: CalendarMessages;
  readonly isRange: boolean;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly getDayIndicator: ((date: CalendarDate) => string | null) | undefined;
  readonly onSelect: (date: CalendarDate) => void;
  readonly onDayKey: (event: KeyboardEvent<HTMLButtonElement>, date: CalendarDate) => void;
  readonly onDayFocus: (date: CalendarDate, inspect: boolean) => void;
  readonly onDayBlur: () => void;
  readonly onDayHover: (date: CalendarDate) => void;
  readonly onDayLeave: () => void;
  readonly action: ReactNode;
}

function isInRange(day: CalendarDate, range: DateRange | null): boolean {
  return range !== null && day >= range[0] && day <= range[1];
}

export function CalendarMonth({
  month,
  labels,
  weekdays,
  weekStart,
  dayNumbers,
  heading,
  value,
  range,
  preview,
  candidate,
  anchor,
  active,
  today,
  rejected,
  issueDate,
  issueId,
  messages,
  isRange,
  disabled,
  readOnly,
  getDayIndicator,
  onSelect,
  onDayKey,
  onDayFocus,
  onDayBlur,
  onDayHover,
  onDayLeave,
  action,
}: CalendarMonthProps): ReactElement {
  const offset = (weekday(month.start) - weekStart + 7) % 7;
  return (
    <div className="unica-calendar-month">
      {heading && (
        <div className="unica-calendar-month-title">
          {heading === 'month' ? labels.shortName : labels.name}
        </div>
      )}
      <div
        className="unica-calendar-grid"
        role="grid"
        aria-label={labels.name}
        aria-multiselectable={isRange || undefined}
        aria-readonly={readOnly || undefined}
      >
        <div role="row" className="unica-calendar-week">
          {weekdays.map(({ label, short }, index) => (
            <span
              role="columnheader"
              key={index}
              className="unica-calendar-weekday"
              aria-label={label}
            >
              {short}
            </span>
          ))}
        </div>
        {Array.from({ length: 6 }, (_, row) => (
          <div role="row" className="unica-calendar-week" key={row}>
            {Array.from({ length: 7 }, (_, column) => {
              const index = row * 7 + column - offset;
              const day = month.days[index];
              if (!day) {
                return <div role="gridcell" key={column} className="unica-calendar-cell" />;
              }
              const dayLabel = labels.days[index]!;
              const selected = isInRange(day, range) || day === value;
              const acceptedEdge = day === range?.[0] || day === range?.[1];
              const previewDay = isInRange(day, preview);
              const draftDay = day === anchor;
              const edge = day === value || acceptedEdge || (draftDay && !range);
              const reason = dayLabel.issue;
              const band = isRange && selected ? range : previewDay ? preview : null;
              const otherBand = band === range ? preview : range;
              const start =
                day === band?.[0] && !(isInRange(day, otherBand) && day > otherBand![0]);
              const end = day === band?.[1] && !(isInRange(day, otherBand) && day < otherBand![1]);
              const edgeLabel = acceptedEdge
                ? range?.[0] === range?.[1]
                  ? messages.oneDayRange
                  : day === range?.[0]
                    ? messages.rangeStart
                    : messages.rangeEnd
                : draftDay
                  ? messages.rangeStart
                  : null;
              const indicator = getDayIndicator?.(day);
              const label = [dayLabel.name, edgeLabel, reason, indicator]
                .filter(Boolean)
                .join(', ');
              return (
                <div
                  role="gridcell"
                  key={column}
                  className="unica-calendar-cell"
                  data-unica-calendar-range={dataFlag(band !== null)}
                  data-unica-calendar-range-start={dataFlag(start)}
                  data-unica-calendar-range-end={dataFlag(end)}
                  data-unica-calendar-preview-range={dataFlag(previewDay && !selected)}
                  aria-selected={selected}
                >
                  <button
                    type="button"
                    className="unica-calendar-day"
                    data-unica-calendar-date={day}
                    data-unica-calendar-edge={dataFlag(edge)}
                    data-unica-calendar-candidate={dataFlag(
                      previewDay && day === candidate && day !== anchor && !acceptedEdge,
                    )}
                    data-unica-calendar-draft-anchor={dataFlag(
                      draftDay && !!range && !acceptedEdge,
                    )}
                    data-unica-calendar-rejected={dataFlag(
                      day === rejected || day === issueDate || (selected && reason !== null),
                    )}
                    data-unica-calendar-actionable={dataFlag(
                      !readOnly && !disabled && reason === null,
                    )}
                    data-unica-calendar-today={dataFlag(day === today)}
                    disabled={disabled}
                    aria-disabled={reason !== null || undefined}
                    aria-current={day === today ? 'date' : undefined}
                    aria-describedby={day === issueDate && reason === null ? issueId : undefined}
                    aria-label={label}
                    tabIndex={day === active && !disabled ? 0 : -1}
                    onClick={() => onSelect(day)}
                    onKeyDown={(event) => onDayKey(event, day)}
                    onFocus={(event) =>
                      onDayFocus(day, event.currentTarget.matches(':focus-visible'))
                    }
                    onBlur={onDayBlur}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== 'touch') {
                        onDayHover(day);
                      }
                    }}
                    onPointerLeave={onDayLeave}
                  >
                    <span>{dayNumbers[index]}</span>
                    {indicator && <i className="unica-calendar-indicator" aria-hidden="true" />}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {action}
    </div>
  );
}
