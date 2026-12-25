import type { ListDrag } from '../../core/collections/drag.js';
import type {
  ComponentPropsWithRef,
  CSSProperties,
  MouseEventHandler,
  ReactElement,
  ReactNode,
} from 'react';
import type { SIZE } from '../../consts.js';
import type { AnchorProps } from '../../core/anchor.js';
import type { ExactAxisSubset } from '../../types.js';
import type { LIST_SIZE } from './consts.js';

export type ListSize = ExactAxisSubset<typeof SIZE, typeof LIST_SIZE>[keyof typeof LIST_SIZE];

type ListOwnedAttributes = 'style' | 'role' | 'dangerouslySetInnerHTML';

interface ListOptions {
  readonly framed?: boolean | undefined;
  readonly size?: ListSize | undefined;
  readonly markers?: boolean | undefined;
  readonly dividers?: boolean | undefined;
  readonly reserveLeading?: boolean | undefined;
  readonly style?:
    (CSSProperties & { readonly '--list-marker-gutter'?: string | undefined }) | undefined;
  readonly role?: never;
  readonly dangerouslySetInnerHTML?: never;
}

export type ListProps = ListOptions &
  (
    | (Omit<ComponentPropsWithRef<'ul'>, ListOwnedAttributes> & {
        readonly as?: 'ul' | undefined;
        readonly start?: never;
        readonly reversed?: never;
        readonly type?: never;
      })
    | (Omit<ComponentPropsWithRef<'ol'>, ListOwnedAttributes | 'type'> & {
        readonly as: 'ol';
        readonly type?: never;
      })
  );

export type ListItemProps = Omit<
  ComponentPropsWithRef<'li'>,
  'role' | 'dangerouslySetInnerHTML'
> & {
  readonly role?: never;
  readonly dangerouslySetInnerHTML?: never;
};

type ContentOwnedAttributes = 'role' | 'aria-disabled' | 'dangerouslySetInnerHTML';

interface ContentOptions {
  readonly role?: never;
  readonly 'aria-disabled'?: never;
  readonly dangerouslySetInnerHTML?: never;
}

interface NonLinkOptions {
  readonly asChild?: false | undefined;
  readonly 'aria-current'?: never;
  readonly href?: never;
  readonly target?: never;
  readonly rel?: never;
  readonly download?: never;
}

type StaticContent = Omit<
  ComponentPropsWithRef<'div'>,
  ContentOwnedAttributes | keyof NonLinkOptions
> &
  NonLinkOptions & {
    readonly as?: 'div' | undefined;
    readonly disabled?: never;
    readonly disclosure?: never;
  };

type CommandContent = Omit<
  ComponentPropsWithRef<'button'>,
  ContentOwnedAttributes | keyof NonLinkOptions | 'onClick' | 'type'
> &
  NonLinkOptions & {
    readonly as: 'button';
    readonly disabled?: boolean | undefined;
    readonly disclosure?: boolean | undefined;
    readonly onClick: MouseEventHandler<HTMLButtonElement>;
    readonly type?: never;
  };

type LinkContent = Omit<AnchorProps, ContentOwnedAttributes | 'href' | 'children'> & {
  readonly disabled?: boolean | undefined;
  readonly disclosure?: boolean | undefined;
} & (
    | {
        readonly as: 'a';
        readonly asChild?: false | undefined;
        readonly href: string;
        readonly children?: AnchorProps['children'];
      }
    | {
        readonly as?: never;
        readonly asChild: true;
        readonly href?: never;
        readonly children: ReactElement;
      }
  );

export type ListItemContentProps = ContentOptions & (StaticContent | CommandContent | LinkContent);

export type ListItemMediaProps = ComponentPropsWithRef<'span'>;
export type ListItemTitleProps = ComponentPropsWithRef<'span'>;
export type ListItemDescriptionProps = ComponentPropsWithRef<'span'>;
export type ListItemMetaProps = ComponentPropsWithRef<'span'>;
export type ListItemActionsProps = ComponentPropsWithRef<'div'>;

export interface RecordSlots {
  /** Stable item key for dragging the header of a reorderable record. */
  readonly dragId?: string | undefined;
  readonly label: ReactNode;
  readonly media?: ReactNode | undefined;
  readonly signal?: ReactNode | undefined;
  readonly meta?: ReactNode | undefined;
  readonly supporting?: ReactNode | undefined;
  readonly selection?: ReactNode | undefined;
  readonly actions?: ReactNode | undefined;
}

export type ListRecordProps = Omit<ListItemProps, 'children'> &
  RecordSlots & {
    readonly href?: string | undefined;
    readonly current?: boolean | undefined;
  };

export interface VirtualListProps<T> extends Pick<
  ListOptions,
  'dividers' | 'size' | 'reserveLeading' | 'style'
> {
  readonly items: readonly T[];
  readonly getKey: (item: T) => string;
  readonly renderItem: (item: T, index: number) => ReactNode;
  readonly isTabbable?: ((item: T) => boolean) | undefined;
  readonly estimateSize?: number | undefined;
  readonly fixed?: boolean | undefined;
  readonly overscan?: number | undefined;
  readonly drag?: ListDrag | undefined;
  readonly ref?: React.Ref<HTMLDivElement> | undefined;
  readonly 'aria-label': string;
  readonly className?: string | undefined;
}

export type DragHandleProps = Omit<
  ComponentPropsWithRef<'button'>,
  'type' | 'children' | 'dangerouslySetInnerHTML'
> & {
  readonly 'aria-label': string;
};
