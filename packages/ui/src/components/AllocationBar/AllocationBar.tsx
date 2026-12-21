import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type PointerEvent,
} from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { decimal, units } from '../../core/decimal.js';
import { useControllableState } from '../../core/useControllableState.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { useVizButtons } from '../../internal/useVizButtons.js';
import { seriesColor, useVizNumbers, vizRootAttributes } from '../../internal/viz.js';
import { Badge } from '../Badge/index.js';
import type { AllocationBarProps, AllocationItem } from './types.js';
import './allocation-bar.css';

const minNormal = 2 ** -1022;

function allocationDecimal(value: number) {
  // Subnormal readings are integer multiples of 2^-1074. Their shortest
  // strings can lose a whole step when summed. Use 2^-1074 = 5^1074 / 10^1074.
  if (value > 0 && value < minNormal) {
    return { coefficient: BigInt(value / Number.MIN_VALUE) * 5n ** 1074n, exponent: -1074 };
  }
  return decimal(value);
}

function distribution(items: readonly AllocationItem[], max: number) {
  const ids = new Set<string>();
  if (!Number.isFinite(max) || max <= 0) {
    throw new RangeError('AllocationBar requires a positive finite max.');
  }
  // Align decimal places before summing and subtracting. A binary remainder
  // at the exact limit must never trigger the warning or the excess hatch.
  const limit = allocationDecimal(max);
  let exponent = limit.exponent;
  const amounts = Array.from(items, (item) => {
    if (!item?.id.trim() || ids.has(item.id)) {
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
    const value = allocationDecimal(item.value);
    const excluded = allocationDecimal(skipped);
    exponent = Math.min(exponent, value.exponent, excluded.exponent);
    return { value, excluded };
  });
  const total = amounts.reduce((sum, item) => sum + units(item.value, exponent), 0n);
  const skipped = amounts.reduce((sum, item) => sum + units(item.excluded, exponent), 0n);
  // Intl accepts exact decimal strings. Round-trip through Number only for
  // geometry and for subnormal readings, which use binary units above.
  const amount = (n: bigint): number | Intl.StringNumericLiteral => {
    const exact = `${n}e${exponent}` as Intl.StringNumericLiteral;
    const value = Number(exact);
    if (!Number.isFinite(value)) {
      throw new RangeError('AllocationBar requires finite totals.');
    }
    return Math.abs(value) < minNormal ? value : exact;
  };
  const used = amount(total);
  const excluded = amount(skipped);
  const difference = max - Number(used);
  const remaining =
    difference !== 0 && Math.abs(difference) < minNormal
      ? difference
      : amount(units(limit, exponent) - total);
  // Computed shares such as 1/6 and 5/6 can leave a fractional rounding
  // residue. Only absorb it if both the limit and one unit lose it.
  if (difference === 0 && 1 + Math.abs(Number(remaining)) === 1) {
    return { used: max, excluded, ids, keys: [...ids], remaining: 0 };
  }
  return { used, excluded, ids, keys: [...ids], remaining };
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
  const { used, excluded, ids, keys, remaining } = useMemo(
    () => distribution(items, max),
    [items, max],
  );
  const numbers = useVizNumbers(locale);
  const [current, change] = useControllableState<readonly string[]>({
    value,
    defaultValue,
    onChange: (next) => onValueChange?.([...next]),
  });
  const [hover, setHover] = useState<string | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelLeave = useCallback(() => clearTimeout(leaveTimer.current), []);
  useEffect(() => cancelLeave, [cancelLeave]);
  const [focus, setFocus] = useState<string | null>(null);
  const clearFocus = useCallback(() => setFocus(null), []);
  const buttons = useVizButtons(keys, clearFocus);
  const enabled = selectionMode !== 'none';
  // React can remove or disable a focused button without delivering blur.
  useIsoLayoutEffect(() => {
    if (focus && !buttons.get(focus)?.matches(':focus')) {
      setFocus((current) => (current === focus ? null : current));
    }
    if (hover && !ids.has(hover)) {
      setHover(null);
    }
  });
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
  const scale = Math.max(Number(used), max);
  const inspected = hover && ids.has(hover) ? hover : focus && ids.has(focus) ? focus : null;
  const toggle = (id: string) => {
    if (selected.has(id)) {
      change([...selected].filter((key) => key !== id));
    } else {
      change(selectionMode === 'single' ? [id] : [...selected, id]);
    }
  };
  const preview = (id: string) => {
    const inspect = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') {
        cancelLeave();
        setHover(id);
      }
    };
    return {
      onPointerEnter: inspect,
      // Keyboard navigation can clear hover without moving the pointer.
      onPointerMove: hover === id ? undefined : inspect,
      onPointerDown: (event: PointerEvent) => {
        clearFocus();
        inspect(event);
      },
    };
  };
  const crossGap = (event: PointerEvent) => {
    // Scrolling can place a gap under a still pointer without a move event.
    if (hover && event.pointerType === 'mouse' && event.target === event.currentTarget) {
      cancelLeave();
      leaveTimer.current = setTimeout(() => setHover(null), 150);
    }
  };
  const excludedText = (n: number | Intl.StringNumericLiteral) =>
    messages?.excluded?.(numbers.format(n)) ?? numbers.format(n) + ' excluded';
  const balance = numbers.format(remaining);
  const limit = numbers.format(max);
  return (
    <div
      {...vizRootAttributes(root)}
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
            {Number(remaining) < 0 ? (
              <Badge status="warning">
                <bdi className="unica-allocation-bar-over">
                  {messages?.overLimit?.(balance) ?? balance + ' over limit'}
                </bdi>
              </Badge>
            ) : (
              <bdi>{messages?.available?.(balance) ?? balance + ' available'}</bdi>
            )}
            {Number(excluded) > 0 && (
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
                {...preview(item.id)}
                onPointerLeave={() => setHover(null)}
                onClick={
                  enabled
                    ? (event) => {
                        const button = buttons.get(item.id);
                        if (!event.defaultPrevented && button && !button.matches(':disabled')) {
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
        {Number(remaining) < 0 && (
          <span
            className="unica-allocation-bar-excess"
            style={{ inlineSize: (-Number(remaining) / scale) * 100 + '%' }}
          />
        )}
      </div>
      <div
        className="unica-allocation-bar-key"
        role={enabled ? 'group' : 'list'}
        aria-label={label}
        onFocusCapture={buttons.onFocusCapture}
        onBlurCapture={buttons.onBlurCapture}
        onPointerOver={crossGap}
        onPointerMove={crossGap}
        onPointerLeave={() => {
          cancelLeave();
          setHover(null);
        }}
      >
        {items.map((item, index) => {
          const pressed = selected.has(item.id);
          const skipped = item.excluded ?? 0;
          const detail = item.detail ?? (skipped > 0 ? excludedText(skipped) : null);
          const shared = {
            className: 'unica-allocation-bar-choice',
            'data-unica-allocation-bar-selected': dataFlag(pressed),
            'data-unica-allocation-bar-linked': dataFlag(inspected === item.id),
            ...preview(item.id),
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
              ref={buttons.refs[index]}
              type="button"
              aria-pressed={pressed}
              data-unica-allocation-bar-focus={dataFlag(focus === item.id)}
              onFocus={(event) => {
                if (event.currentTarget.matches(':focus-visible')) {
                  // A segment can transfer focus to its own button after a Tab.
                  setHover((current) => (current === item.id ? current : null));
                  setFocus(item.id);
                }
              }}
              onBlur={clearFocus}
              onClick={(event) => {
                if (!event.defaultPrevented && !event.currentTarget.matches(':disabled')) {
                  toggle(item.id);
                }
              }}
              onKeyDown={(event) => {
                if (
                  event.defaultPrevented ||
                  event.nativeEvent.isComposing ||
                  event.currentTarget.matches(':disabled')
                ) {
                  return;
                }
                setHover(null);
                setFocus(item.id);
                if (event.key === 'Escape' && selected.size > 0) {
                  event.preventDefault();
                  event.stopPropagation();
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
