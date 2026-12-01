import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import type { ListProps } from './types.js';
import './list.css';

/** Native ordered or unordered list with shared typography and row geometry. */
export function List({
  size,
  markers = true,
  dividers = false,
  reserveLeading = false,
  className,
  ...props
}: ListProps): ReactElement {
  if (props.dangerouslySetInnerHTML !== undefined) {
    throw new Error('List requires ListItem children.');
  }
  const attributes = {
    type: undefined,
    className: cx('unica-list', className),
    role: markers ? undefined : ('list' as const),
    'data-unica-list-markers': dataFlag(markers),
    'data-unica-list-dividers': dataFlag(dividers),
    'data-unica-list-reserve-leading': dataFlag(reserveLeading),
    'data-unica-list-size': size,
  };
  if (props.as === 'ol') {
    const { as: Tag, ...ordered } = props;
    return <Tag {...ordered} {...attributes} />;
  }
  const { as: Tag = 'ul', ...unordered } = props;
  return <Tag {...unordered} {...attributes} />;
}
