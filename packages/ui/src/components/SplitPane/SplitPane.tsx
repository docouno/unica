import { useId, useMemo, useRef, useState } from 'react';
import type {
  ComponentPropsWithRef,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
} from 'react';
import type { PanelResizeDetail } from '../../core/adaptivePanelSize.js';
import { cx, dataFlag } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import './split-pane.css';

export type SplitPaneAxis = 'horizontal' | 'vertical';
type SizeRequest = (size: number, detail: PanelResizeDetail) => number | null;
export interface SplitPaneProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'children' | 'onResize' | 'defaultValue'
> {
  readonly axis?: SplitPaneAxis | undefined;
  readonly first: ReactNode;
  readonly second: ReactNode;
  readonly firstLabel: string;
  readonly secondLabel: string;
  readonly separatorLabel?: string | undefined;
  readonly defaultSize: number;
  readonly firstMin: number;
  readonly firstMax?: number | undefined;
  readonly secondMin: number;
  readonly size?: number | undefined;
  /** Return the size accepted by the owner or null to decline the request. */
  readonly onResize?: SizeRequest | undefined;
  readonly onResizeEnd?: ((size: number, detail: PanelResizeDetail) => void) | undefined;
}

interface Accepted {
  readonly size: number;
  readonly detail: PanelResizeDetail;
  readonly finish: SplitPaneProps['onResizeEnd'];
}
interface Gesture {
  readonly axis: SplitPaneAxis;
  lastProposed: number;
  readonly min: number;
  readonly max: number;
  readonly pointer: number;
  readonly start: number;
  readonly origin: number;
  readonly scale: number;
  accepted?: Accepted;
}

function pixels(size: number): number {
  return Number.isFinite(size) ? Math.max(0, Math.round(size)) : 0;
}

function bounds(space: number, firstMin: number, secondMin: number, firstMax: number) {
  const total = firstMin + secondMin;
  if (space < total) {
    const only = Math.round((space * firstMin) / total);
    return { min: only, max: only };
  }
  return { min: firstMin, max: Math.max(firstMin, Math.min(firstMax, space - secondMin)) };
}

/** Two independently scrollable regions separated by a single focusable boundary. */
export function SplitPane({
  axis = 'horizontal',
  first,
  second,
  firstLabel,
  secondLabel,
  separatorLabel,
  firstMin,
  secondMin,
  firstMax,
  defaultSize,
  size,
  onResize,
  onResizeEnd,
  style,
  className,
  ref,
  ...root
}: SplitPaneProps): ReactElement {
  const horizontal = axis === 'horizontal';
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const merged = useMemo(() => mergeRefs(host, ref), [ref]);
  const [available, setAvailable] = useState<number | null>(null);
  const [preferred, setPreferred] = useState(() => pixels(defaultSize));
  const drag = useRef<Gesture | null>(null);
  const [dragging, setDragging] = useState(false);
  const space = available ?? pixels(size ?? preferred) + pixels(secondMin);
  const { min, max } = bounds(
    space,
    pixels(firstMin),
    pixels(secondMin),
    firstMax === undefined || firstMax === Infinity ? Infinity : pixels(firstMax),
  );
  const clamp = (n: number) => Math.max(min, Math.min(max, pixels(n)));
  const displayed = clamp(size ?? preferred);
  const locked = min === max || (size !== undefined && !onResize);

  useIsoLayoutEffect(() => {
    const box = host.current;
    const seam = handle.current;
    if (!box || !seam) {
      return;
    }
    const measure = () => {
      const css = getComputedStyle(box);
      const padding = horizontal
        ? parseFloat(css.paddingLeft) + parseFloat(css.paddingRight)
        : parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
      const remaining = horizontal
        ? box.clientWidth - seam.offsetWidth
        : box.clientHeight - seam.offsetHeight;
      setAvailable(pixels(remaining - (padding || 0)));
    };
    const Observer = box.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) {
      return;
    }
    measure();
    const observer = new Observer(measure);
    observer.observe(box);
    observer.observe(seam);
    return () => observer.disconnect();
  }, [horizontal]);

  function complete(accepted?: Accepted) {
    if (accepted) {
      accepted.finish?.(accepted.size, accepted.detail);
    }
  }
  function end(pointer?: number) {
    const active = drag.current;
    if (!active || (pointer !== undefined && pointer !== active.pointer)) {
      return;
    }
    drag.current = null;
    setDragging(false);
    const seam = handle.current;
    if (seam?.hasPointerCapture?.(active.pointer)) {
      seam.releasePointerCapture(active.pointer);
    }
    complete(active.accepted);
  }
  useIsoLayoutEffect(() => {
    const active = drag.current;
    if (active && (locked || active.axis !== axis || active.min !== min || active.max !== max)) {
      end();
    }
  });
  useIsoLayoutEffect(
    () => () => {
      drag.current = null;
    },
    [],
  );

  function request(raw: number, source: PanelResizeDetail['source']): Accepted | undefined {
    const next = clamp(raw);
    if (locked || (next === displayed && source === 'keyboard')) {
      return;
    }
    const detail = { source, min, max };
    const result = onResize ? onResize(next, detail) : next;
    if (result === null || !Number.isFinite(result)) {
      return;
    }
    const accepted = clamp(result);
    if (size === undefined) {
      setPreferred(accepted);
    }
    // Even a snap back to the current size ends an accepted gesture.
    return { size: accepted, detail, finish: onResizeEnd };
  }

  function direction(): number {
    return horizontal && handle.current && getComputedStyle(handle.current).direction === 'rtl'
      ? -1
      : 1;
  }
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) {
      return;
    }
    const step = (event.shiftKey ? 48 : 16) * direction();
    let next: number;
    switch (event.key) {
      case horizontal ? 'ArrowRight' : 'ArrowDown':
        next = displayed + step;
        break;
      case horizontal ? 'ArrowLeft' : 'ArrowUp':
        next = displayed - step;
        break;
      case 'Home':
        next = min;
        break;
      case 'End':
        next = max;
        break;
      case 'Enter':
        next = defaultSize;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (!drag.current && !(event.repeat && event.key === 'Enter')) {
      complete(request(next, event.key === 'Enter' ? 'reset' : 'keyboard'));
    }
  }
  function begin(event: PointerEvent<HTMLDivElement>) {
    const frame = host.current;
    if (!frame || drag.current || event.button !== 0 || locked) {
      return;
    }
    const box = frame.getBoundingClientRect();
    const scale = horizontal ? frame.offsetWidth / box.width : frame.offsetHeight / box.height;
    if (!Number.isFinite(scale) || !scale) {
      return;
    }
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = {
      axis,
      lastProposed: displayed,
      min,
      max,
      pointer: event.pointerId,
      origin: horizontal ? event.clientX : event.clientY,
      start: displayed,
      scale: scale * direction(),
    };
    setDragging(true);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) {
      return;
    }
    const delta = (horizontal ? event.clientX : event.clientY) - active.origin;
    const proposed = clamp(active.start + delta * active.scale);
    // Compare pointer proposals before normalization. Crossing a boundary can
    // release a snap even if the previous accepted size matched that boundary.
    if (proposed === active.lastProposed) {
      return;
    }
    active.lastProposed = proposed;
    const accepted = request(proposed, 'pointer');
    if (accepted) {
      active.accepted = accepted;
    }
  }
  const release = (event: PointerEvent<HTMLDivElement>) => end(event.pointerId);
  const tracks = String(displayed) + 'px auto minmax(0, 1fr)';
  return (
    <div
      {...root}
      ref={merged}
      className={cx('unica-split-pane', className)}
      data-unica-split-axis={axis}
      style={{
        ...style,
        gridTemplateColumns: horizontal ? tracks : 'minmax(0,1fr)',
        gridTemplateRows: horizontal ? 'minmax(0,1fr)' : tracks,
      }}
    >
      <div
        id={id}
        role="region"
        aria-label={firstLabel}
        tabIndex={0}
        className="unica-split-pane-region unica-scrollbar"
      >
        {first}
      </div>
      <div
        ref={handle}
        role="separator"
        aria-controls={id}
        aria-label={separatorLabel ?? 'Resize ' + firstLabel}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={displayed}
        aria-disabled={locked || undefined}
        tabIndex={0}
        className="unica-split-pane-handle"
        data-unica-split-dragging={dataFlag(dragging)}
        onKeyDown={onKey}
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onDoubleClick={() => {
          if (!drag.current) {
            complete(request(defaultSize, 'reset'));
          }
        }}
      />
      <div
        role="region"
        aria-label={secondLabel}
        tabIndex={0}
        className="unica-split-pane-region unica-scrollbar"
      >
        {second}
      </div>
    </div>
  );
}
