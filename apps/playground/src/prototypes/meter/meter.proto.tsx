import './meter.css';

export type Series = 1 | 2 | 3 | 4 | 5 | 6;

export function Meter({
  label,
  value,
  max,
  series = 1,
  unit = '',
  excluded = false,
  valueText,
  caption: formatted,
  statusInRow = false,
  ...subject
}: {
  label: string;
  value: number;
  max: number;
  series?: Series;
  unit?: string;
  excluded?: boolean;
  statusInRow?: boolean;
  caption?: string;
  valueText?: string;
}) {
  const valid = max > 0 && value >= 0 && Number.isFinite(value) && Number.isFinite(max);
  const number = new Intl.NumberFormat('en-US');
  const caption = valid ? (formatted ?? number.format(value) + (unit ? ' ' + unit : '')) : '—';
  const excess = valid && value > max;
  const state = valid && excluded ? 'Excluded' : excess ? 'Over limit' : '';
  return (
    <span
      {...subject}
      className="viz-meter"
      data-excluded={(valid && excluded) || undefined}
      style={{ color: 'var(--series-' + series + ')' }}
      role={valid ? 'meter' : 'img'}
      aria-label={valid ? label : label + ', unavailable'}
      aria-valuemin={valid ? 0 : undefined}
      aria-valuemax={valid ? max : undefined}
      aria-valuenow={valid ? Math.min(value, max) : undefined}
      aria-valuetext={
        valid
          ? (valueText ??
            [caption, 'of', number.format(max), unit, state].filter(Boolean).join(' '))
          : undefined
      }
    >
      <span className="viz-meter-reading">
        {valid && (
          <span className="viz-meter-track">
            <span style={{ inlineSize: Math.min(1, value / max) * 100 + '%' }} />
          </span>
        )}
        <bdi>{caption}</bdi>
      </span>
      {state && !statusInRow && <span className="viz-meter-status">{state}</span>}
    </span>
  );
}
