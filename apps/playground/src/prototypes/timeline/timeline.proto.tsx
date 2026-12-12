import { Text } from '@docouno/unica';
import type { BadgeStatus } from '@docouno/unica';
import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react';
import { StatusDot } from '../status-dot/status-dot.proto.js';
import './timeline.css';

type TimelineProps = Omit<ComponentPropsWithoutRef<'ol'>, 'role' | 'start' | 'reversed'>;

interface TimelineItemProps extends Omit<ComponentPropsWithoutRef<'li'>, 'title' | 'value'> {
  readonly title: ReactNode;
  readonly time?: ReactNode;
  readonly status?: BadgeStatus | undefined;
  readonly markerLabel?: string | undefined;
}

export function Timeline({ className, children, ...props }: TimelineProps): ReactElement {
  return (
    <ol
      {...props}
      className={['timeline-preview', className].filter(Boolean).join(' ')}
      role="list"
    >
      {children}
    </ol>
  );
}

export function TimelineAction({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<'button'>, 'type'>): ReactElement {
  return (
    <button
      {...props}
      type="button"
      className={['timeline-preview-action', className].filter(Boolean).join(' ')}
    />
  );
}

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
    <li {...props} className={['timeline-preview-item', className].filter(Boolean).join(' ')}>
      <span className="timeline-preview-marker">
        <StatusDot
          {...(status ? { status } : {})}
          {...(markerLabel ? { label: markerLabel } : {})}
        />
      </span>
      <div className="timeline-preview-content">
        <div className="timeline-preview-heading">
          <Text as="div" size="body-s" weight="semibold" className="timeline-preview-title">
            {title}
          </Text>
          {time !== null && time !== undefined && (
            <span className="timeline-preview-time">{time}</span>
          )}
        </div>
        {children !== null && children !== undefined && (
          <div className="timeline-preview-details">{children}</div>
        )}
      </div>
    </li>
  );
}
