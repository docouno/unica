import {
  Card,
  CardBody,
  CardHeader,
  Code,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Text,
  Title,
} from '@docouno/unica';
import { useId } from 'react';
import { Timeline, TimelineItem } from '../../prototypes/timeline/timeline.proto.js';

export function RevisionHistory({ subject = {} } = {}) {
  const titleId = useId();

  return (
    <Card style={{ inlineSize: 'min(100%, 34rem)' }}>
      <CardHeader>
        <Title as="h3" id={titleId} size="body-m">
          Revision history
        </Title>
      </CardHeader>
      <CardBody>
        <Timeline {...subject} aria-labelledby={titleId}>
          <TimelineItem
            title="Revision 18 published"
            status="success"
            time={<time dateTime="2026-03-19T15:42:00Z">Mar 19, 15:42</time>}
          >
            <Text size="body-s" color="secondary">
              <bdi>The revised backup schedule is available to the workspace.</bdi>
            </Text>
            <Collapsible size="s">
              <CollapsibleTrigger>Show changed setting</CollapsibleTrigger>
              <CollapsibleContent>
                <Code>
                  <bdi>backup_window = 03:00 UTC</bdi>
                </Code>
              </CollapsibleContent>
            </Collapsible>
          </TimelineItem>
          <TimelineItem title="Revision 17 reviewed" time="Yesterday">
            <Text size="body-s" color="secondary">
              <bdi>Infrastructure approved the schedule.</bdi>
            </Text>
          </TimelineItem>
          <TimelineItem title="Revision 16 drafted" />
        </Timeline>
      </CardBody>
    </Card>
  );
}
