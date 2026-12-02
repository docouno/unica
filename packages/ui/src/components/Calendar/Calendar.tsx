import type { ReactElement } from 'react';
import { useStateAuthority } from '../../core/useControllableState.js';
import { CalendarGrid } from './CalendarGrid.js';
import { initialMonth, visibleMonthCount } from './calendar-window.js';
import { equalAnswer, normalizeAnswer } from './civil-date.js';
import type { DateAnswer } from './civil-date.js';
import { useDateModel } from './date-model.js';
import type { CalendarProps, DateRange } from './types.js';
import './calendar.css';

/** Display and select civil dates or a continuous range in a borderless calendar. */
export function Calendar(props: CalendarProps): ReactElement {
  return <CalendarSelection key={props.mode ?? 'single'} {...props} />;
}

function CalendarSelection(props: CalendarProps): ReactElement {
  const {
    mode = 'single',
    value,
    defaultValue,
    onValueChange,
    defaultMonth,
    numberOfMonths,
    size,
    disabled,
    readOnly,
    getDayIndicator,
    layout,
    min,
    max,
    minRangeDays,
    maxRangeDays,
    allowUnavailableInRange,
    unavailable,
    locale,
    weekStartsOn,
    today,
    messages,
    ...rootProps
  } = props;
  for (const key of Object.keys(rootProps)) {
    const name = key.toLowerCase();
    if (
      name === 'children' ||
      name === 'dangerouslysetinnerhtml' ||
      name === 'role' ||
      name === 'tabindex' ||
      name === 'contenteditable' ||
      name.startsWith('data-unica-calendar-')
    ) {
      Reflect.deleteProperty(rootProps, key);
    }
  }
  const model = useDateModel({
    min,
    max,
    minRangeDays,
    maxRangeDays,
    allowUnavailableInRange,
    unavailable,
    locale,
    weekStartsOn,
    today,
    messages,
  });
  const announce = (next: DateAnswer): void => {
    if (props.mode === 'range') {
      props.onValueChange?.(next as DateRange | null);
    } else {
      props.onValueChange?.(next as string | null);
    }
  };
  const [answer, authority] = useStateAuthority({
    value: normalizeAnswer(value, mode),
    defaultValue: normalizeAnswer(defaultValue, mode) ?? null,
    onChange: onValueChange ? announce : undefined,
    isEqual: equalAnswer,
  });
  return (
    <CalendarGrid
      rootProps={rootProps}
      model={model}
      value={answer}
      mode={mode}
      defaultMonth={initialMonth(defaultMonth)}
      count={visibleMonthCount(numberOfMonths)}
      size={size}
      disabled={disabled}
      readOnly={readOnly}
      layout={layout}
      getDayIndicator={getDayIndicator}
      onSelect={(next) => {
        if (!equalAnswer(authority.read(), next)) {
          authority.propose(next);
        }
      }}
    />
  );
}
