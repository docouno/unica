import { useId, useRef, useState } from 'react';
import { Badge } from '@docouno/unica';
import type { Series } from '../meter/meter.proto.js';
import './allocation-bar.css';

export interface Allocation {
  id: string;
  label: string;
  value: number;
  series: Series;
  excluded?: number;
}
const fmt = new Intl.NumberFormat('en-US');
export function AllocationBar({
  label,
  items,
  max,
  unit,
  value,
  onValueChange,
  ...subject
}: {
  label: string;
  items: readonly Allocation[];
  max: number;
  unit: string;
  value?: string | undefined;
  onValueChange?: ((id: string) => void) | undefined;
}) {
  const name = useId();
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const used = items.reduce((sum, item) => sum + item.value, 0);
  const excluded = items.reduce((sum, item) => sum + (item.excluded ?? 0), 0);
  const scale = Math.max(used, max);
  const active = hover ?? focus ?? value;
  const over = used > max;
  const enabled = !!onValueChange;
  return (
    <div {...subject} className="viz-budget" role="group" aria-label={label}>
      <div className="viz-budget-heading">
        <div>
          <span className="viz-budget-title">{label}</span>
          <div className="viz-budget-total" dir="auto">
            <bdi>{fmt.format(used)}</bdi>
            <span>
              of {fmt.format(max)} {unit}
            </span>
          </div>
        </div>
        <div className="viz-budget-balance">
          {over ? (
            <Badge status="warning">
              <bdi>{fmt.format(used - max)} over limit</bdi>
            </Badge>
          ) : (
            <bdi>{fmt.format(max - used)} available</bdi>
          )}
          {excluded > 0 && (
            <bdi className="viz-budget-warning">{fmt.format(excluded)} excluded</bdi>
          )}
        </div>
      </div>
      <div
        className="viz-budget-scale"
        aria-hidden="true"
        data-live={enabled || undefined}
        onPointerLeave={() => setHover(null)}
      >
        {items.map(
          (item) =>
            item.value > 0 && (
              <span
                key={item.id}
                className="viz-budget-part"
                data-active={active === item.id || undefined}
                style={{
                  inlineSize: (item.value / scale) * 100 + '%',
                  color: 'var(--series-' + item.series + ')',
                }}
                onPointerEnter={() => setHover(item.id)}
                onPointerLeave={() => setHover(null)}
                onClick={() => {
                  if (enabled) {
                    inputs.current.get(item.id)?.focus({ preventScroll: true });
                    onValueChange(item.id);
                  }
                }}
              />
            ),
        )}
        {over && (
          <span
            className="viz-budget-excess"
            style={{ inlineSize: ((used - max) / scale) * 100 + '%' }}
          />
        )}
      </div>
      <div
        className="viz-budget-key"
        role={enabled ? 'radiogroup' : 'list'}
        aria-label={label + ' breakdown'}
      >
        {items.map((item) => {
          const selected = value === item.id;
          const Row = enabled ? 'label' : 'div';
          return (
            <Row
              key={item.id}
              role={enabled ? undefined : 'listitem'}
              className="viz-budget-choice"
              data-selected={selected || undefined}
              data-linked={active === item.id || undefined}
              onPointerEnter={() => setHover(item.id)}
              onPointerLeave={() => setHover(null)}
              style={{ color: 'var(--series-' + item.series + ')' }}
            >
              {enabled && (
                <input
                  type="radio"
                  name={name}
                  value={item.id}
                  checked={selected}
                  ref={(el) => {
                    if (el) {
                      inputs.current.set(item.id, el);
                    } else {
                      inputs.current.delete(item.id);
                    }
                  }}
                  onChange={() => onValueChange(item.id)}
                  onFocus={() => {
                    setHover(null);
                    setFocus(item.id);
                  }}
                  onBlur={() => setFocus(null)}
                />
              )}
              <span className="viz-budget-swatch" />
              <span className="viz-budget-label">{item.label}</span>
              <bdi>{fmt.format(item.value)}</bdi>
              {!!item.excluded && (
                <span className="unica-visually-hidden">{fmt.format(item.excluded)} excluded</span>
              )}
            </Row>
          );
        })}
      </div>
    </div>
  );
}
