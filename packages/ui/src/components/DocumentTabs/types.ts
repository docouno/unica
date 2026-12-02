import type { ComponentPropsWithRef } from 'react';

export interface DocumentTabItem {
  readonly value: string;
  readonly label: string;
  readonly href?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  readonly pinned?: boolean | undefined;
  readonly dirty?: boolean | undefined;
}

export interface DocumentTabsMessages {
  readonly label: string;
  readonly add: string;
  readonly all: string;
  readonly pinned: string;
  readonly dirty: string;
  readonly close: (label: string) => string;
}

export interface DocumentTabsProps extends Omit<
  ComponentPropsWithRef<'nav'>,
  'role' | 'children' | 'dangerouslySetInnerHTML' | 'defaultValue'
> {
  readonly items: readonly DocumentTabItem[];
  readonly messages?: Partial<DocumentTabsMessages> | undefined;
  readonly value?: string | null | undefined;
  readonly defaultValue?: string | null | undefined;
  readonly onValueChange?: ((value: string) => void) | undefined;
  readonly onAdd?: (() => string | null | Promise<string | null>) | undefined;
  readonly onCloseRequest?: ((value: string) => boolean | Promise<boolean>) | undefined;
}
