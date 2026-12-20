import type { ComponentPropsWithRef, ReactNode } from 'react';

export interface CalendarHeatmapDay {
  readonly date: string;
  readonly count: number;
  readonly description?: string | undefined;
}

export type CalendarHeatmapProps = Omit<
  ComponentPropsWithRef<'div'>,
  | 'children'
  | 'role'
  | 'tabIndex'
  | 'defaultValue'
  | 'aria-label'
  | 'aria-labelledby'
  | 'dangerouslySetInnerHTML'
> & {
  readonly label: string;
  readonly days: readonly CalendarHeatmapDay[];
  readonly weekdays?: readonly string[] | undefined;
  readonly formatMonth?: ((date: string) => string) | undefined;
  readonly thresholds?: readonly [number, number, number] | undefined;
  readonly summary?: ReactNode;
  readonly emptyMessage?: ReactNode;
  readonly value?: string | null | undefined;
  readonly defaultValue?: string | null | undefined;
  readonly onValueChange?: ((date: string | null) => void) | undefined;
  readonly locale?: string | undefined;
};
