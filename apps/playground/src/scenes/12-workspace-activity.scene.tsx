import { useState } from 'react';
import {
  Button,
  Card,
  CardBody,
  SegmentedControl,
  Text,
  Timeline,
  TimelineItem,
  Title,
} from '@docouno/unica';
import { CalendarHeatmap } from '../prototypes/calendar-heatmap/calendar-heatmap.proto.js';
import { activityDays, dayLabel } from '../prototypes/calendar-heatmap/activity-days.js';
import { defineScene } from '../workbench/types.js';
import './workspace-activity.css';

const periods = [
  { value: '90', label: '90 days' },
  { value: '180', label: '180 days' },
  { value: '365', label: 'Year' },
];
const topics = [
  'Release checklist',
  'Architecture overview',
  'Quick start',
  'Research notebook',
  'Editorial guidelines',
  'Release notes',
  'Project roadmap',
  'Team handbook',
  'Product brief',
  'Planning board',
];

function WorkspaceActivity() {
  const [length, setLength] = useState('365');
  const [selected, select] = useState<string | null>(null);
  const days = activityDays(Number(length));
  const updates = days.reduce((sum, d) => sum + d.count, 0);
  const feed = days
    .filter((d) => d.count > 0 && (!selected || selected === d.date))
    .reverse()
    .slice(0, 4)
    .flatMap((day) => {
      const index = Math.floor(Date.parse(day.date) / 86400000);
      const entry = (offset: number, count: number, time: string) => ({
        date: day.date,
        title: topics[(index + offset) % topics.length],
        count,
        time,
      });
      return selected && day.count > 1
        ? [entry(0, day.count - 1, '16:20'), entry(1, 1, '09:15')]
        : [entry(0, day.count, selected ? '16:20' : dayLabel(day.date))];
    });
  return (
    <div className="activity-example">
      <div className="activity-intro">
        <Title as="h1" size="heading-l">
          Workspace activity
        </Title>
        <SegmentedControl
          aria-label="Period"
          size="s"
          items={periods}
          value={length}
          onValueChange={(next) => {
            setLength(next);
            select(null);
          }}
        />
      </div>
      <Card variant="outline">
        <CardBody>
          <div className="activity-numbers">
            <Title as="h2" size="heading-m" dir="auto">
              {updates.toLocaleString('en-US')} changes
            </Title>
            <Text size="body-s" color="muted" dir="auto">
              {days.filter((d) => d.count).length} active days
            </Text>
          </div>
          <CalendarHeatmap
            key={length}
            label="Changes per day"
            days={days}
            value={selected}
            onValueChange={select}
          />
        </CardBody>
      </Card>
      <div className="activity-filter">
        <Title as="h2" size="body-m" aria-live="polite">
          {selected ? dayLabel(selected) : 'Recent changes'}
        </Title>
        {selected && (
          <Button size="s" variant="ghost" onClick={() => select(null)}>
            Clear date
          </Button>
        )}
      </div>
      {!feed.length && (
        <Text color="muted" size="body-s">
          No changes on this day.
        </Text>
      )}
      <Timeline>
        {feed.map((day) => {
          return (
            <TimelineItem
              key={day.date + day.time}
              title={day.title}
              time={day.time}
              status="accent"
            >
              <Text size="body-s" color="muted" dir="auto">
                {day.count === 1 ? '1 revision' : day.count + ' revisions'}
              </Text>
            </TimelineItem>
          );
        })}
      </Timeline>
    </div>
  );
}

export default defineScene({
  id: '12-workspace-activity',
  title: 'Workspace activity',
  group: 'Knowledge workspace',
  defaultViewport: 1280,
  uses: ['calendar-heatmap', 'button', 'card', 'segmented-control', 'title', 'text', 'timeline'],
  summary: 'Inspect activity, select a date to filter the timeline, then select it again to clear.',
  render: WorkspaceActivity,
});
