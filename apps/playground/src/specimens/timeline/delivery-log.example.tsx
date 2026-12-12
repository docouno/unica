import { Button, Link, Text } from '@docouno/unica';
import { useState } from 'react';
import { Timeline, TimelineItem } from '../../prototypes/timeline/timeline.proto.js';

export function DeliveryLog({ subject = {} } = {}) {
  const [queued, setQueued] = useState(false);

  return (
    <Timeline {...subject} aria-label="Delivery log" style={{ inlineSize: 'min(100%, 34rem)' }}>
      {queued && (
        <TimelineItem title="Retry queued" status="info" time="Just now">
          <Text size="body-s" color="secondary">
            <bdi>The same report will be sent again.</bdi>
          </Text>
        </TimelineItem>
      )}
      <TimelineItem
        title="Delivery failed"
        status="danger"
        time={<time dateTime="2026-03-19T09:18:00Z">09:18</time>}
      >
        <Text size="body-s" color="secondary">
          <bdi>The receiving service timed out before confirming the report.</bdi>
        </Text>
        <Button size="s" variant="secondary" tone="neutral" onClick={() => setQueued(!queued)}>
          {queued ? 'Cancel retry' : 'Retry delivery'}
        </Button>
        <Link
          href="data:text/plain;charset=utf-8,Transfer%20timed%20out%20before%20confirmation."
          download="delivery-report.txt"
        >
          Download report
        </Link>
      </TimelineItem>
      <TimelineItem
        title="Report prepared"
        status="success"
        time={<time dateTime="2026-03-19T09:16:00Z">09:16</time>}
      />
    </Timeline>
  );
}
