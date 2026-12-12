import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { STICKY_ACTION_BAR_STATE } from './consts.js';

export type { StickyActionBarMessages } from '../../core/messages.js';

export type StickyActionBarState =
  (typeof STICKY_ACTION_BAR_STATE)[keyof typeof STICKY_ACTION_BAR_STATE];

export interface StickyActionBarProps extends Omit<ComponentPropsWithRef<'div'>, 'role'> {
  readonly children: ReactNode;
  readonly actions?: ReactNode | undefined;
  readonly state?: StickyActionBarState | undefined;
}
