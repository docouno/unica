import type { ComponentPropsWithRef } from 'react';
import type { IconButtonProps } from '../Button/index.js';
import type { EditorAnchor } from '../../internal/editor/anchor.js';
export type { EditorAnchor };
export interface FormattingAction {
  readonly id: string;
  readonly label: string;
  readonly icon: IconButtonProps['icon'];
  readonly pressed?: boolean | undefined;
  readonly separatorBefore?: boolean | undefined;
  readonly disabled?: boolean | undefined;
}

export interface FloatingToolbarProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'onBlur' | 'children' | 'popover' | 'role' | 'dangerouslySetInnerHTML'
> {
  readonly label: string;
  readonly actions: readonly FormattingAction[];
  readonly onAction?: ((id: string) => void) | undefined;
  readonly onExit?: (() => void) | undefined;
  readonly onEscape?: (() => void) | undefined;
  readonly anchor?: EditorAnchor | undefined;
  readonly open?: boolean | undefined;
}
