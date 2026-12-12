import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import type { AnchorProps } from '../../core/anchor.js';

type NavTileGroupName =
  | { readonly label: string }
  | { readonly 'aria-label': string }
  | { readonly 'aria-labelledby': string };

export type NavTileGroupProps = Omit<
  ComponentPropsWithRef<'nav'>,
  'role' | 'tabIndex' | 'dangerouslySetInnerHTML'
> &
  NavTileGroupName & {
    readonly label?: string | undefined;
    /** Keep a short set in one row and choose which supporting content remains visible. */
    readonly compact?: 'leading' | 'detail' | undefined;
    readonly children: ReactNode;
  };

interface NavTileOptions {
  readonly title: string;
  readonly leading: ReactElement;
  readonly detail?: ReactNode | undefined;
  readonly 'aria-current'?: 'page' | undefined;
  readonly 'aria-label'?: never;
  readonly 'aria-labelledby'?: never;
  readonly 'aria-disabled'?: never;
  readonly role?: never;
  readonly dangerouslySetInnerHTML?: never;
}

export type NavTileProps = Omit<AnchorProps, keyof NavTileOptions | 'href' | 'children'> &
  NavTileOptions &
  (
    | { readonly asChild?: false | undefined; readonly href: string; readonly children?: never }
    | { readonly asChild: true; readonly href?: never; readonly children: ReactElement }
  );
