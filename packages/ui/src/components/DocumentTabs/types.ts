import type { ComponentPropsWithRef } from 'react';
import type { DocumentTabsMessages, MessageOverrides } from '../../core/messages.js';

export type { DocumentTabsMessages } from '../../core/messages.js';

export interface DocumentTabItem {
  readonly value: string;
  readonly label: string;
  readonly href?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  readonly pinned?: boolean | undefined;
  readonly dirty?: boolean | undefined;
}

export interface DocumentTabsProps extends Omit<
  ComponentPropsWithRef<'nav'>,
  'role' | 'children' | 'dangerouslySetInnerHTML' | 'defaultValue'
> {
  readonly items: readonly DocumentTabItem[];
  readonly messages?: MessageOverrides<DocumentTabsMessages> | undefined;
  readonly value?: string | null | undefined;
  readonly defaultValue?: string | null | undefined;
  readonly onValueChange?: ((value: string) => void) | undefined;
  readonly onAdd?: (() => string | null | Promise<string | null>) | undefined;
  readonly onCloseRequest?: ((value: string) => boolean | Promise<boolean>) | undefined;
}
