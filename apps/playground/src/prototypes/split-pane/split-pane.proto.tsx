import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import type { PanelResizeDetail } from '@docouno/unica';
import './split-pane.css';

interface SplitPaneProps extends ComponentPropsWithoutRef<'div'> {
  axis?: 'horizontal' | 'vertical';
  first: ReactNode;
  second: ReactNode;
  firstLabel: string;
  secondLabel: string;
  defaultSize: number;
  firstMin: number;
  firstMax?: number;
  secondMin: number;
  size?: number;
  onResize?: (size: number, detail: PanelResizeDetail) => number | null;
  onResizeEnd?: (size: number, detail: PanelResizeDetail) => void;
}

interface AcceptedSize {
  size: number;
  detail: PanelResizeDetail;
}

interface Drag {
  id: number;
  origin: number;
  start: number;
  multiplier: number;
  accepted?: AcceptedSize;
}

export function SplitPanePreview({
  axis = 'horizontal',
  first,
  second,
  firstLabel,
  secondLabel,
  defaultSize,
  firstMin,
  firstMax = Infinity,
  secondMin,
  size,
  onResize,
  onResizeEnd,
  style,
  ...root
}: SplitPaneProps) {
  const horizontal = axis === 'horizontal';
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState<number | null>(null);
  const [localSize, setLocalSize] = useState(defaultSize);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<Drag | null>(null);

  useLayoutEffect(() => {
    const frame = host.current;
    const seam = handle.current;
    if (!frame || !seam) {
      return;
    }
    function measure() {
      if (!frame || !seam) {
        return;
      }
      setAvailable(
        Math.max(
          0,
          horizontal
            ? frame.clientWidth - seam.offsetWidth
            : frame.clientHeight - seam.offsetHeight,
        ),
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(seam);
    return () => observer.disconnect();
  }, [horizontal]);

  const space = available ?? defaultSize + secondMin;
  const combined = firstMin + secondMin;
  const min = space < combined ? Math.round((space * firstMin) / combined) : firstMin;
  const max = space < combined ? min : Math.max(min, Math.min(firstMax, space - secondMin));
  const rendered = Math.max(min, Math.min(max, size ?? localSize));

  function end() {
    const session = drag.current;
    if (!session) {
      return;
    }
    drag.current = null;
    setDragging(false);
    if (handle.current?.hasPointerCapture(session.id)) {
      handle.current.releasePointerCapture(session.id);
    }
    if (session.accepted) {
      onResizeEnd?.(session.accepted.size, session.accepted.detail);
    }
  }

  useLayoutEffect(() => {
    if (min === max) {
      end();
    }
  });

  function propose(raw: number, source: PanelResizeDetail['source']): AcceptedSize | undefined {
    if (min === max) {
      return;
    }
    const next = Math.max(min, Math.min(max, Math.round(raw)));
    if (next === rendered && source !== 'reset') {
      return;
    }
    const detail = { source, min, max };
    const accepted = onResize ? onResize(next, detail) : next;
    if (accepted === null) {
      return;
    }
    const applied = Math.max(min, Math.min(max, Math.round(accepted)));
    if (size === undefined) {
      setLocalSize(applied);
    }
    if (applied !== rendered || source === 'reset') {
      return { size: applied, detail };
    }
  }

  function keyboardResize(event: KeyboardEvent<HTMLDivElement>) {
    const rtl = horizontal && getComputedStyle(event.currentTarget).direction === 'rtl';
    const step = event.shiftKey ? 48 : 16;
    const forward = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const back = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    let next: number;
    switch (event.key) {
      case forward:
        next = rendered + step;
        break;
      case back:
        next = rendered - step;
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
    if (drag.current) {
      return;
    }
    const accepted = propose(next, event.key === 'Enter' ? 'reset' : 'keyboard');
    if (accepted) {
      onResizeEnd?.(accepted.size, accepted.detail);
    }
  }

  function startPointer(event: PointerEvent<HTMLDivElement>) {
    const frame = host.current;
    if (!frame || min === max || event.button !== 0 || drag.current) {
      return;
    }
    const rect = frame.getBoundingClientRect();
    const scale = horizontal ? rect.width / frame.offsetWidth : rect.height / frame.offsetHeight;
    if (!scale) {
      return;
    }
    const rtl = horizontal && getComputedStyle(frame).direction === 'rtl';
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      start: rendered,
      origin: horizontal ? event.clientX : event.clientY,
      multiplier: (rtl ? -1 : 1) / scale,
    };
    setDragging(true);
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const session = drag.current;
    if (!session || session.id !== event.pointerId) {
      return;
    }
    const coordinate = horizontal ? event.clientX : event.clientY;
    const accepted = propose(
      session.start + (coordinate - session.origin) * session.multiplier,
      'pointer',
    );
    if (accepted) {
      session.accepted = accepted;
    }
  }

  function endPointer(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId === drag.current?.id) {
      end();
    }
  }

  return (
    <div
      {...root}
      ref={host}
      className="split-pane-preview"
      data-axis={axis}
      style={{
        ...style,
        gridTemplateColumns: horizontal ? `${rendered}px auto minmax(0, 1fr)` : undefined,
        gridTemplateRows: horizontal ? undefined : `${rendered}px auto minmax(0, 1fr)`,
      }}
    >
      <div
        id={id}
        role="region"
        aria-label={firstLabel}
        tabIndex={0}
        className="split-pane-preview-region unica-scrollbar"
      >
        {first}
      </div>
      <div
        ref={handle}
        role="separator"
        tabIndex={0}
        aria-label={`Resize ${firstLabel}`}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-controls={id}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={rendered}
        aria-disabled={min === max || undefined}
        className="split-pane-preview-handle"
        data-dragging={dragging || undefined}
        onKeyDown={keyboardResize}
        onPointerDown={startPointer}
        onPointerMove={movePointer}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
        onDoubleClick={() => {
          const accepted = propose(defaultSize, 'reset');
          if (accepted) {
            onResizeEnd?.(accepted.size, accepted.detail);
          }
        }}
      />
      <div
        role="region"
        aria-label={secondLabel}
        tabIndex={0}
        className="split-pane-preview-region unica-scrollbar"
      >
        {second}
      </div>
    </div>
  );
}
