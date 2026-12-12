import type { ComponentPropsWithRef, ReactNode } from 'react';

export interface AuthCardShellProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'title' | 'dangerouslySetInnerHTML'
> {
  readonly title: ReactNode;
  readonly brand?: ReactNode | undefined;
  readonly description?: ReactNode | undefined;
  readonly footer?: ReactNode | undefined;
}
