import { Children, cloneElement, Fragment, isValidElement, useId } from 'react';
import type {
  AriaAttributes,
  ComponentPropsWithRef,
  MouseEvent,
  ReactElement,
  ReactNode,
} from 'react';
import {
  fallbackAnchorAttributes,
  fallbackAnchorChild,
  requireAnchorChild,
  secureRel,
} from '../../core/anchor.js';
import { cx } from '../../core/cx.js';
import { resolveSlotProps, Slot } from '../../core/Slot.js';
import { CaretGlyph } from '../../internal/glyphs/index.js';
import { ListItemDescription, ListItemMedia, ListItemMeta, ListItemTitle } from './ListItem.js';
import type { ListItemContentProps } from './types.js';
import './list.css';

function arrangeContent(children: ReactNode, id?: string) {
  let media: ReactNode;
  let meta: ReactNode;
  let titleId: string | undefined;
  let descriptionId: string | undefined;
  let metaId: string | undefined;

  function visit(nodes: ReactNode): ReactNode {
    return Children.map(nodes, (node) => {
      if (!isValidElement<ComponentPropsWithRef<'span'>>(node)) {
        return node;
      }
      if (node.type === Fragment) {
        return cloneElement(node, undefined, visit(node.props.children));
      }
      if (node.type === ListItemMedia) {
        media = node;
        return null;
      }
      if (node.type === ListItemMeta) {
        if (
          id &&
          !node.props.hidden &&
          node.props['aria-hidden'] !== true &&
          node.props['aria-hidden'] !== 'true'
        ) {
          metaId = node.props.id || `${id}-meta`;
          meta = cloneElement(node, { id: metaId });
        } else {
          meta = node;
        }
        return null;
      }
      if (
        !id ||
        node.props.hidden ||
        node.props['aria-hidden'] === true ||
        node.props['aria-hidden'] === 'true'
      ) {
        return node;
      }
      if (node.type === ListItemTitle) {
        titleId = node.props.id || `${id}-title`;
        return cloneElement(node, { id: titleId });
      }
      if (node.type === ListItemDescription) {
        descriptionId = node.props.id || `${id}-description`;
        return cloneElement(node, { id: descriptionId });
      }
      return node;
    });
  }

  const copy = visit(children);
  return { copy, media, meta, titleId, descriptionId, metaId };
}

function actionLabels(
  props: Pick<AriaAttributes, 'aria-label' | 'aria-labelledby' | 'aria-describedby'>,
  titleId: string | undefined,
  descriptionId: string | undefined,
  metaId: string | undefined,
) {
  const describedBy = [descriptionId, metaId].filter(Boolean).join(' ') || undefined;
  return {
    'aria-labelledby':
      props['aria-labelledby']?.trim() || (props['aria-label']?.trim() ? undefined : titleId),
    'aria-describedby': resolveSlotProps({
      childProps: { 'aria-describedby': props['aria-describedby'] },
      slotProps: { 'aria-describedby': describedBy },
    })['aria-describedby'] as string | undefined,
  };
}

function blockActivation(event: MouseEvent<HTMLAnchorElement>): void {
  event.preventDefault();
  event.stopPropagation();
}

/** Main area for a static record, native command, or native or delegated link. */
export function ListItemContent(props: ListItemContentProps): ReactElement {
  const id = useId();
  if (props.dangerouslySetInnerHTML !== undefined) {
    throw new Error('ListItemContent requires ordinary children.');
  }

  if (props.asChild || props.as === 'a') {
    const {
      asChild,
      as: Anchor = 'a',
      disabled,
      disclosure = true,
      children,
      className,
      href,
      ref,
      ...attributes
    } = props;
    const child = asChild ? requireAnchorChild(children, !!disabled, 'ListItemContent') : undefined;
    if (!asChild && typeof href !== 'string') {
      throw new Error('ListItemContent as="a" requires a string href.');
    }
    const effective = child
      ? (resolveSlotProps({
          slotProps: attributes,
          childProps: { ...child.props },
        }) as AriaAttributes & {
          target?: string;
          rel?: string;
        })
      : attributes;
    const { copy, media, meta, titleId, descriptionId, metaId } = arrangeContent(
      child ? child.props.children : children,
      id,
    );
    const name = actionLabels(effective, titleId, descriptionId, metaId);
    const anchorClass = cx('unica-list-item-content', 'unica-list-item-action', className);
    const content = (
      <>
        {media}
        <span className="unica-list-item-copy">{copy}</span>
        {meta}
        {disclosure && <CaretGlyph direction="right" className="unica-list-item-caret" />}
      </>
    );

    if (disabled) {
      const owned = {
        ...name,
        role: 'link',
        'aria-disabled': true,
        'aria-current': undefined,
        onClickCapture: blockActivation,
        onAuxClickCapture: blockActivation,
      } as const;
      const passive = fallbackAnchorAttributes(attributes);

      return child ? (
        <Slot<HTMLAnchorElement>
          {...passive}
          ref={ref}
          className={anchorClass}
          slotOwned={owned}
          slotContent={content}
        >
          {fallbackAnchorChild(child)}
        </Slot>
      ) : (
        <Anchor {...passive} {...owned} ref={ref} className={anchorClass}>
          {content}
        </Anchor>
      );
    }

    const rel =
      typeof effective.target === 'string' && effective.target.toLowerCase() === '_blank'
        ? secureRel(effective.rel)
        : effective.rel;
    const owned = { ...name, rel, role: undefined, 'aria-disabled': undefined };
    return child ? (
      <Slot<HTMLAnchorElement>
        {...attributes}
        ref={ref}
        className={anchorClass}
        slotOwned={owned}
        slotContent={content}
      >
        {child}
      </Slot>
    ) : (
      <Anchor {...attributes} {...owned} href={href} ref={ref} className={anchorClass}>
        {content}
      </Anchor>
    );
  }

  if (props.as === 'button') {
    const { as: Command, disclosure = false, className, children, ...attributes } = props;
    delete attributes.asChild;
    const { copy, media, meta, titleId, descriptionId, metaId } = arrangeContent(children, id);
    return (
      <Command
        {...attributes}
        {...actionLabels(attributes, titleId, descriptionId, metaId)}
        className={cx('unica-list-item-content', 'unica-list-item-action', className)}
        type="button"
        role={undefined}
      >
        {media}
        <span className="unica-list-item-copy">{copy}</span>
        {meta}
        {disclosure && <CaretGlyph direction="right" className="unica-list-item-caret" />}
      </Command>
    );
  }

  const { as: Static = 'div', className, children, ...attributes } = props;
  delete attributes.asChild;
  delete attributes.disclosure;
  const { copy, media, meta } = arrangeContent(children);
  return (
    <Static {...attributes} role={undefined} className={cx('unica-list-item-content', className)}>
      {media}
      <div className="unica-list-item-copy">{copy}</div>
      {meta}
    </Static>
  );
}
