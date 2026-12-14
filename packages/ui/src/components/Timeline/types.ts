import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { StatusDotStatus } from '../StatusDot/index.js';
export type TimelineActionProps = Omit<ComponentPropsWithRef<'button'>, 'type'>;
export type TimelineProps = Omit<ComponentPropsWithRef<'ol'>, 'role' | 'start' | 'reversed'>;

export interface TimelineItemProps extends Omit<
  ComponentPropsWithRef<'li'>,
  'title' | 'value' | 'role'
> {
  readonly title: ReactNode;
  readonly time?: ReactNode | undefined;
  readonly status?: StatusDotStatus | undefined;
  readonly markerLabel?: string | undefined;
}
