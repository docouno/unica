import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import type { DragHandleProps } from './types.js';
import './drag.css';

/** A separate grip for reordering a record without changing its primary action. */
export function DragHandle({ className, ...props }: DragHandleProps): ReactElement {
  return (
    <button {...props} type="button" className={cx('unica-drag-handle', className)}>
      <span aria-hidden="true" className="unica-drag-grip" />
    </button>
  );
}
