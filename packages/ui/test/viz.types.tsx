import { createRef } from 'react';
import { AllocationBar, CalendarHeatmap, Meter, type AllocationItem } from '../src/viz.js';
import type {
  AllocationBarProps,
  CalendarHeatmapProps,
  MeterProps,
  VizSeries,
} from '../src/viz-server.js';

const series: VizSeries = 3;
const items: readonly AllocationItem[] = [{ id: 'files', label: 'Files', value: 1, series }];
const filter = {
  label: 'Usage',
  items,
  max: 10,
  selectionMode: 'multiple',
  onValueChange: () => {},
  value: ['files'],
} as const satisfies AllocationBarProps;
const calendar = { label: 'Days', days: [], value: null } satisfies CalendarHeatmapProps;
const reading = { label: 'Usage', value: null, max: 10 } satisfies MeterProps;
export const views = (
  <>
    <AllocationBar {...filter} ref={createRef<HTMLDivElement>()} />
    <CalendarHeatmap {...calendar} thresholds={[2, 4, 7]} ref={createRef<HTMLDivElement>()} />
    <Meter {...reading} ref={createRef<HTMLSpanElement>()} />
  </>
);

// @ts-expect-error Passive summaries do not accept a selection.
export const passive = <AllocationBar label="Usage" items={items} max={10} value={['files']} />;
// @ts-expect-error A filter must notify its host.
export const silent = <AllocationBar label="Usage" items={items} max={10} selectionMode="single" />;
// @ts-expect-error Both modes use a collection of stable IDs.
export const scalar = <AllocationBar {...filter} value="files" />;
// @ts-expect-error The palette has six series.
export const unknown = <Meter {...reading} series={7} />;
// @ts-expect-error A meter cannot become a tab stop.
export const focusable = <Meter {...reading} tabIndex={0} />;
// @ts-expect-error A heatmap uses exactly three thresholds.
export const invalid = <CalendarHeatmap {...calendar} thresholds={[2, 3]} />;
// @ts-expect-error The root package does not re-export optional visualizations.
export { Meter as RootMeter } from '../src/index.js';
// @ts-expect-error The react-server entry publishes types only.
export { CalendarHeatmap as ServerGrid } from '../src/viz-server.js';

export const localized = {
  ...filter,
  'data-qa': 'viz',
  messages: { available: undefined },
} satisfies AllocationBarProps;
export const tagged = { ...calendar, 'data-qa': 'viz' } satisfies CalendarHeatmapProps;
export const fallback = <Meter {...reading} messages={{ of: undefined }} />;
const owned = { tabIndex: 0, role: 'button' } as const;
// @ts-expect-error The legend owns its keyboard stops.
export const extraStop = <AllocationBar {...filter} {...owned} />;
// @ts-expect-error The grid owns its keyboard stops.
export const extraGridStop = <CalendarHeatmap {...calendar} {...owned} />;
// @ts-expect-error A meter owns its accessible reading, including unavailable values.
export const renamed = <Meter {...reading} aria-labelledby="heading" aria-valuetext="10 MB" />;
