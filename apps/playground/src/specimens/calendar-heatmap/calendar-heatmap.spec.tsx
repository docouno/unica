import { useMemo, useState } from 'react';
import { Stack, Text } from '@docouno/unica';
import { CalendarHeatmap } from '@docouno/unica/viz';
import { activityDays, dayLabel } from './activity-days.js';
import { defineComponent } from '../../workbench/types.js';
import { eventProp } from '../control-props.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';

const deployments = activityDays(90).map(({ date, count }) => ({
  date,
  count,
  description: dayLabel(date) + ' — ' + count + (count === 1 ? ' deployment' : ' deployments'),
}));

function Example({
  length,
  pattern,
  onSelect,
  ...subject
}: {
  length: number;
  pattern: string;
  onSelect?: (date: string | null) => void;
}) {
  const [selected, select] = useState<string | null>(null);
  const days = useMemo(() => activityDays(length, pattern), [length, pattern]);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const current = days.find((day) => day.date === selected);
  return (
    <div style={{ inlineSize: '100%', maxInlineSize: 920, marginInline: 'auto' }}>
      <Stack gap={12}>
        <Text weight="medium" size="body-s" dir="auto">
          {current
            ? dayLabel(current.date) +
              ' — ' +
              current.count +
              (current.count === 1 ? ' change' : ' changes')
            : total.toLocaleString('en-US') + ' changes in ' + length + ' days'}
        </Text>
        <CalendarHeatmap
          {...subject}
          label="Changes per day"
          days={days}
          value={selected}
          onValueChange={(next) => {
            select(next);
            onSelect?.(next);
          }}
        />
      </Stack>
    </div>
  );
}
function sampleDays(length: number, pattern: string) {
  const counts = activityDays(length, pattern).map((day) => day.count);
  return `const dates = new Intl.DateTimeFormat("en-US", {dateStyle:"long",timeZone:"UTC"});
const dayLabel = date => dates.format(new Date(date));
const counts = ${JSON.stringify(counts)};
const series = counts.map((count,i) => ({
  date: new Date(Date.UTC(2026,11,15-counts.length+i)).toISOString().slice(0,10), count
}));`;
}
function snippet(length: number, pattern: string) {
  return `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { useState } from 'react';
import { Stack, Text } from '@docouno/unica';
import { CalendarHeatmap } from '@docouno/unica/viz';
${sampleDays(length, pattern)}
export function Calendar() {
  const [selected, select] = useState(null);
  const days = series;
  const current = days.find(day => day.date === selected);
  const total = days.reduce((sum,day)=>sum+day.count,0);
  return <Stack gap={12}>
    <Text weight="medium" size="body-s" dir="auto">{current ? dayLabel(current.date) + " — " + current.count + (current.count===1 ? " change" : " changes") : total.toLocaleString("en-US") + " changes in " + days.length + " days"}</Text>
    <CalendarHeatmap label="Changes per day" days={days} value={selected} onValueChange={select}/>
  </Stack>;
}`;
}
export default defineComponent({
  id: 'calendar-heatmap',
  title: 'CalendarHeatmap',
  category: 'Data',
  status: 'UI',
  summary: 'Activity over consecutive weeks with date details and single-day selection.',
  props: {
    onValueChange: eventProp(
      'Receives an ISO date or null when the selection clears.',
      '(date) => console.log(date)',
      '(date: string | null) => void',
    ),
    period: {
      kind: 'enum',
      group: 'Content',
      demo: true,
      default: '365',
      description: 'The number of calendar days in the preview.',
      choices: [{ value: '90' }, { value: '180' }, { value: '365' }],
    },
    pattern: {
      kind: 'enum',
      group: 'Content',
      demo: true,
      default: 'regular',
      description: 'Change the distribution without shifting the intensity scale.',
      choices: [{ value: 'regular' }, { value: 'spike' }, { value: 'empty' }],
    },
  },
  render: withOverlaySurface(
    ({ values, ctx }) => (
      <Example
        {...ctx.subject}
        key={values.period}
        length={Number(values.period)}
        pattern={values.pattern}
        onSelect={ctx.action('onValueChange')}
      />
    ),
    'border-box',
  ),
  code: ({ period, pattern }) => snippet(Number(period), pattern),
  states: [{ id: 'levels', rows: 'pattern', title: 'Consistent thresholds' }],
  cases: [
    {
      id: 'narrow',
      title: 'One year in a narrow pane',
      width: 320,
      kind: 'behavior',
      mode: 'live',
      caption: 'Weeks wrap to keep the full year in view. Select a day to inspect its total.',
      render: withOverlaySurface(() => <Example length={365} pattern="regular" />, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'quarter',
      title: 'Quarterly deployments',
      mode: 'live',
      caption: 'A different unit and scale. The top band begins at four deployments.',
      code: `import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { useState } from 'react';
import { Text } from '@docouno/unica';
import { CalendarHeatmap } from '@docouno/unica/viz';
${sampleDays(90, 'regular')}
const days = series.map(({date, count}) => ({
  date, count,
  description: dayLabel(date) + ' — ' + count + (count === 1 ? ' deployment' : ' deployments')
}));
export function Deployments() {
  const [selected, select] = useState(null);
  const current = days.find(day => day.date === selected);
  return <CalendarHeatmap label="Deployments per day" days={days}
    value={selected} onValueChange={select} thresholds={[2, 3, 4]}
    summary={<Text size="caption-l" dir="auto">{current?.description ?? 'Deployments'}</Text>} />;
}`,
      render: withOverlaySurface(function Deployments() {
        const [selected, select] = useState<string | null>(null);
        const days = deployments;
        const current = days.find((day) => day.date === selected);
        return (
          <CalendarHeatmap
            label="Deployments per day"
            days={days}
            value={selected}
            onValueChange={select}
            thresholds={[2, 3, 4]}
            summary={
              <Text size="caption-l" dir="auto">
                {current?.description ?? 'Deployments'}
              </Text>
            }
          />
        );
      }, 'border-box'),
    },
    {
      id: 'peak',
      title: 'Import spike',
      mode: 'live',
      caption: 'A 300-change day shares the top band. Other days retain their original intensity.',
      code: snippet(180, 'spike'),
      render: withOverlaySurface(() => <Example length={180} pattern="spike" />, 'border-box'),
    },
  ],
});
