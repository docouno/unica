import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { StatusDot } from '../StatusDot/index.js';
import { Text } from '../Text/index.js';
import type { TimelineProps, TimelineItemProps, TimelineActionProps } from './types.js';
import './timeline.css';
/** An ordered event history in the supplied reading order. */
export function Timeline({ className, children, ...props }: TimelineProps): ReactElement {
  return (
    <ol {...props} className={cx('unica-timeline', className)} role="list">
      {children}
    </ol>
  );
}

/** A native button for inspecting an event without selecting its neighbours. */
export function TimelineAction({ className, ...props }: TimelineActionProps): ReactElement {
  return <button {...props} type="button" className={cx('unica-timeline-action', className)} />;
}

/** An event with optional time, status and detail content. */
export function TimelineItem({
  title,
  time,
  status,
  markerLabel,
  className,
  children,
  ...props
}: TimelineItemProps): ReactElement {
  return (
    <li {...props} className={cx('unica-timeline-item', className)}>
      <span className="unica-timeline-marker">
        <StatusDot status={status} label={markerLabel} />
      </span>
      <div className="unica-timeline-content">
        <div className="unica-timeline-heading">
          <Text as="div" size="body-s" weight="semibold" className="unica-timeline-title">
            {title}
          </Text>
          {time !== null && time !== undefined && (
            <span className="unica-timeline-time">{time}</span>
          )}
        </div>
        {children !== null && children !== undefined && (
          <div className="unica-timeline-details">{children}</div>
        )}
      </div>
    </li>
  );
}
