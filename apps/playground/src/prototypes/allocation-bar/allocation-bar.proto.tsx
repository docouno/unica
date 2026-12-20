import { useRef, useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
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
  value = [],
  selectionMode = 'multiple',
  onValueChange,
  summary,
  formatValue = (amount) => fmt.format(amount),
  ...subject
}: {
  label: string;
  items: readonly Allocation[];
  max: number;
  unit?: string;
  summary?: ReactNode;
  formatValue?: (amount: number) => ReactNode;
  value?: readonly string[] | undefined;
  selectionMode?: 'single' | 'multiple';
  onValueChange?: ((ids: string[]) => void) | undefined;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const used = items.reduce((sum, item) => sum + item.value, 0);
  const excluded = items.reduce((sum, item) => sum + (item.excluded ?? 0), 0);
  const scale = Math.max(used, max);
  const inspected = hover ?? focus;
  const over = used > max;
  const enabled = !!onValueChange;
  const toggle = (id: string) => {
    setHover(null);
    if (value.includes(id)) {
      onValueChange?.(value.filter((entry) => entry !== id));
    } else {
      onValueChange?.(selectionMode === 'single' ? [id] : [...value, id]);
    }
  };
  const preview = (id: string) => (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      setHover(id);
    }
  };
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
        data-emphasis={inspected !== null || value.length > 0 || undefined}
        onPointerLeave={() => setHover(null)}
      >
        {items.map(
          (item, index) =>
            item.value > 0 && (
              <span
                key={item.id}
                className="viz-budget-part"
                data-active={inspected === item.id || value.includes(item.id) || undefined}
                style={{
                  inlineSize: (item.value / scale) * 100 + '%',
                  color: 'var(--series-' + item.series + ')',
                }}
                onPointerEnter={preview(item.id)}
                onPointerLeave={() => setHover(null)}
                onClick={() => {
                  if (enabled) {
                    const choices = root.current?.querySelectorAll<HTMLElement>(
                      'button.viz-budget-choice',
                    );
                    choices?.[index]?.focus({ preventScroll: true });
                    setFocus(null);
                    toggle(item.id);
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
      <div className="viz-budget-key" role={enabled ? 'group' : 'list'} aria-label={label}>
        {items.map((item) => {
          const selected = value.includes(item.id);
          const skipped = item.excluded ?? 0;
          const detail = item.detail ?? (skipped > 0 ? fmt.format(skipped) + ' excluded' : null);
          const shared = {
            className: 'viz-budget-choice',
            'data-selected': selected || undefined,
            'data-linked': inspected === item.id || undefined,
            onPointerEnter: preview(item.id),
            onPointerLeave: () => setHover(null),
            style: { color: 'var(--series-' + item.series + ')' },
          };
          const content = (
            <>
              <bdi className="viz-budget-value">{formatValue(item.value)}</bdi>
              <span className="viz-budget-name">
                <span className="viz-budget-swatch" />
                <span className="viz-budget-label">{item.label}</span>
              </span>
              {detail && (
                <span className="viz-budget-detail" data-excluded={skipped > 0 || undefined}>
                  <bdi>{detail}</bdi>
                </span>
              )}
            </>
          );
          return enabled ? (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              data-focus={focus === item.id || undefined}
              onPointerDown={() => setFocus(null)}
              {...shared}
              onFocus={(event) => {
                if (event.currentTarget.matches(':focus-visible')) {
                  setHover(null);
                  setFocus(item.id);
                }
              }}
              onBlur={() => setFocus(null)}
              onClick={() => toggle(item.id)}
              onKeyDown={(event) => {
                setFocus(item.id);
                if (event.key === 'Escape' && value.length > 0) {
                  event.stopPropagation();
                  setHover(null);
                  onValueChange?.([]);
                }
              }}
            >
              {content}
            </button>
          ) : (
            <div key={item.id} role="listitem" {...shared}>
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
