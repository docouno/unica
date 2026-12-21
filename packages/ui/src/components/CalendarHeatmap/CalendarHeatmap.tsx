import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type JSX,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { cx } from '../../core/cx.js';
import { isRTL } from '../../core/dom.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useControllableState } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { hasSlotContent } from '../../internal/hasSlotContent.js';
import { useVizButtons } from '../../internal/useVizButtons.js';
import { useVizNumbers, vizRootAttributes } from '../../internal/viz.js';
import { Tooltip } from '../Tooltip/index.js';
import { calendarLayout, legend, level, validateDays } from './layout.js';
import type { CalendarHeatmapProps } from './types.js';
import './calendar-heatmap.css';

const defaultWeekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const defaultThresholds = [2, 4, 7] as const;

/** Inspect and select one day in a Monday-first grid of consecutive dates. */
export function CalendarHeatmap({
  days,
  label,
  value: controlled,
  defaultValue = null,
  onValueChange,
  weekdays = defaultWeekdays,
  formatMonth,
  thresholds = defaultThresholds,
  summary,
  locale,
  emptyMessage = 'No activity data',
  className,
  ref,
  ...subject
}: CalendarHeatmapProps): JSX.Element {
  if (
    weekdays.length !== 7 ||
    defaultWeekdays.some((_, i) => typeof weekdays[i] !== 'string') ||
    thresholds.length !== 3 ||
    [...thresholds].some((n, i) => !Number.isSafeInteger(n) || n <= (thresholds[i - 1] ?? 1))
  ) {
    throw new RangeError(
      'CalendarHeatmap requires seven weekdays and three increasing integer thresholds above one.',
    );
  }
  const numbers = useVizNumbers(locale);
  const ranges = useMemo(() => legend(thresholds, numbers), [thresholds, numbers]);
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
  const grid = useRef<HTMLDivElement>(null);
  const rootRef = useMemo(() => mergeRefs(container, ref), [ref]);
  const [width, setWidth] = useState(0);
  const keys = useMemo(() => [...descriptions.keys()], [descriptions]);
  const pointed = useRef<HTMLButtonElement | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [tip, setTip] = useState<{ date: string; node: HTMLButtonElement } | null>(null);
  const tipLabel = tip ? descriptions.get(tip.date) : undefined;
  const first = days[0]?.date;
  const last = days.at(-1)?.date;
  const offset = first ? (new Date(first).getUTCDay() + 6) % 7 : 0;
  const weeks = Math.ceil((days.length + offset) / 7);
  const [inside, setInside] = useState(false);
  const onDisable = useCallback(() => {
    pointed.current = null;
    setInside(false);
    setTip(null);
  }, [setInside, setTip]);
  const buttons = useVizButtons(keys, onDisable);
  const entry = [inside ? cursor : null, value, cursor, last].find(
    (key) => key && descriptions.has(key),
  );
  useIsoLayoutEffect(() => {
    if (pointed.current && !pointed.current.isConnected) {
      pointed.current = null;
    }
    if (inside && !container.current?.matches(':focus-within')) {
      setInside(false);
    }
    if (tip && (!tip.node.isConnected || tip.node.matches(':disabled'))) {
      // Focus recovery may already have scheduled a hint for the next day.
      setTip((current) => (current === tip ? null : current));
    }
  });
  useIsoLayoutEffect(() => {
    const node = container.current;
    const view = node?.ownerDocument.defaultView;
    if (!node || !view?.ResizeObserver) {
      return;
    }
    const observer = new view.ResizeObserver(([box]) => {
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
  useIsoLayoutEffect(() => {
    const node = grid.current;
    const view = node?.ownerDocument.defaultView;
    if (!node || !view) {
      return;
    }
    const rows = Array.from(
      node.querySelectorAll<HTMLElement>('.unica-calendar-heatmap-months'),
      (row, band) => ({
        row,
        labels: monthLabels[band]!,
        cells: Array.from(row.querySelectorAll<HTMLElement>('bdi')),
      }),
    );
    const place = () => {
      // Read all sizes before writing positions. Work back from the edge and
      // omit a name if shifting it would leave its first week uncovered.
      const sizes = rows.map(({ row, cells }) => ({
        width: row.clientWidth,
        names: cells.map((cell) => cell.offsetWidth),
      }));
      for (const [band, { labels, cells }] of rows.entries()) {
        const { width, names } = sizes[band]!;
        const pitch = (width - 32) / labels[0]!.length;
        let edge = width;
        for (let i = cells.length - 1; i >= 0; i--) {
          const anchor = cells[i]!.parentElement!;
          const size = names[i]!;
          const start = 32 + labels[i]!.col * pitch;
          const position = Math.min(start, edge - size);
          const visible = position >= 0 && position + size >= start + Math.min(size, pitch) / 2;
          anchor.style.visibility = visible ? '' : 'hidden';
          if (visible) {
            anchor.style.setProperty('--_calendar-heatmap-anchor', `${position}px`);
            edge = position - 4;
          }
        }
      }
    };
    place();
    if (!view.ResizeObserver) {
      return;
    }
    const observer = new view.ResizeObserver(place);
    for (const { row, cells } of rows) {
      observer.observe(row);
      for (const cell of cells) {
        observer.observe(cell);
      }
    }
    return () => observer.disconnect();
  }, [monthLabels]);
  return (
    <div
      {...vizRootAttributes(subject)}
      className={cx('unica-calendar-heatmap', className)}
      ref={rootRef}
    >
      {!days.length ? (
        emptyMessage
      ) : (
        <div
          className="unica-calendar-heatmap-period"
          style={{ '--_calendar-heatmap-columns': columns } as CSSProperties}
        >
          <div
            role="grid"
            ref={grid}
            aria-label={label}
            onFocusCapture={buttons.onFocusCapture}
            onBlurCapture={buttons.onBlurCapture}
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
            {monthLabels.map((months, band) => {
              const first = months[0];
              if (!first) {
                return null;
              }
              return (
                <span
                  key={band}
                  className="unica-calendar-heatmap-months"
                  aria-hidden="true"
                  style={{
                    gridColumn: `1 / ${first.length + 2}`,
                    gridRow: 8 * band + 1,
                  }}
                >
                  {months.map(({ date, label: month, col }) => (
                    <span
                      key={date}
                      className="unica-calendar-heatmap-anchor"
                      style={{ '--_calendar-heatmap-col': col } as CSSProperties}
                    >
                      <bdi className="unica-calendar-heatmap-month">{month}</bdi>
                    </span>
                  ))}
                </span>
              );
            })}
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
                  // Scrolling can move the grid under a still pointer. Wait for mouse input.
                  const inspect = (event: PointerEvent<HTMLButtonElement>) => {
                    const node = event.currentTarget;
                    if (
                      event.pointerType === 'mouse' &&
                      (pointed.current !== node || event.type === 'pointerdown') &&
                      !node.matches(':disabled')
                    ) {
                      pointed.current = node;
                      setTip({ date, node });
                    }
                  };
                  return (
                    <div key={date} role="gridcell" style={position} aria-selected={value === date}>
                      <button
                        type="button"
                        className="unica-calendar-heatmap-day"
                        ref={buttons.refs[i]}
                        data-unica-calendar-heatmap-level={level(count, thresholds)}
                        aria-pressed={value === date}
                        aria-label={description}
                        tabIndex={date === entry ? 0 : -1}
                        onClick={(event) => {
                          if (event.defaultPrevented || event.currentTarget.matches(':disabled')) {
                            return;
                          }
                          setCursor(date);
                          change(date === value ? null : date);
                        }}
                        onFocus={(e) => {
                          setCursor(date);
                          if (e.currentTarget.matches(':focus-visible')) {
                            pointed.current = null;
                            setTip({ date, node: e.currentTarget });
                          }
                        }}
                        onBlur={(event) => {
                          const node = event.currentTarget;
                          if (pointed.current === node) {
                            pointed.current = null;
                          }
                          setTip((current) => (current?.node === node ? null : current));
                        }}
                        onPointerMove={inspect}
                        onPointerDown={inspect}
                        onPointerLeave={(e) => {
                          const node = e.currentTarget;
                          if (pointed.current === node) {
                            pointed.current = null;
                            if (!node.matches(':focus-visible')) {
                              setTip((current) => (current?.node === node ? null : current));
                            }
                          }
                        }}
                        onKeyDown={(e) => {
                          if (
                            e.defaultPrevented ||
                            e.nativeEvent.isComposing ||
                            e.currentTarget.matches(':disabled')
                          ) {
                            return;
                          }
                          if (e.key === 'Escape' && tip) {
                            e.preventDefault();
                            e.stopPropagation();
                            setTip(null);
                            return;
                          }
                          const dx = isRTL(e.currentTarget) ? -7 : 7;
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
                          button?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="unica-calendar-heatmap-legend">
            {hasSlotContent(summary) && (
              <div className="unica-calendar-heatmap-summary">{summary}</div>
            )}
            <div className="unica-calendar-heatmap-ranges">
              {ranges.map((range, i) => (
                <span key={range}>
                  <i data-unica-calendar-heatmap-level={i} />
                  {range}
                </span>
              ))}
            </div>
          </div>
          <Tooltip
            className="unica-calendar-heatmap-tip"
            anchor={tip?.node ?? null}
            label={tipLabel ?? ''}
            open={!!tipLabel}
            onOpenChange={(open, { reason }) => {
              if (!open) {
                // An outside press can dismiss the old anchor during a move to a new day.
                if (reason !== 'escape' && pointed.current === tip?.node) {
                  pointed.current = null;
                }
                setTip((current) => (current === tip ? null : current));
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
