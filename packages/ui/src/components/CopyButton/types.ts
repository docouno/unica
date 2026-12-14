import type { ComponentPropsWithRef, Ref } from 'react';
import type { UnicaMessages } from '../../core/messages.js';

export interface CopyButtonProps extends Omit<
  ComponentPropsWithRef<'span'>,
  'ref' | 'children' | 'dangerouslySetInnerHTML' | 'onClick' | 'onClickCapture'
> {
  readonly ref?: Ref<HTMLButtonElement> | undefined;
  readonly text: string;
  readonly label?: string | undefined;
  readonly compact?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly messages?: UnicaMessages['copyButton'] | undefined;
  readonly writeText?: ((text: string) => Promise<void>) | undefined;
}
