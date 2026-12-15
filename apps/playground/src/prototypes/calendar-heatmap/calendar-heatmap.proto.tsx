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
  const scroller = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [cursor, setCursor] = useState<string | null>(null);
  const [tip, setTip] = useState<HTMLButtonElement | null>(null);
  const first = days[0]?.date;
  const last = days.at(-1)?.date;
  const offset = first ? (new Date(first).getUTCDay() + 6) % 7 : 0;
  const weeks = Math.ceil((days.length + offset) / 7);
  const entry = [cursor, value, last].find((key) => key && days.some((day) => day.date === key));
  useEffect(() => {
    const rail = scroller.current;
    if (!rail || !last) {
      return;
    }
    const rtl = getComputedStyle(rail).direction === 'rtl';
    const sign = rtl ? -1 : 1;
    // Keep an inspected week in view across resizes. A new range starts at its end.
    let anchor = 1;
    const remember = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      if (max > 0) {
        anchor = Math.abs(rail.scrollLeft) / max;
      }
    };
    const align = () => {
      rail.scrollLeft = sign * anchor * (rail.scrollWidth - rail.clientWidth);
    };
    align();
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(align);
    observer.observe(rail);
    rail.addEventListener('scroll', remember);
    return () => {
      observer.disconnect();
      rail.removeEventListener('scroll', remember);
    };
  }, [first, last]);
  if (!days.length) {
    return <div {...subject}>No activity data</div>;
  }
  const monthLabels = days.flatMap(({ date }, i) => {
    if (i > 0 && date.slice(-2) !== '01') {
      return [];
    }
    const col = Math.floor((i + offset) / 7);
    if (i === 0 && Number(date.slice(-2)) > 14) {
      return [];
    }
    return [{ col, label: formatMonth(date), end: col > weeks - 3 }];
  });
  const columns = Array.from({ length: weeks }, (_, i) => i);
  return (
    <div
      {...subject}
      className="viz-calendar"
      style={{ '--viz-weeks': weeks } as React.CSSProperties}
    >
      <div className="viz-calendar-body">
        <div className="viz-calendar-rail" aria-hidden="true">
          {weekdays.map((day, i) => (
            <span key={day}>{i % 2 === 0 ? day : ''}</span>
          ))}
        </div>
        <div
          className="viz-calendar-scroll unica-scrollbar unica-scrollbar--compact"
          ref={scroller}
          onScroll={(e) => {
            if (!tip) {
              return;
            }
            const bounds = e.currentTarget.getBoundingClientRect();
            const cell = tip.getBoundingClientRect();
            if (
              !tip.matches(':focus-visible') ||
              cell.left < bounds.left ||
              cell.right > bounds.right
            ) {
              setTip(null);
            }
          }}
        >
          <div className="viz-calendar-months" aria-hidden="true">
            {monthLabels.map(({ col, label, end }) => (
              <span
                key={col}
                data-end={end || undefined}
                style={{ gridColumn: end ? -2 : col + 1 }}
              >
                {label}
              </span>
            ))}
          </div>
          <div
            role="grid"
            aria-label={label}
            className="viz-calendar-grid"
            onMouseLeave={() => {
              if (!tip?.matches(':focus-visible')) {
                setTip(null);
              }
            }}
          >
            {weekdays.map((weekday, row) => (
              <div role="row" key={weekday} className="viz-calendar-weekday">
                {columns.map((col) => {
                  const i = col * 7 + row - offset;
                  const day = days[i];
                  if (!day) {
                    return <span key={col} role="gridcell" aria-disabled="true" />;
                  }
                  const { date, count } = day;
                  const description =
                    day.description ??
                    dayFormat.format(new Date(date)) +
                      ' — ' +
                      (count === 0 ? 'No changes' : count + (count === 1 ? ' change' : ' changes'));
                  return (
                    <div key={date} role="gridcell" aria-selected={value === date}>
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
                        onClick={() => onValueChange(date === value ? null : date)}
                        onFocus={(e) => {
                          setCursor(date);
                          setTip(e.currentTarget);
                        }}
                        onBlur={() => setTip(null)}
                        onMouseEnter={(e) => setTip(e.currentTarget)}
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
        </div>
      </div>
      <div className="viz-calendar-legend" aria-label={label}>
        {summary && <div className="viz-calendar-summary">{summary}</div>}
        {legend(thresholds).map((range, i) => (
          <span key={range}>
            <i data-level={i} />
            {range}
          </span>
        ))}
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
  );
}
