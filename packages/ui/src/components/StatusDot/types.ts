import type { ComponentPropsWithRef } from 'react';
import type { MARK_STATUS } from '../../consts.js';
export type StatusDotStatus = (typeof MARK_STATUS)[keyof typeof MARK_STATUS];
export interface StatusDotProps extends Omit<
  ComponentPropsWithRef<'span'>,
  | 'aria-hidden'
  | 'aria-label'
  | 'aria-labelledby'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'role'
  | 'tabIndex'
> {
  readonly status?: StatusDotStatus | undefined;
  readonly active?: boolean | undefined;
  readonly label?: string | undefined;
}
