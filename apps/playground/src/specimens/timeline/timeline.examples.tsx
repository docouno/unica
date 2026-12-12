import { Empty, EmptyDescription, EmptyTitle, Text } from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';
import { Timeline, TimelineItem } from '../../prototypes/timeline/timeline.proto.js';

const timeOfVerification = '2026-03-19T09:32:00Z';

export function TimelinePlayground({
  ctx,
  count,
  showTime,
  showDetails,
}: PreviewProps & {
  readonly count: 'single' | 'sequence';
  readonly showTime: boolean;
  readonly showDetails: boolean;
}) {
  return (
    <Timeline
      {...ctx.subject}
      aria-label="Archive history"
      style={{ inlineSize: 'min(100%, 34rem)' }}
    >
      <TimelineItem
        title="Archive verified"
        status="success"
        time={showTime ? <time dateTime={timeOfVerification}>09:32</time> : null}
      >
        {showDetails ? (
          <Text size="body-s" color="secondary">
            <bdi>All 48 documents passed verification and the archive can be downloaded.</bdi>
          </Text>
        ) : null}
      </TimelineItem>
      {count === 'sequence' && (
        <>
          <TimelineItem
            title="Archive generated"
            time={showTime ? <time dateTime="2026-03-19T09:28:00Z">09:28</time> : null}
          />
          <TimelineItem title="Export requested" time={showTime ? 'Earlier today' : null} />
        </>
      )}
    </Timeline>
  );
}

const sameTimeEvents = [
  { id: 'B', title: 'Archive unavailable', time: '09:12', status: 'danger' },
  { id: 'A', title: 'Archive verified', time: '09:12', status: 'success' },
  { id: 'C', title: 'Manifest requested', time: undefined, status: 'neutral' },
] as const;

export function EventOrder({ ctx }: PreviewProps) {
  const order = ctx.story?.controls.reverse ? [1, 0, 2] : [0, 1, 2];

  return (
    <Timeline
      {...ctx.subject}
      aria-label="Archive events"
      style={{ inlineSize: 'min(100%, 34rem)' }}
    >
      {order.map((index) => {
        const event = sameTimeEvents[index]!;
        return (
          <TimelineItem
            key={event.id}
            title={event.title}
            status={event.status}
            time={event.time && <time dateTime="09:12">{event.time}</time>}
          />
        );
      })}
    </Timeline>
  );
}

export function EmptyHistory({ ctx }: PreviewProps) {
  return (
    <div {...ctx.subject} style={{ inlineSize: 'min(100%, 30rem)' }}>
      <Timeline aria-label="Archive history" />
      <Empty size="s" align="start">
        <EmptyTitle>No archive events</EmptyTitle>
        <EmptyDescription>
          <bdi>Activity will appear when an export runs.</bdi>
        </EmptyDescription>
      </Empty>
    </div>
  );
}
