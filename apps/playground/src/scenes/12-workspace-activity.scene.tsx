import { useRef, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import {
  Icon,
  IconButton,
  Button,
  Card,
  CardBody,
  Text,
  Timeline,
  TimelineItem,
  Title,
} from '@docouno/unica';
import { CalendarHeatmap } from '@docouno/unica/viz';
import { activityDays, dayLabel } from '../specimens/calendar-heatmap/activity-days.js';
import { defineScene } from '../workbench/types.js';
import './workspace-activity.css';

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

const days = activityDays(365);
const updates = days.reduce((sum, d) => sum + d.count, 0);
const activeDays = days.filter((day) => day.count > 0);
const events = activeDays
  .slice()
  .reverse()
  .flatMap((day) => {
    const topicIndex = Math.floor(Date.parse(day.date) / 86400000);
    const entry = (offset: number, count: number, time: string) => ({
      date: day.date,
      title: topics[(topicIndex + offset) % topics.length],
      count,
      time,
    });
    return day.count > 1
      ? [entry(0, day.count - 1, '16:20'), entry(1, 1, '09:15')]
      : [entry(0, day.count, '16:20')];
  });

function PreviousDayIcon() {
  return <Icon usage="slot" size="s" icon={CaretLeftIcon} directional />;
}

function NextDayIcon() {
  return <Icon usage="slot" size="s" icon={CaretRightIcon} directional />;
}

function WorkspaceActivity() {
  const [selected, select] = useState<string | null>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const forward = useRef<HTMLButtonElement>(null);
  const index = days.findIndex((day) => day.date === selected);
  const current = days[index];
  const previous = days[index - 1];
  const next = days[index + 1];
  const feed = selected ? events.filter((event) => event.date === selected) : events.slice(0, 4);
  return (
    <div className="activity-example">
      <div className="activity-intro">
        <Title as="h1" size="heading-l">
          Workspace activity
        </Title>
      </div>
      <Card variant="outline">
        <CardBody>
          <div className="activity-numbers">
            <Title as="h2" size="heading-m" dir="auto">
              {updates.toLocaleString('en-US')} changes in the last year
            </Title>
            <Text size="body-s" color="muted" dir="auto">
              {activeDays.length} active days
            </Text>
          </div>
          <CalendarHeatmap
            ref={calendar}
            label="Changes per day"
            days={days}
            value={selected}
            onValueChange={select}
          />
        </CardBody>
      </Card>
      <div className="activity-filter">
        <div aria-live="polite" aria-atomic="true">
          <Title as="h2" size="body-m">
            {current ? dayLabel(current.date) : 'Recent changes'}
          </Title>
          {current && (
            <Text size="body-s" color="secondary" dir="auto">
              {current.count === 1 ? '1 change' : current.count + ' changes'}
            </Text>
          )}
        </div>
        {current && (
          <div className="activity-actions">
            <IconButton
              size="s"
              aria-label="Previous day"
              ref={back}
              icon={PreviousDayIcon}
              disabled={!previous}
              onClick={() => {
                if (previous) {
                  if (index === 1) {
                    forward.current?.focus();
                  }
                  select(previous.date);
                }
              }}
            />
            <IconButton
              size="s"
              aria-label="Next day"
              ref={forward}
              icon={NextDayIcon}
              disabled={!next}
              onClick={() => {
                if (next) {
                  if (index === days.length - 2) {
                    back.current?.focus();
                  }
                  select(next.date);
                }
              }}
            />
            <Button
              size="s"
              variant="ghost"
              onClick={() => {
                calendar.current
                  ?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
                  ?.focus();
                select(null);
              }}
            >
              Clear date
            </Button>
          </div>
        )}
      </div>
      {!feed.length && (
        <Text color="muted" size="body-s" dir="auto">
          No changes on this day.
        </Text>
      )}
      <Timeline>
        {feed.map((event) => {
          return (
            <TimelineItem
              key={event.date + event.time}
              title={event.title}
              time={selected ? event.time : dayLabel(event.date)}
            >
              <Text size="body-s" color="muted" dir="auto">
                {event.count === 1 ? '1 revision' : event.count + ' revisions'}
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
  uses: ['calendar-heatmap', 'button', 'card', 'icon', 'title', 'text', 'timeline'],
  summary: 'Inspect activity, select a date to filter the timeline, then select it again to clear.',
  render: WorkspaceActivity,
});
