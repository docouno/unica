import type { CSSProperties, JSX } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { nonBlank, passiveIndicatorAttributes } from '../../core/passiveRoot.js';
import { seriesColor, useVizNumbers, vizRootAttributes } from '../../internal/viz.js';
import type { MeterProps } from './types.js';
import './meter.css';

/** A passive, bounded reading with an exact amount and optional exclusion. */
export function Meter({
  label,
  value,
  max,
  unit,
  series = 1,
  excluded = false,
  statusInRow = false,
  caption,
  valueText,
  locale,
  messages,
  className,
  style,
  ...rest
}: MeterProps): JSX.Element {
  const numbers = useVizNumbers(locale);
  const root = vizRootAttributes(passiveIndicatorAttributes(rest));
  const classes = cx('unica-meter', className);
  if (value === null || !Number.isFinite(value) || value < 0 || !Number.isFinite(max) || max <= 0) {
    return (
      <span
        {...root}
        className={classes}
        style={style}
        role="img"
        aria-label={label + ', ' + (messages?.unavailable ?? 'unavailable')}
      >
        <span className="unica-meter-reading">
          <bdi>—</bdi>
        </span>
      </span>
    );
  }

  const amount = (n: number) => [numbers.format(n), unit].filter(Boolean).join(' ');
  const actual = nonBlank(caption) ?? amount(value);
  const status = excluded
    ? (messages?.excluded ?? 'Excluded')
    : value > max
      ? (messages?.overLimit ?? 'Over limit')
      : undefined;
  const reading = [actual, messages?.of ?? 'of', amount(max), status].filter(Boolean).join(' ');
  const bounded = Math.min(value, max);
  return (
    <span
      {...root}
      className={classes}
      style={{ ...style, '--_meter-color': seriesColor(series) } as CSSProperties}
      data-unica-meter-excluded={dataFlag(excluded)}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={bounded}
      aria-valuetext={nonBlank(valueText) ?? reading}
    >
      <span className="unica-meter-reading">
        <span className="unica-meter-track">
          <span style={{ inlineSize: (bounded / max) * 100 + '%' }} />
        </span>
        <bdi>{actual}</bdi>
      </span>
      {status && !statusInRow && <span className="unica-meter-status">{status}</span>}
    </span>
  );
}
