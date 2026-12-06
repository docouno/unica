import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { GlyphSource } from '../../core/glyph.js';
import type { MessageOverrides, TreeViewMessages } from '../../core/messages.js';
import type { TREE_VIEW_SELECTION_TONE } from './consts.js';

export type { TreeViewMessages } from '../../core/messages.js';
export type TreeViewSelectionTone =
  (typeof TREE_VIEW_SELECTION_TONE)[keyof typeof TREE_VIEW_SELECTION_TONE];

type TreeViewName =
  | { readonly label: string }
  | { readonly 'aria-label': string }
  | { readonly 'aria-labelledby': string };

export type TreeViewProps = Omit<
  ComponentPropsWithRef<'div'>,
  'role' | 'defaultValue' | 'tabIndex' | 'dangerouslySetInnerHTML'
> &
  TreeViewName & {
    readonly label?: ReactNode | undefined;
    readonly actions?: ReactNode | undefined;
    readonly emptyContent?: ReactNode | undefined;
    readonly messages?: MessageOverrides<TreeViewMessages> | undefined;
    readonly value?: string | null | undefined;
    readonly defaultValue?: string | null | undefined;
    readonly onValueChange?: ((value: string) => void) | undefined;
    readonly onActivate?: ((value: string) => void) | undefined;
    readonly expandedValues?: readonly string[] | undefined;
    readonly defaultExpandedValues?: readonly string[] | undefined;
    readonly onExpandedValuesChange?: ((values: readonly string[]) => void) | undefined;
    readonly formatCount?: ((count: number) => string) | undefined;
    readonly selectionTone?: TreeViewSelectionTone | undefined;
    readonly truncate?: boolean | undefined;
  };

export interface TreeItemProps extends Omit<
  ComponentPropsWithRef<'div'>,
  | 'role'
  | 'tabIndex'
  | 'inert'
  | 'dangerouslySetInnerHTML'
  | 'aria-selected'
  | 'aria-expanded'
  | 'aria-owns'
  | 'aria-disabled'
> {
  readonly value: string;
  readonly label: string;
  readonly icon?: GlyphSource | undefined;
  readonly count?: number | undefined;
  readonly branch?: boolean | undefined;
  readonly disabled?: boolean | undefined;
}
