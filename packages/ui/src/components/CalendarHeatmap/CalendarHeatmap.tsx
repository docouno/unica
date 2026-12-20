import { useMemo, useRef, useState, type JSX, type CSSProperties } from 'react';
import { cx } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useControllableState } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { useVizButtons } from '../../internal/useVizButtons.js';
import { useVizNumbers } from '../../internal/viz.js';
import { Tooltip } from '../Tooltip/index.js';
import { calendarLayout, legend, level, validateDays } from './layout.js';
import type { CalendarHeatmapProps } from './types.js';
import './calendar-heatmap.css';

const defaultWeekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Inspect and select one day in a Monday-first grid of consecutive dates. */
export function CalendarHeatmap({
  days,
  label,
  value: controlled,
  defaultValue = null,
  onValueChange,
  weekdays = defaultWeekdays,
  formatMonth,
  thresholds = [2, 4, 7],
  summary,
  locale,
  emptyMessage = 'No activity data',
  className,
  ref,
  ...subject
}: CalendarHeatmapProps): JSX.Element {
  if (
    weekdays.length !== 7 ||
    thresholds.length !== 3 ||
    thresholds.some((n, i) => !Number.isSafeInteger(n) || n < 2 || n <= (thresholds[i - 1] ?? 1))
  ) {
    throw new RangeError(
      'CalendarHeatmap requires seven weekdays and three increasing integer thresholds above one.',
    );
  }
  const numbers = useVizNumbers(locale);
  const formats = useMemo(() => {
    const tag = numbers.resolvedOptions().locale;
    return {
      day: new Intl.DateTimeFormat(tag, {
        dateStyle: 'long',
        calendar: 'gregory',
        timeZone: 'UTC',
      }),
      month: new Intl.DateTimeFormat(tag, { month: 'short', calendar: 'gregory', timeZone: 'UTC' }),
    };
  }, [numbers]);
  const descriptions = useMemo(() => {
    validateDays(days);
    return new Map(
      days.map(({ date, count, description }) => [
        date,
        description?.trim() ||
          formats.day.format(new Date(date)) +
            ' — ' +
            (count === 0
              ? 'No changes'
              : numbers.format(count) + (count === 1 ? ' change' : ' changes')),
      ]),
    );
  }, [days, formats, numbers]);
  const [value, change] = useControllableState<string | null>({
    value: controlled,
    defaultValue,
    onChange: onValueChange,
  });
  const container = useRef<HTMLDivElement>(null);
  const rootRef = useMemo(() => mergeRefs(container, ref), [ref]);
  const [width, setWidth] = useState(0);
  const buttons = useVizButtons([...descriptions.keys()]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [tip, setTip] = useState<{ date: string; node: HTMLButtonElement } | null>(null);
  const tipLabel = tip ? descriptions.get(tip.date) : undefined;
  const first = days[0]?.date;
  const last = days.at(-1)?.date;
  const offset = first ? (new Date(first).getUTCDay() + 6) % 7 : 0;
  const weeks = Math.ceil((days.length + offset) / 7);
  const [inside, setInside] = useState(false);
  const entry = [inside ? cursor : null, value, cursor, last].find(
    (key) => key && descriptions.has(key),
  );
  useIsoLayoutEffect(() => {
    if (tip && !tip.node.isConnected) {
      // Focus recovery may already have scheduled a hint for the next day.
      setTip((current) => (current === tip ? null : current));
    }
  }, [tip, days]);
  useIsoLayoutEffect(() => {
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
  const { layout, columns, bands, monthLabels } = useMemo(
    () =>
      calendarLayout(
        days,
        offset,
        weeks,
        width,
        formatMonth ?? ((date) => formats.month.format(new Date(date))),
      ),
    [days, offset, weeks, width, formatMonth, formats],
  );
  return (
    <div {...subject} className={cx('unica-calendar-heatmap', className)} ref={rootRef}>
      {!days.length ? (
        emptyMessage
      ) : (
        <div
          className="unica-calendar-heatmap-period"
          style={{ '--_calendar-heatmap-columns': columns } as CSSProperties}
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
            className="unica-calendar-heatmap-grid"
            style={{
              gridTemplateRows: Array.from(
                { length: bands },
                () => '30px repeat(7, var(--_calendar-heatmap-cell))',
              ).join(' '),
            }}
          >
            {monthLabels.map(({ col, band, length, end, label: month, date }) => (
              <span
                key={date}
                className="unica-calendar-heatmap-month"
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
                      key={band * 7 + row}
                      className="unica-calendar-heatmap-label"
                      aria-hidden="true"
                      style={{ gridColumn: 1, gridRow: 8 * band + row + 2 }}
                    >
                      {day}
                    </span>
                  ),
              ),
            )}
            {weekdays.map((_, row) => (
              <div role="row" key={row} className="unica-calendar-heatmap-weekday">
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
                  const description = descriptions.get(date);
                  return (
                    <div key={date} role="gridcell" style={position} aria-selected={value === date}>
                      <button
                        type="button"
                        className="unica-calendar-heatmap-day"
                        ref={buttons.register(date, i)}
                        data-unica-calendar-heatmap-level={level(count, thresholds)}
                        aria-pressed={value === date}
                        aria-label={description}
                        tabIndex={date === entry ? 0 : -1}
                        onClick={() => {
                          setCursor(date);
                          change(date === value ? null : date);
                        }}
                        onFocus={(e) => {
                          setCursor(date);
                          if (e.currentTarget.matches(':focus-visible')) {
                            setTip({ date, node: e.currentTarget });
                          }
                        }}
                        onBlur={() => setTip(null)}
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') {
                            setTip({ date, node: e.currentTarget });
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
                          if (e.key === 'Escape' && tip) {
                            e.preventDefault();
                            e.stopPropagation();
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
                          const button = buttons.get(target.date);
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
          <div className="unica-calendar-heatmap-legend">
            {summary && <div className="unica-calendar-heatmap-summary">{summary}</div>}
            <div className="unica-calendar-heatmap-ranges">
              {legend(thresholds).map((range, i) => (
                <span key={range}>
                  <i data-unica-calendar-heatmap-level={i} />
                  {range}
                </span>
              ))}
            </div>
          </div>
          <Tooltip
            anchor={tip?.node ?? null}
            label={tipLabel ?? ''}
            open={!!tipLabel}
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
