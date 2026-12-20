import { useState, type JSX, type PointerEvent } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { decimal, units } from '../../core/decimal.js';
import { useControllableState } from '../../core/useControllableState.js';
import { useVizButtons } from '../../internal/useVizButtons.js';
import { seriesColor, useVizNumbers } from '../../internal/viz.js';
import { Badge } from '../Badge/index.js';
import type { AllocationBarProps, AllocationItem } from './types.js';
import './allocation-bar.css';

function distribution(items: readonly AllocationItem[], max: number) {
  const ids = new Set<string>();
  if (!Number.isFinite(max) || max <= 0) {
    throw new RangeError('AllocationBar requires a positive finite max.');
  }
  // Align decimal places before summing and subtracting. A binary remainder
  // at the exact limit must never trigger the warning or the excess hatch.
  const limit = decimal(max);
  let exponent = limit.exponent;
  const amounts = items.map((item) => {
    if (!item.id.trim() || ids.has(item.id)) {
      throw new TypeError('AllocationBar requires unique nonempty IDs.');
    }
    ids.add(item.id);
    const skipped = item.excluded ?? 0;
    if (
      !Number.isFinite(item.value) ||
      item.value < 0 ||
      !Number.isFinite(skipped) ||
      skipped < 0
    ) {
      throw new RangeError('AllocationBar requires finite nonnegative amounts.');
    }
    const value = decimal(item.value);
    const excluded = decimal(skipped);
    exponent = Math.min(exponent, value.exponent, excluded.exponent);
    return { value, excluded };
  });
  const total = amounts.reduce((sum, item) => sum + units(item.value, exponent), 0n);
  const skipped = amounts.reduce((sum, item) => sum + units(item.excluded, exponent), 0n);
  const amount = (n: bigint) => Number(String(n) + 'e' + exponent);
  const used = amount(total);
  const excluded = amount(skipped);
  if (!Number.isFinite(used) || !Number.isFinite(excluded)) {
    throw new RangeError('AllocationBar requires finite totals.');
  }
  return { used, excluded, ids, remaining: amount(units(limit, exponent) - total) };
}

/** A proportional distribution with a passive legend or a category filter. */
export function AllocationBar({
  label,
  items,
  max,
  unit = '',
  locale,
  messages,
  summary,
  formatValue,
  selectionMode = 'none',
  value,
  defaultValue = [],
  onValueChange,
  className,
  ...root
}: AllocationBarProps): JSX.Element {
  const { used, excluded, ids, remaining } = distribution(items, max);
  const numbers = useVizNumbers(locale);
  const buttons = useVizButtons([...ids]);
  const [current, change] = useControllableState<readonly string[]>({
    value,
    defaultValue,
    onChange: (next) => onValueChange?.([...next]),
  });
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const enabled = selectionMode !== 'none';
  const selected = new Set<string>();
  if (enabled) {
    for (const id of current) {
      if (ids.has(id)) {
        selected.add(id);
        if (selectionMode === 'single') {
          break;
        }
      }
    }
  }
  const scale = Math.max(used, max);
  const inspected = hover && ids.has(hover) ? hover : focus && ids.has(focus) ? focus : null;
  const toggle = (id: string) => {
    setHover(null);
    if (selected.has(id)) {
      change([...selected].filter((key) => key !== id));
    } else {
      change(selectionMode === 'single' ? [id] : [...selected, id]);
    }
  };
  const preview = (id: string) => (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      setHover(id);
    }
  };
  const excludedText = (n: number) =>
    messages?.excluded?.(numbers.format(n)) ?? numbers.format(n) + ' excluded';
  const balance = numbers.format(Math.abs(remaining));
  const limit = numbers.format(max);
  return (
    <div
      {...root}
      className={cx('unica-allocation-bar', className)}
      role="group"
      aria-label={label}
    >
      {summary ?? (
        <div className="unica-allocation-bar-heading">
          <div>
            <span className="unica-allocation-bar-title">{label}</span>
            <div className="unica-allocation-bar-total" dir="auto">
              <bdi>{numbers.format(used)}</bdi>
              <span>
                {messages?.limit?.(limit, unit) ?? (
                  <>
                    of {limit} {unit}
                  </>
                )}
              </span>
            </div>
          </div>
          <div className="unica-allocation-bar-balance">
            {remaining < 0 ? (
              <Badge status="warning">
                <bdi>{messages?.overLimit?.(balance) ?? balance + ' over limit'}</bdi>
              </Badge>
            ) : (
              <bdi>{messages?.available?.(balance) ?? balance + ' available'}</bdi>
            )}
            {excluded > 0 && (
              <bdi className="unica-allocation-bar-warning">{excludedText(excluded)}</bdi>
            )}
          </div>
        </div>
      )}
      <div
        className="unica-allocation-bar-scale"
        aria-hidden="true"
        data-unica-allocation-bar-live={dataFlag(enabled)}
        data-unica-allocation-bar-emphasis={dataFlag(inspected !== null || selected.size > 0)}
        onPointerLeave={() => setHover(null)}
      >
        {items.map(
          (item) =>
            item.value > 0 && (
              <span
                key={item.id}
                className="unica-allocation-bar-part"
                data-unica-allocation-bar-active={dataFlag(
                  inspected === item.id || selected.has(item.id),
                )}
                style={{
                  inlineSize: (item.value / scale) * 100 + '%',
                  color: seriesColor(item.series),
                }}
                onPointerEnter={preview(item.id)}
                onPointerLeave={() => setHover(null)}
                onClick={
                  enabled
                    ? () => {
                        const button = buttons.get(item.id);
                        if (button && !button.matches(':disabled')) {
                          button.focus({ preventScroll: true });
                          setFocus(null);
                          toggle(item.id);
                        }
                      }
                    : undefined
                }
              />
            ),
        )}
        {remaining < 0 && (
          <span
            className="unica-allocation-bar-excess"
            style={{ inlineSize: (-remaining / scale) * 100 + '%' }}
          />
        )}
      </div>
      <div
        className="unica-allocation-bar-key"
        role={enabled ? 'group' : 'list'}
        aria-label={label}
      >
        {items.map((item, index) => {
          const pressed = selected.has(item.id);
          const skipped = item.excluded ?? 0;
          const detail = item.detail ?? (skipped > 0 ? excludedText(skipped) : null);
          const shared = {
            className: 'unica-allocation-bar-choice',
            'data-unica-allocation-bar-selected': dataFlag(pressed),
            'data-unica-allocation-bar-linked': dataFlag(inspected === item.id),
            onPointerEnter: preview(item.id),
            onPointerLeave: () => setHover(null),
            style: { color: seriesColor(item.series) },
          };
          const content = (
            <>
              <bdi className="unica-allocation-bar-value">
                {formatValue ? formatValue(item.value, item) : numbers.format(item.value)}
              </bdi>
              <span className="unica-allocation-bar-name">
                <span className="unica-allocation-bar-swatch" />
                <span className="unica-allocation-bar-label">{item.label}</span>
              </span>
              {detail && (
                <span
                  className="unica-allocation-bar-detail"
                  data-unica-allocation-bar-excluded={dataFlag(skipped > 0)}
                >
                  <bdi>{detail}</bdi>
                </span>
              )}
            </>
          );
          return enabled ? (
            <button
              {...shared}
              key={item.id}
              ref={buttons.register(item.id, index)}
              type="button"
              aria-pressed={pressed}
              data-unica-allocation-bar-focus={dataFlag(focus === item.id)}
              onPointerDown={() => setFocus(null)}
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
                if (event.key === 'Escape' && selected.size > 0) {
                  event.preventDefault();
                  event.stopPropagation();
                  setHover(null);
                  change([]);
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
