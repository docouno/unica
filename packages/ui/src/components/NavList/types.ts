import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { GlyphSource } from '../../core/glyph.js';
import type { NAV_LIST_SELECTION_TONE } from './consts.js';

export type NavListSelectionTone =
  (typeof NAV_LIST_SELECTION_TONE)[keyof typeof NAV_LIST_SELECTION_TONE];

type NavListName =
  | { readonly label: string }
  | { readonly 'aria-label': string }
  | { readonly 'aria-labelledby': string };

export type NavListProps = Omit<
  ComponentPropsWithRef<'nav'>,
  'role' | 'defaultValue' | 'tabIndex' | 'dangerouslySetInnerHTML'
> &
  NavListName & {
    readonly label?: string | undefined;
    readonly value?: string | null | undefined;
    readonly defaultValue?: string | null | undefined;
    readonly onValueChange?: ((value: string) => void) | undefined;
    readonly onActivate?: ((value: string) => void) | undefined;
    readonly formatCount?: ((count: number) => string) | undefined;
    readonly selectionTone?: NavListSelectionTone | undefined;
  };

interface NavItemBase extends Omit<
  ComponentPropsWithRef<'li'>,
  'value' | 'children' | 'role' | 'tabIndex' | 'dangerouslySetInnerHTML'
> {
  readonly value: string;
  readonly label: string;
  readonly icon?: GlyphSource | undefined;
  readonly count?: number | undefined;
  readonly disabled?: boolean | undefined;
}

type NavDestination = {
  readonly href?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  readonly children?: never;
  readonly open?: never;
  readonly defaultOpen?: never;
  readonly onOpenChange?: never;
};

type NavGroup = {
  readonly children: ReactNode;
  readonly href?: never;
  readonly target?: never;
  readonly rel?: never;
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
};

export type NavItemProps = NavItemBase & (NavDestination | NavGroup);
