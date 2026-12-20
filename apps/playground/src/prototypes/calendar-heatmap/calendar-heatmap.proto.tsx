import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Tooltip } from '@docouno/unica';
import './calendar-heatmap.css';

interface Day {
  date: string;
  count: number;
  description?: string;
  testId?: string;
}
const dayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const defaultWeekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
function level(n: number, thresholds: readonly [number, number, number]) {
  return n === 0 ? 0 : n < thresholds[0] ? 1 : n < thresholds[1] ? 2 : n < thresholds[2] ? 3 : 4;
}
function legend([second, third, fourth]: readonly [number, number, number]) {
  const range = (start: number, end: number) => (start === end ? String(start) : start + '–' + end);
  return [
    '0',
    range(1, second - 1),
    range(second, third - 1),
    range(third, fourth - 1),
    fourth + '+',
  ];
}

function calendarLayout(
  days: readonly Day[],
  offset: number,
  weeks: number,
  width: number,
  formatMonth: (date: string) => string,
) {
  // Balance complete weeks across bands. Keep the same buttons when a pane resizes.
  const available = Math.max(1, width - 32);
  const capacity = Math.max(8, Math.floor(available / 10));
  const bands = width ? Math.max(1, Math.ceil(weeks / capacity)) : 1;
  const layout = Array.from({ length: bands }, (_, band) => {
    const start = Math.floor((band * weeks) / bands);
    const length = Math.floor(((band + 1) * weeks) / bands) - start;
    return Array.from({ length }, (_, col) => ({ band, col, length }));
  }).flat();
  const columns = Math.max(1, Math.ceil(weeks / bands));
  const pitch = Math.min(22, available / columns);
  const monthLabels = days
    .flatMap(({ date }, i) => {
      const week = Math.floor((i + offset) / 7);
      const cell = layout[week];
      if (!cell) {
        return [];
      }
      const { col, band, length } = cell;
      const start = i === 0 || (col === 0 && (i + offset) % 7 === 0);
      if (!start && !date.endsWith('-01')) {
        return [];
      }
      // Skip a leading fragment when the next month needs the same space.
      const nextMonth = new Date(date);
      nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1, 1);
      const remaining = (nextMonth.getTime() - Date.parse(date)) / 86400000;
      const span = Math.floor((((i + offset) % 7) + remaining) / 7);
      const space = (length - col) * pitch;
      if (span * pitch < 32 && i + remaining < days.length) {
        return [];
      }
      // Right-align short trailing fragments inside their own band.
      const end = space < 32;
      return [{ col, band, length, end, label: formatMonth(date), date }];
    })
    .filter((month, i, labels) => {
      const previous = labels[i - 1];
      if (!month.end || !previous || previous.band !== month.band) {
        return true;
      }
      // At a tight trailing edge keep the last full month ahead of a partial one.
      return (month.length - previous.col) * pitch >= 64;
    });
  return { layout, columns, bands, monthLabels };
}

export function CalendarHeatmap({
  days,
  label,
  value,
  onValueChange,
  weekdays = defaultWeekdays,
  formatMonth = (date: string) => monthFormat.format(new Date(date)),
  thresholds = [2, 4, 7],
  summary,
  ...subject
}: {
  days: readonly Day[];
  weekdays?: readonly string[];
  formatMonth?: (date: string) => string;
  thresholds?: readonly [number, number, number];
  summary?: ReactNode;
  label: string;
  value: string | null;
  onValueChange: (day: string | null) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [cursor, setCursor] = useState<string | null>(null);
  const [tip, setTip] = useState<HTMLButtonElement | null>(null);
  const first = days[0]?.date;
  const last = days.at(-1)?.date;
  const offset = first ? (new Date(first).getUTCDay() + 6) % 7 : 0;
  const weeks = Math.ceil((days.length + offset) / 7);
  const [inside, setInside] = useState(false);
  const entry = [inside ? cursor : null, value, cursor, last].find(
    (key) => key && days.some((day) => day.date === key),
  );
  useEffect(() => {
    const node = container.current;
    if (!node || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(([box]) => {
      if (box) {
        setWidth(Math.floor(box.contentRect.width));
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const { layout, columns, bands, monthLabels } = calendarLayout(
    days,
    offset,
    weeks,
    width,
    formatMonth,
  );
  return (
    <div {...subject} className="viz-calendar" ref={container}>
      {!days.length ? (
        'No activity data'
      ) : (
        <div
          className="viz-calendar-period"
          style={{ '--viz-columns': columns } as React.CSSProperties}
        >
          <div
            role="grid"
            aria-label={label}
            onFocus={() => setInside(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setInside(false);
              }
            }}
            className="viz-calendar-grid"
            style={{
              gridTemplateRows: Array.from(
                { length: bands },
                () => '30px repeat(7, var(--viz-cell))',
              ).join(' '),
            }}
          >
            {monthLabels.map(({ col, band, length, end, label: month, date }) => (
              <span
                key={date}
                className="viz-calendar-month"
                aria-hidden="true"
                style={{
                  gridColumn: end ? length + 1 : col + 2,
                  justifySelf: end ? 'end' : 'start',
                  gridRow: 8 * band + 1,
                }}
              >
                {month}
              </span>
            ))}
            {Array.from({ length: bands }, (_, band) =>
              weekdays.map(
                (day, row) =>
                  row % 2 === 0 && (
                    <span
                      key={band + day}
                      className="viz-calendar-label"
                      aria-hidden="true"
                      style={{ gridColumn: 1, gridRow: 8 * band + row + 2 }}
                    >
                      {day}
                    </span>
                  ),
              ),
            )}
            {weekdays.map((weekday, row) => (
              <div role="row" key={weekday} className="viz-calendar-weekday">
                {layout.map(({ band, col }, week) => {
                  const i = week * 7 + row - offset;
                  const day = days[i];
                  const position = { gridColumn: col + 2, gridRow: band * 8 + row + 2 };
                  if (!day) {
                    return (
                      <span key={week} role="gridcell" style={position} aria-disabled="true" />
                    );
                  }
                  const { date, count } = day;
                  const description =
                    day.description ??
                    dayFormat.format(new Date(date)) +
                      ' — ' +
                      (count === 0 ? 'No changes' : count + (count === 1 ? ' change' : ' changes'));
                  return (
                    <div key={date} role="gridcell" style={position} aria-selected={value === date}>
                      <button
                        type="button"
                        className="viz-calendar-day"
                        ref={(node) => {
                          if (node) {
                            buttons.current.set(date, node);
                          } else {
                            buttons.current.delete(date);
                          }
                        }}
                        data-level={level(count, thresholds)}
                        data-testid={day.testId}
                        aria-pressed={value === date}
                        aria-label={description}
                        tabIndex={date === entry ? 0 : -1}
                        onClick={() => {
                          setCursor(date);
                          onValueChange(date === value ? null : date);
                        }}
                        onFocus={(e) => {
                          setCursor(date);
                          if (e.currentTarget.matches(':focus-visible')) {
                            setTip(e.currentTarget);
                          }
                        }}
                        onBlur={() => setTip(null)}
                        onPointerMove={(e) => {
                          if (e.pointerType === 'mouse' && tip !== e.currentTarget) {
                            setTip(e.currentTarget);
                          }
                        }}
                        onPointerLeave={(e) => {
                          if (
                            e.pointerType === 'mouse' &&
                            !e.currentTarget.matches(':focus-visible')
                          ) {
                            setTip(null);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setTip(null);
                            return;
                          }
                          const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
                          const dx = rtl ? -7 : 7;
                          const targets: Record<string, number> = {
                            ArrowLeft: i - dx,
                            ArrowRight: i + dx,
                            ArrowUp: i - 1,
                            ArrowDown: i + 1,
                            Home: 0,
                            End: days.length - 1,
                          };
                          const next = targets[e.key];
                          if (next === undefined || e.altKey || e.ctrlKey || e.metaKey) {
                            return;
                          }
                          e.preventDefault();
                          const target = days[next];
                          if (!target) {
                            return;
                          }
                          const button = buttons.current.get(target.date);
                          button?.focus({ preventScroll: true });
                          button?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="viz-calendar-legend" aria-label={label}>
            {summary && <div className="viz-calendar-summary">{summary}</div>}
            <div className="viz-calendar-ranges">
              {legend(thresholds).map((range, i) => (
                <span key={range}>
                  <i data-level={i} />
                  {range}
                </span>
              ))}
            </div>
          </div>
          <Tooltip
            anchor={tip}
            label={tip?.getAttribute('aria-label') ?? ''}
            open={!!tip}
            onOpenChange={(open) => {
              if (!open) {
                setTip(null);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
