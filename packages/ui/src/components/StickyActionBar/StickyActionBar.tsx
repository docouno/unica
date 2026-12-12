import { useContext, useEffect, useMemo, useRef } from 'react';
import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useUnicaMessages } from '../../core/messages.js';
import { StickyCanvasContext } from './canvas.js';
import { observeActionBar } from './layout.js';
import type { StickyActionBarProps } from './types.js';
import './sticky-action-bar.css';

/** Keeps a form summary and its actions in reach within the scrolling workspace. */
export function StickyActionBar({
  actions,
  children,
  className,
  state = 'clean',
  ref,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  ...props
}: StickyActionBarProps): ReactElement {
  const barRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMemo(() => mergeRefs(barRef, ref), [ref]);
  const context = useContext(StickyCanvasContext);
  const canvasRef = context?.ref;
  const contained = context?.contained;
  const messages = useUnicaMessages('stickyActionBar');

  useEffect(() => {
    const bar = barRef.current;
    if (bar) {
      return observeActionBar(bar, canvasRef?.current ?? null, contained === true);
    }
  }, [canvasRef, contained]);

  return (
    <div
      {...props}
      role="region"
      aria-label={label?.trim() || messages?.label?.trim() || 'Unsaved changes'}
      aria-labelledby={labelledBy?.trim() || undefined}
      className={cx('unica-sticky-action-bar', className)}
      data-unica-sticky-action-bar-state={state}
      ref={mergedRef}
    >
      <div className="unica-sticky-action-bar-summary">{children}</div>
      {actions !== null && actions !== undefined && typeof actions !== 'boolean' && (
        <div className="unica-sticky-action-bar-actions">{actions}</div>
      )}
    </div>
  );
}
