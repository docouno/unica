import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';
import type { CopyButtonProps } from '../CopyButton/index.js';
export interface CodeBlockProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'children' | 'dangerouslySetInnerHTML'
> {
  readonly source: string;
  readonly language?: string | undefined;
  readonly scrollLabel?: string | undefined;
  readonly maxBlockSize?: CSSProperties['maxBlockSize'] | undefined;
  readonly copy?: boolean | undefined;
  readonly copyLabel?: string | undefined;
  readonly copyMessages?: CopyButtonProps['messages'] | undefined;
  readonly lineNumbers?: boolean | undefined;
  readonly renderLine?: ((line: string, index: number) => ReactNode) | undefined;
}
