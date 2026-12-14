import type { ComponentPropsWithRef } from 'react';
export interface HighlightTextProps extends Omit<
  ComponentPropsWithRef<'span'>,
  'children' | 'dangerouslySetInnerHTML' | 'tabIndex'
> {
  readonly text: string;
  readonly query: string | readonly string[];
}
