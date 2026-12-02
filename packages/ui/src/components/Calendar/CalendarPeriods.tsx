import type { KeyboardEvent, ReactElement } from 'react';
import { clamp } from './civil-date.js';

export interface CalendarPeriodsProps {
  readonly first: number;
  readonly minimum: number;
  readonly maximum: number;
  readonly active: number;
  readonly selected: number;
  readonly label: string;
  readonly labelOf: (index: number) => string;
  readonly disabled: boolean;
  readonly onMove: (period: number) => void;
  readonly onSelect: (period: number) => void;
}

export function CalendarPeriods({
  first,
  minimum,
  maximum,
  active,
  selected,
  label,
  labelOf,
  disabled,
  onMove,
  onSelect,
}: CalendarPeriodsProps): ReactElement {
  const onKey = (event: KeyboardEvent<HTMLButtonElement>, period: number): void => {
    const rtl =
      event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget)
        .direction === 'rtl';
    const column = (period - first) % 3;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
        next = period + (rtl ? 1 : -1);
        break;
      case 'ArrowRight':
        next = period + (rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        next = period - 3;
        break;
      case 'ArrowDown':
        next = period + 3;
        break;
      case 'Home':
        next = period - column;
        break;
      case 'End':
        next = period + 2 - column;
        break;
      default:
        return;
    }
    event.preventDefault();
    const withinPage = clamp(next, Math.max(first, minimum), Math.min(first + 11, maximum));
    if (withinPage !== period) {
      onMove(withinPage);
    }
  };
  return (
    <div className="unica-calendar-period-grid" role="grid" aria-label={label}>
      {Array.from({ length: 4 }, (_, row) => (
        <div role="row" className="unica-calendar-period-row" key={row}>
          {Array.from({ length: 3 }, (_, column) => {
            const period = first + row * 3 + column;
            const unavailable = disabled || period < minimum || period > maximum;
            return (
              <div role="gridcell" aria-selected={period === selected} key={column}>
                <button
                  type="button"
                  className="unica-calendar-period"
                  data-unica-calendar-option={period}
                  disabled={unavailable}
                  tabIndex={!unavailable && period === active ? 0 : -1}
                  onClick={() => onSelect(period)}
                  onKeyDown={(event) => onKey(event, period)}
                >
                  {labelOf(period)}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
