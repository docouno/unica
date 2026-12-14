import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingTag } from '../Title/index.js';

export interface PageHeaderProps extends Omit<
  ComponentPropsWithRef<'header'>,
  'title' | 'children' | 'dangerouslySetInnerHTML'
> {
  readonly title: ReactNode;
  readonly level?: HeadingTag | undefined;
  readonly eyebrow?: ReactNode | undefined;
  readonly mark?: ReactNode | undefined;
  readonly status?: ReactNode | undefined;
  readonly description?: ReactNode | undefined;
  readonly meta?: ReactNode | undefined;
  readonly actions?: ReactNode | undefined;
}
