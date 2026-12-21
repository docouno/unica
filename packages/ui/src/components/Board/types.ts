import type { ComponentPropsWithRef, MouseEventHandler, ReactNode } from 'react';
import type { DataAttributeValue } from '../../core/passiveRoot.js';
import type { StatusDotStatus } from '../StatusDot/index.js';

type Part<Tag extends 'div' | 'section' | 'article', Reserved extends string = never> = Omit<
  ComponentPropsWithRef<Tag>,
  'role' | 'tabIndex' | 'dangerouslySetInnerHTML' | Reserved
> & {
  readonly [K in 'role' | 'tabIndex' | 'dangerouslySetInnerHTML' | Reserved]?: never;
} & { readonly [name: `data-${string}`]: DataAttributeValue };

export type BoardProps = Part<'div'> &
  ({ readonly 'aria-label': string } | { readonly 'aria-labelledby': string });

export type BoardColumnProps = Part<'section', 'aria-label' | 'aria-labelledby'> & {
  readonly columnId: string;
  readonly title: string;
  readonly headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  readonly empty?: ReactNode | undefined;
  readonly dropDisabledReason?: string | undefined;
} & (
    | { readonly status?: StatusDotStatus | undefined; readonly marker?: never }
    | { readonly status?: never; readonly marker?: ReactNode | undefined }
  );

export interface BoardCardProps extends Omit<
  Part<'article', 'children' | 'onClick' | 'onClickCapture'>,
  'title'
> {
  readonly title: ReactNode;
  readonly cardId?: string | undefined;
  readonly onOpen?: MouseEventHandler<HTMLButtonElement> | undefined;
  readonly context?: ReactNode | undefined;
  readonly actions?: ReactNode | undefined;
  readonly footer?: ReactNode | undefined;
}
