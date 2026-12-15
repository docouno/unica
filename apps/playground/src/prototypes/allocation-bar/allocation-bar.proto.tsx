import { useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Badge } from '@docouno/unica';
import type { Series } from '../meter/meter.proto.js';
import './allocation-bar.css';

export interface Allocation {
  id: string;
  label: string;
  value: number;
  series: Series;
  excluded?: number;
  detail?: string;
}
const fmt = new Intl.NumberFormat('en-US');
export function AllocationBar({
  label,
  items,
  max,
  unit,
  value,
  onValueChange,
  summary,
  tabProps,
  formatValue = (amount) => fmt.format(amount),
  ...subject
}: {
  label: string;
  items: readonly Allocation[];
  max: number;
  unit: string;
  summary?: ReactNode;
  tabProps?: (item: Allocation, index: number) => ComponentPropsWithRef<'button'>;
  formatValue?: (amount: number) => string;
  value?: string | undefined;
  onValueChange?: ((id: string) => void) | undefined;
}) {
  const name = useId();
  const root = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const used = items.reduce((sum, item) => sum + item.value, 0);
  const excluded = items.reduce((sum, item) => sum + (item.excluded ?? 0), 0);
  const scale = Math.max(used, max);
  const active = hover ?? focus ?? value;
  const over = used > max;
  const enabled = !!onValueChange;
  return (
    <div {...subject} ref={root} className="viz-budget" role="group" aria-label={label}>
      {summary ?? (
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
      )}
      <div
        className="viz-budget-scale"
        aria-hidden="true"
        data-live={enabled || undefined}
        onPointerLeave={() => setHover(null)}
      >
        {items.map(
          (item, index) =>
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
                    const choices = root.current?.querySelectorAll<HTMLElement>(
                      '.viz-budget-choice input, button.viz-budget-choice',
                    );
                    choices?.[index]?.focus({ preventScroll: true });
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
        role={tabProps ? 'tablist' : enabled ? 'radiogroup' : 'list'}
        aria-label={tabProps ? label : label + ' breakdown'}
      >
        {items.map((item, index) => {
          const selected = value === item.id;
          const shared = {
            className: 'viz-budget-choice',
            'data-selected': selected || undefined,
            'data-linked': active === item.id || undefined,
            onPointerEnter: () => setHover(item.id),
            onPointerLeave: () => setHover(null),
            style: { color: 'var(--series-' + item.series + ')' },
          };
          const content = (
            <>
              <span className="viz-budget-swatch" />
              <span className="viz-budget-label">{item.label}</span>
              <bdi>{formatValue(item.value)}</bdi>
              {item.detail ? (
                <span className="viz-budget-detail">{item.detail}</span>
              ) : (
                !!item.excluded && (
                  <span className="unica-visually-hidden">
                    {fmt.format(item.excluded)} excluded
                  </span>
                )
              )}
            </>
          );
          if (tabProps) {
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                {...shared}
                {...tabProps(item, index)}
                onClick={() => onValueChange?.(item.id)}
              >
                {content}
              </button>
            );
          }
          if (!onValueChange) {
            return (
              <div key={item.id} role="listitem" {...shared}>
                {content}
              </div>
            );
          }
          return (
            <label key={item.id} {...shared}>
              <input
                type="radio"
                name={name}
                value={item.id}
                checked={selected}
                onChange={() => onValueChange(item.id)}
                onFocus={() => {
                  setHover(null);
                  setFocus(item.id);
                }}
                onBlur={() => setFocus(null)}
              />
              {content}
            </label>
          );
        })}
      </div>
    </div>
  );
}
