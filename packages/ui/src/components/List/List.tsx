import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import type { ListProps } from './types.js';
import './list.css';
import './record-frame.css';

/** Native ordered or unordered list with shared typography and row geometry. */
export function List({
  size,
  framed = false,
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
    className: cx('unica-list', framed && 'unica-record-frame', className),
    role: markers && !framed ? undefined : ('list' as const),
    'data-unica-list-markers': dataFlag(markers && !framed),
    'data-unica-list-dividers': dataFlag(dividers && !framed),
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
