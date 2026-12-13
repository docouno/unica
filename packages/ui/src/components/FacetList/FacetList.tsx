import { useId } from 'react';
import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cx } from '../../core/cx.js';
import { CheckGlyph } from '../../internal/glyphs/index.js';
import './facet-list.css';

export interface FacetListProps extends ComponentPropsWithRef<'ul'> {
  readonly children: ReactNode;
}

/** A list of independently pressed filter buttons with aligned count slots. */
export function FacetList({ className, ...props }: FacetListProps): ReactElement {
  return <ul {...props} className={cx('unica-facet-list', className)} role="list" />;
}

export interface FacetItemProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'type' | 'aria-pressed' | 'role'
> {
  readonly pressed: boolean;
  readonly count?: number | string | undefined;
  readonly children: ReactNode;
}

/** The ref and native button attributes address the action, not the list item. */
export function FacetItem({
  pressed,
  count,
  children,
  className,
  'aria-describedby': description,
  onKeyDown,
  ...button
}: FacetItemProps): ReactElement {
  const id = useId();
  const counted = count !== undefined;
  return (
    <li>
      <button
        {...button}
        className={cx('unica-facet-item', className)}
        type="button"
        aria-pressed={pressed}
        aria-describedby={counted ? [description, id].filter(Boolean).join(' ') : description}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
          }
        }}
      >
        <CheckGlyph className="unica-facet-item-check" />
        <span className="unica-facet-item-label">{children}</span>
        {counted && (
          <bdi id={id} className="unica-facet-item-count" aria-hidden="true">
            {count}
          </bdi>
        )}
      </button>
    </li>
  );
}
